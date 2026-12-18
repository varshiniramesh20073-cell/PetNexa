import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Pet, PetType, User } from '../types'
import { dataKey, hashText, uid } from '../lib/utils'

const USERS_KEY = 'petnexa:users'
const SESSION_KEY = 'petnexa:session'

export interface SignupInput {
  name: string
  email: string
  phone: string
  city: string
  password: string
  petName?: string
  petType?: PetType
}

type EditableProfile = Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar'>>

interface AuthContextValue {
  user: User | null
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

function readUsers(): User[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as User[]
  } catch {
    return []
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(readUsers)
  const [sessionId, setSessionId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY))

  const user = useMemo(() => users.find((u) => u.id === sessionId) ?? null, [users, sessionId])

  const saveUsers = useCallback((next: User[]) => {
    setUsers(next)
    localStorage.setItem(USERS_KEY, JSON.stringify(next))
  }, [])

  const startSession = (id: string) => {
    localStorage.setItem(SESSION_KEY, id)
    setSessionId(id)
    window.location.hash = '/home'
  }

  const signup = useCallback(
    async (input: SignupInput) => {
      const email = input.email.trim().toLowerCase()
      if (users.some((u) => u.email === email)) return 'An account with this email already exists. Log in instead.'

      const id = uid()
      const newUser: User = {
        id,
        name: input.name.trim(),
        email,
        phone: input.phone.trim(),
        city: input.city.trim(),
        passwordHash: await hashText(input.password),
        createdAt: new Date().toISOString(),
      }
      saveUsers([...users, newUser])

      if (input.petName?.trim()) {
        const pet: Pet = { id: uid(), name: input.petName.trim(), type: input.petType ?? 'Dog', breed: '', gender: 'Male', birthDate: '' }
        localStorage.setItem(dataKey(id), JSON.stringify({ pets: [pet], vaccines: [] }))
      }
      startSession(id)
      return null
    },
    [users, saveUsers],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      const found = users.find((u) => u.email === email.trim().toLowerCase())
      if (!found) return 'No account found with this email. Create one to get started.'
      if (found.passwordHash !== (await hashText(password))) return 'Incorrect password. Try again.'
      startSession(found.id)
      return null
    },
    [users],
  )

  const updateProfile = useCallback(
    (patch: EditableProfile) => {
      if (!sessionId) return
      saveUsers(users.map((u) => (u.id === sessionId ? { ...u, ...patch } : u)))
    },
    [users, sessionId, saveUsers],
  )

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!user) return 'You are not logged in.'
      if (user.passwordHash !== (await hashText(current))) return 'Your current password is incorrect.'
      const passwordHash = await hashText(next)
      saveUsers(users.map((u) => (u.id === user.id ? { ...u, passwordHash } : u)))
      return null
    },
    [user, users, saveUsers],
  )

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    setSessionId(null)
    window.location.hash = ''
  }, [])

  const deleteAccount = useCallback(() => {
    if (!user) return
    saveUsers(users.filter((u) => u.id !== user.id))
    localStorage.removeItem(dataKey(user.id))
    localStorage.removeItem(`petnexa:cart:${user.id}`)
    logout()
  }, [user, users, saveUsers, logout])

  const value = useMemo(
    () => ({ user, signup, login, changePassword, updateProfile, logout, deleteAccount }),
    [user, signup, login, changePassword, updateProfile, logout, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
