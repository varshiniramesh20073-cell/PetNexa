import { stack } from '../data'

export default function TechStack() {
  return (
    <div>
      <h2 className="text-xl font-bold">Tech Stack</h2>
      <div className="bg-white rounded-xl border border-brand-100 mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b"><tr><th className="p-3">Layer</th><th>Technology</th><th>Role</th></tr></thead>
          <tbody>
            {stack.map(([l, t, r]) => (
              <tr key={l} className="border-b last:border-0"><td className="p-3 font-medium">{l}</td><td>{t}</td><td className="text-slate-500">{r}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
