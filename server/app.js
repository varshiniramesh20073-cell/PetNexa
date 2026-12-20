import './loadEnv.js'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import account from './routes/account.js'
import ai from './routes/ai.js'

export function createApp() {
  const app = express()

  // Set FRONTEND_ORIGIN (comma separated) to lock the API to your website. Empty means any site can call it.
  const origins = (process.env.FRONTEND_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  app.use(cors({ origin: origins.length ? origins : true }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/account', account)
  app.use('/api/ai', ai)

  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err)
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'Video is too large. Please upload a video under 25 MB.' })
      }
      return res.status(400).json({ error: 'Could not read the upload. Please send one video file in the "video" field.' })
    }
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' })
    console.error(err)
    res.status(500).json({ error: 'Server error. Please try again.' })
  })

  return app
}

export default createApp()
