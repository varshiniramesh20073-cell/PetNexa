import { useState } from 'react'
import { Heart } from 'lucide-react'
import { posts as initial } from '../data'

export default function Community() {
  const [posts, setPosts] = useState(initial)
  const [text, setText] = useState('')
  const [type, setType] = useState('Care tip')

  const post = () => {
    if (!text.trim()) return
    setPosts([{ user: 'You', type, text, likes: 0 }, ...posts])
    setText('')
  }
  const like = (i: number) => setPosts(posts.map((p, j) => (j === i ? { ...p, likes: p.likes + 1 } : p)))

  return (
    <div>
      <h2 className="text-xl font-bold">Community</h2>
      <p className="text-sm text-slate-500">Care tips, newborn litter announcements and lost/found alerts.</p>
      <div className="bg-white rounded-xl border border-brand-100 p-4 mt-4 space-y-2">
        <textarea className="border rounded px-3 py-2 w-full" rows={2} placeholder="Share something..." value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2">
          <select className="border rounded px-2 py-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
            <option>Care tip</option><option>Newborn alert</option><option>Lost / Found</option>
          </select>
          <button onClick={post} className="bg-brand-600 text-white rounded px-4 py-2 text-sm hover:bg-brand-700">Post</button>
        </div>
      </div>
      <div className="space-y-3 mt-4">
        {posts.map((p, i) => (
          <div key={i} className="bg-white rounded-xl border border-brand-100 p-4">
            <div className="flex justify-between text-sm"><b>{p.user}</b><span className="text-xs bg-brand-100 text-brand-700 rounded-full px-2 py-0.5">{p.type}</span></div>
            <p className="mt-2 text-sm">{p.text}</p>
            <button onClick={() => like(i)} className="mt-2 flex items-center gap-1 text-sm text-slate-500 hover:text-red-500"><Heart size={14} /> {p.likes}</button>
          </div>
        ))}
      </div>
    </div>
  )
}
