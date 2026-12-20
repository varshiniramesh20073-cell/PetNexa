import { createClient } from '@supabase/supabase-js'

// These two values are safe to ship in the browser: the publishable key only
// ever gets the access allowed by Row Level Security. The secret key stays in
// server/.env and is never prefixed with VITE_.
const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ''
const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? ''

function isValidProjectUrl(value: string) {
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) return false
    if (/^sb_(publishable|secret)_/i.test(parsed.hostname)) return false
    if (/your-project-ref|placeholder/i.test(value)) return false
    return true
  } catch {
    return false
  }
}

const looksLikeUrl = isValidProjectUrl(rawUrl)

export const supabaseHasUrl = looksLikeUrl
export const supabaseHasPublishableKey = publishableKey.length > 20 && !publishableKey.startsWith('sb_secret_')

/** False until a real project URL and publishable key are present in the root .env. */
export const supabaseConfigured = supabaseHasUrl && supabaseHasPublishableKey

export const supabaseProjectUrl = rawUrl.replace(/\/+$/, '')

export const supabase = createClient(
  looksLikeUrl ? rawUrl.replace(/\/+$/, '') : 'https://placeholder.supabase.co',
  publishableKey || 'missing-publishable-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)
