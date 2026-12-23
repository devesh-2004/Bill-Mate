import express from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { User } from '../models/User.js'
import { Workspace } from '../models/Workspace.js'
import { WorkspaceMember } from '../models/WorkspaceMember.js'
import { createNotification } from '../lib/notifications.js'
import {
  clearAuthCookie,
  resolveUserFromRequest,
  setAuthCookie,
  signAuthToken,
} from '../lib/auth.js'

const router = express.Router()

const registerSchema = z.object({
  full_name: z.string().min(1, 'Full name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

router.get('/me', async (req, res) => {
  const user = await resolveUserFromRequest(req)
  if (!user) return res.status(401).json({ error: 'Unauthorized' })
  res.json({ user })
})

router.post('/register', async (req, res) => {
  const raw = {
    full_name: String(req.body?.full_name || '').trim(),
    email: String(req.body?.email || '').trim().toLowerCase(),
    password: String(req.body?.password || ''),
  }
  const validated = registerSchema.safeParse(raw)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs' })
  }

  const existing = await User.findOne({ email: raw.email })
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' })
  }

  const password_hash = await bcrypt.hash(raw.password, 10)
  const user = await User.create({
    full_name: raw.full_name,
    email: raw.email,
    password_hash,
  })

  // Auto-provision default workspace for new users
  const workspace = await Workspace.create({ name: 'My Workspace', owner_id: user._id })
  await WorkspaceMember.create({ workspace_id: workspace._id, user_id: user._id, role: 'owner' })
  await createNotification({
    workspace_id: workspace._id,
    user_id: user._id,
    type: 'system',
    title: 'Welcome to BillMate',
    body: `Your workspace "${workspace.name}" is ready.`,
    link: `/dashboard/${workspace.slug || workspace._id}`,
  })

  const token = signAuthToken(user._id)
  setAuthCookie(res, token)
  res.status(201).json({ user: user.toJSON(), token })
})

router.post('/login', async (req, res) => {
  const raw = {
    email: String(req.body?.email || '').trim().toLowerCase(),
    password: String(req.body?.password || ''),
  }
  const validated = loginSchema.safeParse(raw)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs' })
  }

  const user = await User.findOne({ email: raw.email })
  if (!user) {
    return res.status(401).json({ error: 'Invalid login credentials' })
  }

  const valid = await bcrypt.compare(raw.password, user.password_hash)
  if (!valid) {
    return res.status(401).json({ error: 'Invalid login credentials' })
  }

  const token = signAuthToken(user._id)
  setAuthCookie(res, token)
  res.json({ user: user.toJSON(), token })
})

router.post('/logout', (_req, res) => {
  clearAuthCookie(res)
  res.json({ success: true })
})

export default router
