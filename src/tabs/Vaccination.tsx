import { useState } from 'react'
import { vaccines } from '../data'

export default function Vaccination() {
  const [rows, setRows] = useState(vaccines)
  const [pet, setPet] = useState('')
  const [vaccine, setVaccine] = useState('')
  const [due, setDue] = useState('')

  const add = () => {
    if (!pet || !vaccine || !due) return
    setRows([{ pet, vaccine, due, status: 'Upcoming' }, ...rows])
    setPet(''); setVaccine(''); setDue('')
  }
  const color = (s: string) => s === 'Done' ? 'bg-green-100 text-green-700' : s === 'Due soon' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'

  return (
    <div>
      <h2 className="text-xl font-bold">Vaccination Tracker</h2>
      <p className="text-sm text-slate-500">Data is stored locally (IndexedDB via Dexie.js in the full app) so it works offline.</p>
      <div className="bg-white rounded-xl border border-brand-100 p-4 mt-4 grid sm:grid-cols-4 gap-2">
        <input className="border rounded px-3 py-2" placeholder="Pet name" value={pet} onChange={(e) => setPet(e.target.value)} />
        <input className="border rounded px-3 py-2" placeholder="Vaccine" value={vaccine} onChange={(e) => setVaccine(e.target.value)} />
        <input type="date" className="border rounded px-3 py-2" value={due} onChange={(e) => setDue(e.target.value)} />
        <button onClick={add} className="bg-brand-600 text-white rounded px-3 py-2 hover:bg-brand-700">Add</button>
      </div>
      <div className="bg-white rounded-xl border border-brand-100 mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b"><tr><th className="p-3">Pet</th><th>Vaccine</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b last:border-0">
                <td className="p-3">{r.pet}</td><td>{r.vaccine}</td><td>{r.due}</td>
                <td><span className={`px-2 py-0.5 rounded-full text-xs ${color(r.status)}`}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
