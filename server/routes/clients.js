import crypto from 'node:crypto'
import express from 'express'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug, verifyCanEdit } from '../lib/workspace.js'
import { createNotification } from '../lib/notifications.js'
import { Client } from '../models/Client.js'
import { Invoice } from '../models/Invoice.js'
import { RecurringInvoice } from '../models/RecurringInvoice.js'
import { ClientPortalAccess } from '../models/ClientPortalAccess.js'
import { Dispute } from '../models/Dispute.js'
import { Message } from '../models/Message.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

const clientSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
})

async function getClientRiskStats(clientId) {
  const invoices = await Invoice.find({
    client_id: clientId,
    status: 'Paid',
    paid_at: { $ne: null },
  }).select('due_date paid_at')

  if (!invoices.length) {
    return { riskLevel: 'Unknown', avgDelay: 0, totalInvoices: 0, lateRate: 0 }
  }

  let totalDelay = 0
  let lateCount = 0
  invoices.forEach((inv) => {
    const due = new Date(inv.due_date).getTime()
    const paid = new Date(inv.paid_at).getTime()
    const diffDays = (paid - due) / (1000 * 3600 * 24)
    if (diffDays > 0) {
      totalDelay += diffDays
      lateCount++
    }
  })

  const avgDelay = totalDelay / invoices.length
  const lateRate = (lateCount / invoices.length) * 100
  let riskLevel = 'Low'
  if (avgDelay > 7) riskLevel = 'High'
  else if (avgDelay > 2) riskLevel = 'Medium'

  return {
    riskLevel,
    avgDelay: Math.round(avgDelay * 10) / 10,
    totalInvoices: invoices.length,
    lateRate: Math.round(lateRate),
  }
}

router.get('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const search = String(req.query.q || '').trim()
  const filter = { workspace_id: workspace.id }
  if (search) {
    filter.name = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  }

  const clients = await Client.find(filter).sort({ created_at: -1 })
  res.json({ clients: clients.map((c) => c.toJSON()), role: workspace.role })
})

router.post('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const rawData = {
    name: String(req.body?.name || ''),
    email: String(req.body?.email || ''),
    phone: String(req.body?.phone || ''),
    address: String(req.body?.address || ''),
  }
  const validated = clientSchema.safeParse(rawData)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const client = await Client.create({ ...rawData, workspace_id: workspace.id })

  await createNotification({
    workspace_id: workspace.id,
    type: 'info',
    title: 'New client added',
    body: `Client ${rawData.name} added successfully.`,
    link: `/dashboard/${req.params.slug}/clients`,
  })

  res.status(201).json({ client: client.toJSON() })
})

router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const client = await Client.findOne({ _id: req.params.id, workspace_id: workspace.id })
  if (!client) return res.status(404).json({ error: 'Client not found.' })

  const [invoices, riskStats] = await Promise.all([
    Invoice.find({ client_id: client._id, workspace_id: workspace.id })
      .select('invoice_number status total currency due_date')
      .sort({ created_at: -1 }),
    getClientRiskStats(client._id),
  ])

  res.json({
    client: client.toJSON(),
    invoices: invoices.map((i) => i.toJSON()),
    riskStats,
    role: workspace.role,
  })
})

router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const rawData = {
    name: String(req.body?.name || ''),
    email: String(req.body?.email || ''),
    phone: String(req.body?.phone || ''),
    address: String(req.body?.address || ''),
  }
  const validated = clientSchema.safeParse(rawData)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, workspace_id: workspace.id },
    { $set: rawData },
    { new: true }
  )

  if (!client) return res.status(404).json({ error: 'Client not found.' })
  res.json({ client: client.toJSON() })
})

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const deleted = await Client.findOneAndDelete({ _id: req.params.id, workspace_id: workspace.id })
  if (!deleted) return res.status(404).json({ error: 'Client not found.' })

  await Promise.all([
    Invoice.deleteMany({ client_id: req.params.id, workspace_id: workspace.id }),
    RecurringInvoice.deleteMany({ client_id: req.params.id, workspace_id: workspace.id }),
    ClientPortalAccess.deleteMany({ client_id: req.params.id, workspace_id: workspace.id }),
    Dispute.deleteMany({ client_id: req.params.id, workspace_id: workspace.id }),
    Message.deleteMany({ client_id: req.params.id, workspace_id: workspace.id }),
  ])

  res.json({ success: true })
})

router.post('/:id/portal-token', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const client = await Client.findOne({ _id: req.params.id, workspace_id: workspace.id })
  if (!client) return res.status(404).json({ error: 'Client not found.' })

  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  await ClientPortalAccess.deleteMany({ client_id: client._id })
  await ClientPortalAccess.create({
    workspace_id: workspace.id,
    client_id: client._id,
    token_hash: tokenHash,
    expires_at: expiresAt,
  })

  res.json({ success: true, token: rawToken })
})

router.get('/:id/messages', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const client = await Client.findOne({ _id: req.params.id, workspace_id: workspace.id }).select('name')
  if (!client) return res.status(404).json({ error: 'Client not found.' })

  const [disputes, messages] = await Promise.all([
    Dispute.find({ client_id: client._id, workspace_id: workspace.id })
      .populate('invoice_id', 'invoice_number')
      .sort({ created_at: -1 }),
    Message.find({ client_id: client._id, workspace_id: workspace.id })
      .populate('invoice_id', 'invoice_number')
      .populate('sender_user_id', 'full_name')
      .sort({ created_at: 1 }),
  ])

  res.json({
    client: client.toJSON(),
    disputes: disputes.map((d) => {
      const obj = d.toJSON()
      return {
        ...obj,
        invoices: d.invoice_id ? { invoice_number: d.invoice_id.invoice_number } : null,
        invoice_id: d.invoice_id?._id?.toString() || null,
      }
    }),
    messages: messages.map((m) => {
      const obj = m.toJSON()
      return {
        ...obj,
        invoices: m.invoice_id ? { invoice_number: m.invoice_id.invoice_number } : null,
        invoice_id: m.invoice_id?._id?.toString() || null,
        profiles: m.sender_user_id ? { full_name: m.sender_user_id.full_name } : null,
      }
    }),
  })
})

router.post('/:id/messages', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Client not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const body = String(req.body?.body || '').trim()
  if (!body) return res.status(400).json({ error: 'Message body is required.' })

  await Message.create({
    workspace_id: workspace.id,
    client_id: req.params.id,
    sender_type: 'workspace',
    sender_user_id: req.user.id,
    body,
    dispute_id: req.body?.disputeId || null,
    invoice_id: req.body?.invoiceId || null,
  })

  res.status(201).json({ success: true })
})

export default router
