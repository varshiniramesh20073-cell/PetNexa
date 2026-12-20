import { createClient } from '@supabase/supabase-js'

// Server-only Supabase client. The secret key bypasses Row Level Security, so it
// must never be shipped to the browser (no VITE_ prefix) or committed to git.
const url = (process.env.SUPABASE_URL ?? '').trim()
const secretKey = (process.env.SUPABASE_SECRET_KEY ?? '').trim()
const configured =
  /^https:\/\/.+/i.test(url) &&
  !/your-project-ref|placeholder/i.test(url) &&
  secretKey.length > 20 &&
  !/your_secret_key/i.test(secretKey)

export const supabaseAdmin = configured
  ? createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
  : null

/**
 * Checks the Supabase access token sent by the website (Authorization: Bearer <token>)
 * and puts the verified user id on req.userId.
 */
export async function requireAuth(req, res, next) {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'The server database is not set up yet. Add SUPABASE_URL and SUPABASE_SECRET_KEY to server/.env.' })
  }
  const token = (req.headers.authorization || '').replace(/^Bearer /, '').trim()
  if (!token) return res.status(401).json({ error: 'Please log in again.' })

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token)
    if (error || !data?.user) return res.status(401).json({ error: 'Please log in again.' })
    req.userId = data.user.id
    next()
  } catch (err) {
    console.error('[auth]', err?.message ?? err)
    res.status(503).json({ error: 'Could not verify your login right now. Please try again.' })
  }
}
