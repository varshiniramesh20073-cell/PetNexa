import { useMemo, useRef, useState } from 'react'
import { Copy, Download, PawPrint, QrCode, Save } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import PageHeader from '../components/PageHeader'
import PetPicker from '../components/PetPicker'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { usePets } from '../context/PetContext'
import { useToast } from '../context/ToastContext'
import type { Route } from '../hooks/useRoute'
import type { EmergencyInfo, Pet } from '../types'

export default function EmergencyQR({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { pets } = usePets()
  const [petId, setPetId] = useState(pets[0]?.id ?? '')
  const pet = pets.find((p) => p.id === petId) ?? pets[0]

  return (
    <div className="container-x py-10">
      <PageHeader icon={QrCode} title="Emergency collar QR" subtitle="Anyone who scans this tag sees how to reach you. It is plain text, so it works without internet." />
      {!pet ? (
        <EmptyState icon={PawPrint} title="Add a pet first" text="The tag is made for each pet. Add your first pet from your profile." action={<button className="btn-primary" onClick={() => onNavigate('profile')}>Go to profile</button>} />
      ) : (
        <>
          <PetPicker pets={pets} value={pet.id} onChange={setPetId} />
          <TagEditor key={pet.id} pet={pet} />
        </>
      )}
    </div>
  )
}

function TagEditor({ pet }: { pet: Pet }) {
  const { user } = useAuth()
  const { updatePet } = usePets()
  const toast = useToast()
  const wrap = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState<EmergencyInfo>(
    pet.emergency ?? { altPhone: '', address: user?.city ?? '', vetName: '', vetPhone: '', bloodGroup: '', medical: '' },
  )

  const set = (k: keyof EmergencyInfo, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const text = useMemo(
    () =>
      [
        'PETNEXA EMERGENCY TAG',
        `Pet: ${pet.name} (${pet.type}${pet.breed ? `, ${pet.breed}` : ''})`,
        `Owner: ${user?.name ?? ''}`,
        `Phone: ${user?.phone ?? ''}`,
        form.altPhone && `Alt phone: ${form.altPhone}`,
        form.address && `Address: ${form.address}`,
        form.vetName && `Vet: ${form.vetName}${form.vetPhone ? ` (${form.vetPhone})` : ''}`,
        form.bloodGroup && `Blood group: ${form.bloodGroup}`,
        form.medical && `Medical: ${form.medical}`,
      ].filter(Boolean).join('\n'),
    [pet, user, form],
  )

  const save = () => {
    updatePet(pet.id, { emergency: form })
    toast('Emergency details saved')
  }

  const download = () => {
    const canvas = wrap.current?.querySelector('canvas')
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `${pet.name}-petnexa-qr.png`
    a.click()
    toast('QR image downloaded')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Tag text copied')
    } catch {
      toast('Could not copy on this browser', 'error')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="card grid animate-fade-up gap-4 p-5 sm:p-7">
        <div>
          <h2 className="text-lg font-bold">Details on the tag</h2>
          <p className="text-sm text-ink-500">Your name and phone come from your profile. Fill in the rest.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Alternate phone"><input className="input" value={form.altPhone} onChange={(e) => set('altPhone', e.target.value)} placeholder="Family member" /></Field>
          <Field label="Blood group"><input className="input" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)} placeholder="If known" /></Field>
        </div>
        <Field label="Address / area"><input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Street, area, city" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vet name"><input className="input" value={form.vetName} onChange={(e) => set('vetName', e.target.value)} /></Field>
          <Field label="Vet phone"><input className="input" value={form.vetPhone} onChange={(e) => set('vetPhone', e.target.value)} /></Field>
        </div>
        <Field label="Allergies and medical notes" hint={`${form.medical.length}/200 characters`}>
          <textarea className="input min-h-24 resize-y" maxLength={200} value={form.medical} onChange={(e) => set('medical', e.target.value)} placeholder="e.g. Allergic to chicken. On thyroid medicine." />
        </Field>
        <div className="flex justify-end"><button className="btn-dark" onClick={save}><Save className="h-4 w-4" /> Save details</button></div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="animate-fade-up rounded-3xl bg-ink-900 p-6 text-white" style={{ animationDelay: '100ms' }}>
          <div className="mx-auto mb-4 h-3 w-3 rounded-full bg-ink-700" />
          <div ref={wrap} className="mx-auto w-fit rounded-2xl bg-white p-3">
            <QRCodeCanvas value={text} size={220} level="M" includeMargin={false} fgColor="#0e2a30" />
          </div>
          <p className="mt-4 text-center font-display text-2xl font-extrabold">{pet.name}</p>
          <p className="text-center text-sm text-ink-300">Scan if found · {user?.phone}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button className="btn-primary" onClick={download}><Download className="h-4 w-4" /> PNG</button>
            <button className="btn border border-white/20 text-white hover:bg-white/10" onClick={copy}><Copy className="h-4 w-4" /> Copy text</button>
          </div>
        </div>
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-2xl border border-ink-100 bg-white p-4 text-xs text-ink-700">{text}</pre>
      </aside>
    </div>
  )
}
