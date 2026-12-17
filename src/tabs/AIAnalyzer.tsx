import { useState } from 'react'
import { Upload } from 'lucide-react'

const moods = [
  { label: 'Happy', pct: 62 },
  { label: 'Playful', pct: 25 },
  { label: 'Anxious', pct: 8 },
  { label: 'Alert', pct: 5 },
]

export default function AIAnalyzer() {
  const [file, setFile] = useState<File | null>(null)
  const [done, setDone] = useState(false)

  return (
    <div>
      <h2 className="text-xl font-bold">AI Emotion & Behavior Analyzer</h2>
      <p className="text-sm text-slate-500">Upload a short video. The full app sends it to Google AI Studio for analysis; this preview shows sample output.</p>
      <label className="mt-4 block bg-white border-2 border-dashed border-brand-500 rounded-xl p-8 text-center cursor-pointer">
        <Upload className="mx-auto text-brand-600" />
        <span className="block mt-2 text-sm">{file ? file.name : 'Click to choose a pet video'}</span>
        <input type="file" accept="video/*" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setDone(false) }} />
      </label>
      <button disabled={!file} onClick={() => setDone(true)} className="mt-3 bg-brand-600 text-white rounded px-4 py-2 text-sm hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400">Analyze</button>
      {done && (
        <div className="bg-white rounded-xl border border-brand-100 p-4 mt-4 space-y-2">
          <div className="text-xs text-slate-400">Sample result</div>
          {moods.map((m) => (
            <div key={m.label} className="text-sm">
              <div className="flex justify-between"><span>{m.label}</span><span>{m.pct}%</span></div>
              <div className="h-2 bg-brand-100 rounded"><div className="h-2 bg-brand-600 rounded" style={{ width: `${m.pct}%` }} /></div>
            </div>
          ))}
          <p className="text-sm text-slate-600 pt-2">Insight: Your pet looks relaxed and happy. Keep up regular play time.</p>
        </div>
      )}
    </div>
  )
}
