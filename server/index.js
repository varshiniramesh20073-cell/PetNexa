import './loadEnv.js'
import { createApp } from './app.js'

const missing = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY'].filter((k) => !(process.env[k] ?? '').trim())
if (missing.length) {
  console.warn(`\nWarning: ${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} missing in server/.env.`)
  console.warn('Login-protected API routes (AI analyzer, help chat, account deletion) will answer 503 until these are filled in.\n')
}
if (!(process.env.GEMINI_API_KEY_ANALYZER ?? '').trim() || !(process.env.GEMINI_API_KEY_CHAT ?? '').trim()) {
  console.warn('Warning: one or both Gemini keys are missing in server/.env; the related AI feature will answer 503.\n')
}

const port = process.env.PORT || 4000
createApp().listen(port, () => console.log(`Petnexa API running on http://localhost:${port}`))
