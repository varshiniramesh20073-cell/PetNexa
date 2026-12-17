import { useState } from 'react'
import { PawPrint, Home, Syringe, QrCode, Users, ShoppingBag, Sparkles, Layers } from 'lucide-react'
import Overview from './tabs/Overview'
import Vaccination from './tabs/Vaccination'
import EmergencyQR from './tabs/EmergencyQR'
import Community from './tabs/Community'
import Store from './tabs/Store'
import AIAnalyzer from './tabs/AIAnalyzer'
import TechStack from './tabs/TechStack'

const tabs = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'vaccination', label: 'Vaccination', icon: Syringe },
  { id: 'qr', label: 'Emergency QR', icon: QrCode },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'store', label: 'Store', icon: ShoppingBag },
  { id: 'ai', label: 'AI Analyzer', icon: Sparkles },
  { id: 'stack', label: 'Tech Stack', icon: Layers },
] as const

type TabId = (typeof tabs)[number]['id']

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-brand-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className="flex items-center gap-2 text-brand-600 font-bold text-xl">
            <PawPrint /> Petnexa
          </div>
          <nav className="flex gap-1 overflow-x-auto mt-2">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm whitespace-nowrap border-b-2 ${
                  tab === id ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-slate-500 hover:text-brand-600'
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {tab === 'overview' && <Overview go={(t) => setTab(t as TabId)} />}
        {tab === 'vaccination' && <Vaccination />}
        {tab === 'qr' && <EmergencyQR />}
        {tab === 'community' && <Community />}
        {tab === 'store' && <Store />}
        {tab === 'ai' && <AIAnalyzer />}
        {tab === 'stack' && <TechStack />}
      </main>

      <footer className="text-center text-xs text-slate-400 py-6">Petnexa – group project overview</footer>
    </div>
  )
}
