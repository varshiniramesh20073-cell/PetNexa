import { createContext, useContext, useMemo, type ReactNode } from 'react'
import type { Pet, Vaccine } from '../types'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { dataKey, uid } from '../lib/utils'

interface PetData { pets: Pet[]; vaccines: Vaccine[] }

interface PetContextValue extends PetData {
  addPet: (pet: Omit<Pet, 'id'>) => Pet
  updatePet: (id: string, patch: Partial<Omit<Pet, 'id'>>) => void
  removePet: (id: string) => void
  addVaccine: (v: Omit<Vaccine, 'id'>) => void
  updateVaccine: (id: string, patch: Partial<Omit<Vaccine, 'id'>>) => void
  removeVaccine: (id: string) => void
}

const PetContext = createContext<PetContextValue | null>(null)

export function usePets() {
  const ctx = useContext(PetContext)
  if (!ctx) throw new Error('usePets must be used inside PetProvider')
  return ctx
}

/** Mount this with key={userId} so data reloads when the account changes. */
export function PetProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [data, setData] = useLocalStorage<PetData>(dataKey(userId), { pets: [], vaccines: [] })

  const value = useMemo<PetContextValue>(
    () => ({
      ...data,
      addPet: (pet) => {
        const created = { ...pet, id: uid() }
        setData((d) => ({ ...d, pets: [...d.pets, created] }))
        return created
      },
      updatePet: (id, patch) => setData((d) => ({ ...d, pets: d.pets.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removePet: (id) =>
        setData((d) => ({ pets: d.pets.filter((p) => p.id !== id), vaccines: d.vaccines.filter((v) => v.petId !== id) })),
      addVaccine: (v) => setData((d) => ({ ...d, vaccines: [...d.vaccines, { ...v, id: uid() }] })),
      updateVaccine: (id, patch) =>
        setData((d) => ({ ...d, vaccines: d.vaccines.map((v) => (v.id === id ? { ...v, ...patch } : v)) })),
      removeVaccine: (id) => setData((d) => ({ ...d, vaccines: d.vaccines.filter((v) => v.id !== id) })),
    }),
    [data, setData],
  )

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>
}
