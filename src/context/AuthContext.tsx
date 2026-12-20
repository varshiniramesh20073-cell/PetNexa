import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { PetType, User } from '../types'
import { supabase } from '../lib/supabase'
import { createPet, fetchProfile, listPets, saveProfile, type ProfilePatch } from '../lib/db'
import { api, errorText } from '../lib/api'
import { PET_TYPES } from '../data'
import { useToast } from './ToastContext'

export interface SignupInput {
  name: string
  email: string
  phone: string
  city: string
  password: string
  petName?: string
  petType?: PetType
}

type EditableProfile = ProfilePatch

interface AuthContextValue {
  user: User | null
  /** True while Supabase restores the saved login on first load. */
  loading: boolean
  /** Each of these returns an error message, or null when it worked. */
  signup: (input: SignupInput) => Promise<string | null>
  login: (email: string, password: string) => Promise<string | null>
  changePassword: (current: string, next: string) => Promise<string | null>
  updateProfile: (patch: EditableProfile) => void
  logout: () => void
  deleteAccount: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

function authErrorText(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const message = error instanceof Error ? error.message : typeof (error as { message?: unknown })?.message === 'string' ? String((error as { message: string }).message) : ''
  if (!message) return fallback
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first. Check your inbox for the confirmation link.'
  if (/user already registered|already been registered|already exists/i.test(message)) return 'An account with this email already exists. Log in instead.'
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Cannot reach Supabase. Check your internet connection and try again.'
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a minute and try again.'
  if (/signups not allowed|signup.*disabled/i.test(message)) return 'New signups are disabled for this project.'
  if (/password/i.test(message)) return message
  return message || fallback
}

const isPetType = (value: unknown): value is PetType =>
  typeof value === 'string' && (PET_TYPES as readonly string[]).includes(value)

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  // Makes sure the optional first pet from signup is created only once.
  const firstPetChecked = useRef<string | null>(null)
  const petSetup = useRef<{ uid: string; promise: Promise<void> } | null>(null)

  const ensureFirstPet = useCallback((session: Session): Promise<void> => {
    const uid = session.user.id
    if (firstPetChecked.current === uid) return Promise.resolve()
    // Signup and the auth listener can both ask at the same moment; share one run.
    if (petSetup.current?.uid === uid) return petSetup.current.promise

    const promise = (async () => {
      const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>
      const petName = typeof meta.petName === 'string' ? meta.petName.trim() : ''
      if (!petName) {
        firstPetChecked.current = uid
        return
      }
      try {
        const pets = await listPets(uid)
        if (pets.length === 0) {
          await createPet(uid, {
            name: petName,
            type: isPetType(meta.petType) ? meta.petType : 'Dog',
            breed: '',
            gender: 'Male',
            birthDate: '',
          })
        }
        firstPetChecked.current = uid
        // Clear the pending pet so deleting all pets later does not bring it back.
        await supabase.auth.updateUser({ data: { petName: '' } })
      } catch {
        // Never block sign-in because of the optional starter pet; the profile page can add pets.
      }
    })().finally(() => {
      if (petSetup.current?.promise === promise) petSetup.current = null
    })

    petSetup.current = { uid, promise }
    return promise
  }, [])

  const applySession = useCallback(
    async (session: Session | null) => {
      if (!session?.user) {
        firstPetChecked.current = null
        petSetup.current = null
        setUser(null)
        setLoading(false)
        return
      }
      const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>
      try {
        const profile = await fetchProfile(session.user.id, {
          email: session.user.email ?? '',
          name: typeof meta.name === 'string' ? meta.name : '',
        })
        // Finish the optional first pet before the app mounts, so the pet list includes it.
        await ensureFirstPet(session)
        setUser(profile)
        setLoading(false)
      } catch (e) {
        toast(errorText(e), 'error')
        setUser(null)
        setLoading(false)
      }
    },
    [ensureFirstPet, toast],
  )

  // Restore the saved Supabase session, then follow sign-in / sign-out events.
  useEffect(() => {
    let active = true
    const run = (session: Session | null) => {
      if (!active) return
      void applySession(session)
    }

    supabase.auth
      .getSession()
      .then(({ data }) => run(data.session))
      .catch(() => {
        if (active) setLoading(false)
      })

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      // Defer: Supabase asks that other calls are not awaited inside this callback.
      window.setTimeout(() => run(session), 0)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [applySession])

  const signup = useCallback(
    async (input: SignupInput) => {
      const email = input.email.trim().toLowerCase()
      const name = input.name.trim()
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: input.password,
          options: {
            data: {
              name,
              phone: input.phone.trim(),
              city: input.city.trim(),
              petName: input.petName?.trim() ?? '',
              petType: input.petType ?? 'Dog',
            },
          },
        })
        if (error) return authErrorText(error)
        if (!data.session || !data.user) {
          // The Supabase project asks new users to confirm their email first.
          toast('Account created. Check your email to confirm it, then log in.')
          return null
        }
        const profile = await fetchProfile(data.user.id, { email, name })
        await ensureFirstPet(data.session)
        setUser(profile)
        window.location.hash = '/home'
        return null
      } catch (e) {
        return errorText(e)
      }
    },
    [ensureFirstPet, toast],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (error) return authErrorText(error)
        const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>
        const profile = await fetchProfile(data.user.id, {
          email: data.user.email ?? '',
          name: typeof meta.name === 'string' ? meta.name : '',
        })
        if (data.session) await ensureFirstPet(data.session)
        setUser(profile)
        window.location.hash = '/home'
        return null
      } catch (e) {
        return errorText(e)
      }
    },
    [ensureFirstPet],
  )

  const updateProfile = useCallback(
    (patch: EditableProfile) => {
      if (!user) return
      const previous = user
      const body: EditableProfile = { ...patch }
      // An empty avatar means "remove the photo"; send it so the column is set to null.
      if ('avatar' in body && !body.avatar) body.avatar = ''
      const optimistic: User = { ...user, ...body }
      if ('avatar' in body && !body.avatar) optimistic.avatar = undefined
      setUser(optimistic)
      saveProfile(user.id, body)
        .then(setUser)
        .catch((e) => {
          setUser(previous)
          toast(errorText(e), 'error')
        })
    },
    [user, toast],
  )

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!user) return 'Please log in again.'
      try {
        // Confirm the current password by signing in with it one more time.
        const { error: checkError } = await supabase.auth.signInWithPassword({ email: user.email, password: current })
        if (checkError) {
          return /invalid login credentials/i.test(checkError.message) ? 'Current password is incorrect.' : authErrorText(checkError)
        }
        const { error } = await supabase.auth.updateUser({ password: next })
        if (error) return authErrorText(error, 'Could not update your password.')
        return null
      } catch (e) {
        return errorText(e)
      }
    },
    [user],
  )

  const logout = useCallback(() => {
    setUser(null)
    firstPetChecked.current = null
    petSetup.current = null
    window.location.hash = ''
    void supabase.auth.signOut().catch(() => undefined)
  }, [])

  const deleteAccount = useCallback(() => {
    if (!user) return
    api('/account', 'DELETE')
      .then(async () => {
        try { localStorage.removeItem(`petnexa:cart:${user.id}`) } catch { /* ignore */ }
        try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* account is already gone */ }
        setUser(null)
        firstPetChecked.current = null
        petSetup.current = null
        window.location.hash = ''
      })
      .catch((e) => toast(errorText(e), 'error'))
  }, [user, toast])

  const value = useMemo(
    () => ({ user, loading, signup, login, changePassword, updateProfile, logout, deleteAccount }),
    [user, loading, signup, login, changePassword, updateProfile, logout, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
