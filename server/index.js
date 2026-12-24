import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import { connectDB } from './lib/db.js'
import authRouter from './routes/auth.js'
import workspacesRouter from './routes/workspaces.js'
import clientsRouter from './routes/clients.js'
import invoicesRouter from './routes/invoices.js'
import aiRouter from './routes/ai.js'
import expensesRouter from './routes/expenses.js'
import recurringRouter from './routes/recurring.js'
import notificationsRouter from './routes/notifications.js'
import teamRouter from './routes/team.js'
import portalRouter from './routes/portal.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

dotenv.config({ path: path.join(rootDir, '.env.local') })
dotenv.config({ path: path.join(rootDir, '.env') })

const app = express()
const port = Number(process.env.PORT || process.env.API_PORT || 4000)

const defaultAllowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]

const configuredOrigins = [
  process.env.VITE_SITE_URL,
  process.env.APP_URL,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  ...(process.env.CORS_ORIGINS || '').split(','),
]
  .map((o) => (o || '').trim().replace(/\/+$/, ''))
  .filter(Boolean)

const allowedOrigins = new Set([...defaultAllowedOrigins, ...configuredOrigins])

app.set('trust proxy', 1)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has('*') || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true)
      }
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return callback(null, true)
      }
      return callback(null, false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  })
)
app.use(express.json({ limit: '5mb' }))
app.use(cookieParser())

app.use('/api', async (_req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (err) {
    console.error('Database connection error:', err.message)
    res.status(503).json({ error: 'Database connection failed.' })
  }
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, db: 'mongodb' })
})

app.use('/api/auth', authRouter)
app.use('/api/portal', portalRouter)
app.use('/api/workspaces', workspacesRouter)
app.use('/api/workspaces/:slug/clients', clientsRouter)
app.use('/api/workspaces/:slug/invoices', invoicesRouter)
app.use('/api/workspaces/:slug', aiRouter)
app.use('/api/workspaces/:slug', expensesRouter)
app.use('/api/workspaces/:slug/recurring', recurringRouter)
app.use('/api/workspaces/:slug/team', teamRouter)
app.use('/api', notificationsRouter)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' })
})

// Serve built React SPA in standalone Node mode
const distDir = path.join(rootDir, 'dist')
if (!process.env.VERCEL && !globalThis.__BILLMATE_SERVERLESS__ && fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

if (!process.env.VERCEL && !globalThis.__BILLMATE_SERVERLESS__) {
  connectDB()
    .then(() => {
      app.listen(port, () => {
        console.log(`BillMate MERN server listening on http://localhost:${port}`)
      })
    })
    .catch((err) => {
      console.error('Failed to connect to MongoDB:', err.message)
      process.exit(1)
    })
}

export default app