import { Router } from 'express'
import { supabaseAdmin, requireAuth } from '../middleware.js'

const r = Router()

// Deleting a login needs the secret key, so this one account action stays on the server.
// The profile, pets and vaccines are removed by ON DELETE CASCADE. Authored community
// content is removed first so it cannot be linked back to the closed account.
r.delete('/', requireAuth, async (req, res) => {
  try {
    const userId = req.userId
    const cleanups = await Promise.all([
      supabaseAdmin.from('post_comments').delete().eq('author_id', userId),
      supabaseAdmin.from('posts').delete().eq('author_id', userId),
      supabaseAdmin.from('litter_alerts').delete().eq('author_id', userId),
    ])
    const cleanupError = cleanups.find((result) => result.error)?.error
    if (cleanupError) {
      console.error('[account] content cleanup failed:', cleanupError.message)
      return res.status(500).json({ error: 'Could not delete your account. Please try again.' })
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (error) {
      console.error('[account] delete failed:', error.message)
      return res.status(500).json({ error: 'Could not delete your account. Please try again.' })
    }
    res.json({ ok: true })
  } catch (err) {
    console.error('[account]', err?.message ?? err)
    res.status(500).json({ error: 'Could not delete your account. Please try again.' })
  }
})

export default r
