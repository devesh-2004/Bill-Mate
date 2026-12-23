import express from 'express'
import { requireAuth } from '../lib/auth.js'
import { getUserWorkspaces, getWorkspaceBySlug } from '../lib/workspace.js'
import { createNotification } from '../lib/notifications.js'
import { subscribeWorkspaceEvents } from '../lib/events.js'
import { Workspace } from '../models/Workspace.js'
import { WorkspaceMember } from '../models/WorkspaceMember.js'
import { Notification } from '../models/Notification.js'
import { Invoice } from '../models/Invoice.js'
import { Client } from '../models/Client.js'
import { ActivityLog } from '../models/ActivityLog.js'

const router = express.Router()
router.use(requireAuth)

router.get('/', async (req, res) => {
  const workspaces = await getUserWorkspaces(req.user.id)
  res.json({ workspaces })
})

router.post('/', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const slug = String(req.body?.slug || '').trim().toLowerCase()

  if (!name || !slug) {
    return res.status(400).json({ error: 'Name and slug are required' })
  }

  try {
    const existing = await Workspace.findOne({ slug })
    if (existing) {
      return res.status(409).json({ error: 'That workspace URL is already taken. Try another slug.' })
    }

    const workspace = await Workspace.create({
      name,
      slug,
      owner_id: req.user.id,
    })

    await WorkspaceMember.findOneAndUpdate(
      { workspace_id: workspace._id, user_id: req.user.id },
      { $setOnInsert: { workspace_id: workspace._id, user_id: req.user.id, role: 'owner' } },
      { upsert: true, new: true }
    )

    await createNotification({
      workspace_id: workspace._id,
      user_id: req.user.id,
      type: 'system',
      title: 'Welcome to BillMate',
      body: `Your workspace "${workspace.name}" is ready.`,
      link: `/dashboard/${workspace.slug}`,
    })

    return res.status(201).json({ workspace: { ...workspace.toJSON(), role: 'owner' } })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'That workspace URL is already taken. Try another slug.' })
    }
    return res.status(500).json({ error: err.message })
  }
})

router.get('/:slug', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const notifications = await Notification.find({
    workspace_id: workspace.id,
    $or: [{ user_id: null }, { user_id: req.user.id }],
  })
    .sort({ created_at: -1 })
    .limit(30)

  res.json({ workspace, notifications: notifications.map((n) => n.toJSON()) })
})

router.get('/:slug/events', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders?.()

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n')
  }, 25000)

  const unsubscribe = subscribeWorkspaceEvents(workspace.id, (event) => {
    if (event.type === 'notification') {
      const n = event.payload
      if (n.user_id && String(n.user_id) !== String(req.user.id)) return
    }
    res.write(`event: ${event.type}\n`)
    res.write(`data: ${JSON.stringify(event.payload)}\n\n`)
  })

  req.on('close', () => {
    clearInterval(keepAlive)
    unsubscribe()
  })
})

router.get('/:slug/overview', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const today = new Date().toISOString().split('T')[0]
  await Invoice.updateMany(
    { workspace_id: workspace.id, status: 'Pending', due_date: { $lt: today } },
    { $set: { status: 'Overdue' } }
  )

  const [invoices, clientCount] = await Promise.all([
    Invoice.find({ workspace_id: workspace.id })
      .select('total created_at status')
      .sort({ created_at: 1 }),
    Client.countDocuments({ workspace_id: workspace.id }),
  ])

  const totalRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((acc, c) => acc + (Number(c.total) || 0), 0)
  const pendingAmount = invoices
    .filter((i) => i.status === 'Pending')
    .reduce((acc, c) => acc + (Number(c.total) || 0), 0)
  const overdueAmount = invoices
    .filter((i) => i.status === 'Overdue')
    .reduce((acc, c) => acc + (Number(c.total) || 0), 0)

  const stats = {
    totalRevenue,
    pendingAmount,
    overdueAmount,
    invoiceCount: invoices.length,
    pendingCount: invoices.filter((i) => i.status === 'Pending').length,
    overdueCount: invoices.filter((i) => i.status === 'Overdue').length,
    clientCount,
  }

  const monthlyMap = invoices.reduce((acc, curr) => {
    const date = new Date(curr.created_at)
    const month = date.toLocaleString('default', { month: 'short', year: 'numeric' })
    if (!acc[month]) acc[month] = { revenue: 0, loss: 0 }
    if (curr.status === 'Paid') acc[month].revenue += Number(curr.total)
    else if (curr.status === 'Overdue') acc[month].loss += Number(curr.total)
    return acc
  }, {})

  const revenueData = Object.entries(monthlyMap).map(([name, values]) => ({
    name,
    total: values.revenue,
    loss: values.loss,
    profit: values.revenue,
  }))

  res.json({ stats, revenueData, currency: workspace.currency || 'USD' })
})

router.get('/:slug/search', async (req, res) => {
  const q = String(req.query.q || '').trim()
  if (q.length < 2) return res.json({ results: [] })

  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const rx = new RegExp(escaped, 'i')

  const [clients, invoices, members, notifications, activities] = await Promise.all([
    Client.find({
      workspace_id: workspace.id,
      $or: [{ name: rx }, { email: rx }, { phone: rx }, { billing_name: rx }],
    }).limit(15),
    Invoice.find({
      workspace_id: workspace.id,
      $or: [{ invoice_number: rx }, { notes: rx }, { status: rx }],
    }).limit(15),
    WorkspaceMember.find({ workspace_id: workspace.id }).populate('user_id', 'full_name email'),
    Notification.find({
      workspace_id: workspace.id,
      $or: [{ title: rx }, { body: rx }],
    }).limit(10),
    ActivityLog.find({
      workspace_id: workspace.id,
      $or: [{ action: rx }, { entity_type: rx }],
    }).limit(10),
  ])

  const results = [
    ...clients.map((c) => ({
      entity_type: 'client',
      entity_id: c._id.toString(),
      title: c.name,
      subtitle: c.email || c.phone || '',
      rank: 1,
    })),
    ...invoices.map((i) => ({
      entity_type: 'invoice',
      entity_id: i._id.toString(),
      title: i.invoice_number,
      subtitle: `${i.status} · ${i.total ?? ''}`,
      rank: 1,
    })),
    ...members
      .filter((m) => m.user_id && (rx.test(m.user_id.full_name || '') || rx.test(m.user_id.email || '')))
      .slice(0, 10)
      .map((m) => ({
        entity_type: 'member',
        entity_id: m.user_id._id.toString(),
        title: m.user_id.full_name || m.user_id.email,
        subtitle: m.role,
        rank: 1,
      })),
    ...notifications.map((n) => ({
      entity_type: 'notification',
      entity_id: n._id.toString(),
      title: n.title,
      subtitle: n.body || '',
      rank: 0.8,
    })),
    ...activities.map((a) => ({
      entity_type: 'activity',
      entity_id: a._id.toString(),
      title: a.action,
      subtitle: `${a.entity_type} · ${a.entity_id || ''}`,
      rank: 0.7,
    })),
  ].slice(0, 50)

  res.json({ results })
})

export default router
