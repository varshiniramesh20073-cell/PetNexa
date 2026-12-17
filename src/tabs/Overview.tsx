import { Syringe, QrCode, Users, ShoppingBag, Sparkles } from 'lucide-react'

const features = [
  { id: 'vaccination', icon: Syringe, title: 'Offline Vaccination Tracker', text: 'Store pet profiles and vaccine schedules on the device. Reminders work without internet.' },
  { id: 'qr', icon: QrCode, title: 'Emergency Collar QR', text: 'Printable QR on the collar. Anyone can scan it to see owner contact, medical notes and location.' },
  { id: 'community', icon: Users, title: 'Community & Newborn Alerts', text: 'Share photos, care tips, litter announcements and lost/found alerts with nearby owners.' },
  { id: 'store', icon: ShoppingBag, title: 'Pet Store', text: 'Browse dog food, treats, collars and custom QR keychains.' },
  { id: 'ai', icon: Sparkles, title: 'AI Emotion Analyzer', text: 'Upload a short pet video to detect emotions like happy, playful or anxious.' },
]

export default function Overview({ go }: { go: (id: string) => void }) {
  return (
    <div>
      <section className="bg-gradient-to-br from-brand-500 to-brand-700 text-white rounded-2xl p-8">
        <h1 className="text-3xl font-bold">Petnexa</h1>
        <p className="mt-2 max-w-xl text-brand-100">
          Offline-first pet care: vaccination tracking, emergency collar QR, pet community, store and an AI video emotion analyzer.
        </p>
      </section>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {features.map(({ id, icon: Icon, title, text }) => (
          <button key={id} onClick={() => go(id)} className="text-left bg-white rounded-xl p-5 border border-brand-100 hover:shadow-md transition">
            <Icon className="text-brand-600" />
            <h3 className="font-semibold mt-3">{title}</h3>
            <p className="text-sm text-slate-500 mt-1">{text}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
