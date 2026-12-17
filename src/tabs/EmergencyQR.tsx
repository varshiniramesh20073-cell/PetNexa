import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

export default function EmergencyQR() {
  const [f, setF] = useState({ pet: 'Bruno', owner: 'Karthik', phone: '+91 98765 43210', notes: 'Allergic to chicken' })
  const set = (k: string, v: string) => setF({ ...f, [k]: v })
  const link = `https://petnexa.app/sos/${encodeURIComponent(f.pet.toLowerCase())}`

  return (
    <div>
      <h2 className="text-xl font-bold">Emergency Collar QR</h2>
      <p className="text-sm text-slate-500">Fill details to generate a printable QR. Scanning shows owner contact and medical notes.</p>
      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <div className="bg-white rounded-xl border border-brand-100 p-4 space-y-2">
          {([['pet', 'Pet name'], ['owner', 'Owner name'], ['phone', 'Phone'], ['notes', 'Medical notes']] as const).map(([k, l]) => (
            <label key={k} className="block text-sm">{l}
              <input className="border rounded px-3 py-2 w-full mt-1" value={f[k]} onChange={(e) => set(k, e.target.value)} />
            </label>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-brand-100 p-4 flex flex-col items-center">
          <QRCodeSVG value={link} size={180} />
          <p className="text-xs text-slate-400 mt-2 break-all text-center">{link}</p>
          <div className="text-sm mt-3 text-center">
            <b>{f.pet}</b> · Owner: {f.owner}<br />{f.phone}<br />{f.notes}
          </div>
          <button onClick={() => window.print()} className="mt-3 bg-brand-600 text-white rounded px-4 py-2 text-sm hover:bg-brand-700">Print tag</button>
        </div>
      </div>
    </div>
  )
}
