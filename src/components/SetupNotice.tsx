import { CheckCircle2, CircleAlert, Database, KeyRound, Link2 } from 'lucide-react'
import Logo from './Logo'
import { supabaseHasPublishableKey, supabaseHasUrl } from '../lib/supabase'

const STEPS = [
  {
    icon: Link2,
    title: 'Copy your Project URL',
    text: 'Supabase Dashboard → Project Settings → Data API → Project URL. It looks like https://your-project-ref.supabase.co',
  },
  {
    icon: KeyRound,
    title: 'Add it to the root .env file',
    text: 'Set VITE_SUPABASE_URL to that URL. The publishable key is already saved there. Restart npm run dev after editing.',
  },
  {
    icon: Database,
    title: 'Create the tables once',
    text: 'Open Supabase Dashboard → SQL Editor, paste the contents of supabase/schema.sql from this project and press Run.',
  },
  {
    icon: CheckCircle2,
    title: 'Tell the Node API the same project',
    text: 'In server/.env set SUPABASE_URL (same URL) and SUPABASE_SECRET_KEY (your sb_secret_… key). Restart the API.',
  },
]

export default function SetupNotice() {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-50 px-4 py-10">
      <div className="w-full max-w-2xl animate-fade-up">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card p-6 sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            <CircleAlert className="h-3.5 w-3.5" /> One value still needed
          </span>
          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Connect your Supabase project</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            This site now reads and saves everything through Supabase. A Supabase key is not the same as the project address, so the app needs your
            project URL from the dashboard before it can load your data.
          </p>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3.5 py-2.5 text-sm">
              {supabaseHasUrl ? <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-500" /> : <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" />}
              <span className={supabaseHasUrl ? 'text-ink-700' : 'font-semibold text-amber-800'}>Project URL: {supabaseHasUrl ? 'saved' : 'missing'}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3.5 py-2.5 text-sm">
              {supabaseHasPublishableKey ? <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-500" /> : <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" />}
              <span className={supabaseHasPublishableKey ? 'text-ink-700' : 'font-semibold text-amber-800'}>Publishable key: {supabaseHasPublishableKey ? 'saved' : 'missing'}</span>
            </div>
          </div>

          <ol className="mt-6 grid gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3.5 rounded-2xl border border-ink-100 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <s.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold"><span className="mr-1.5 text-ink-400">{i + 1}.</span>{s.title}</p>
                  <p className="mt-1 break-words text-sm leading-relaxed text-ink-600">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-5 rounded-xl bg-ink-50 px-4 py-3 text-xs leading-relaxed text-ink-500">
            Keep the <code className="rounded bg-white px-1 py-0.5 font-semibold text-ink-700">sb_secret_…</code> key out of the browser: it belongs only in
            <code className="mx-1 rounded bg-white px-1 py-0.5 font-semibold text-ink-700">server/.env</code>. The browser only uses the
            <code className="mx-1 rounded bg-white px-1 py-0.5 font-semibold text-ink-700">sb_publishable_…</code> key together with Row Level Security.
          </p>
        </div>
      </div>
    </div>
  )
}
