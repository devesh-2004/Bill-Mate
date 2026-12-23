import express from 'express'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug, verifyCanEdit } from '../lib/workspace.js'
import { createNotification } from '../lib/notifications.js'
import { emitWorkspaceEvent } from '../lib/events.js'
import { Invoice } from '../models/Invoice.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { Dispute } from '../models/Dispute.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

const invoiceSchema = z.object({
  client_id: z.string().refine(isValidId, { message: 'Invalid client ID' }),
  invoice_number: z.string().min(1),
  status: z.enum(['Draft', 'Paid', 'Pending', 'Overdue', 'Cancelled']),
  issue_date: z.string().optional().nullable(),
  due_date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date' }),
  currency: z.string().default('USD'),
  tax_rate: z.coerce.number().min(0).max(100).default(0),
  notes: z.string().optional().nullable(),
  terms: z.string().optional().nullable(),
})

function formatInvoice(doc) {
  const obj = doc.toJSON()
  const clientDoc = doc.client_id && typeof doc.client_id === 'object' && doc.client_id.name ? doc.client_id : null
  return {
    ...obj,
    clients: clientDoc ? clientDoc.toJSON() : null,
    client_id: clientDoc ? clientDoc._id.toString() : obj.client_id?.toString(),
  }
}

router.get('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const search = String(req.query.q || '').trim().toLowerCase()
  const status = String(req.query.status || 'All')

  const filter = { workspace_id: workspace.id }
  if (status && status !== 'All') filter.status = status

  const docs = await Invoice.find(filter)
    .populate('client_id', 'name email phone address')
    .sort({ created_at: -1 })

  let invoices = docs.map(formatInvoice)
  if (search) {
    invoices = invoices.filter(
      (inv) =>
        inv.invoice_number?.toLowerCase().includes(search) ||
        inv.clients?.name?.toLowerCase().includes(search)
    )
  }

  res.json({ invoices, role: workspace.role })
})

router.post('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : []
  if (!items.length) return res.status(400).json({ error: 'At least one item is required.' })

  const rawData = {
    client_id: req.body?.client_id,
    invoice_number: req.body?.invoice_number,
    status: req.body?.status,
    issue_date: req.body?.issue_date || null,
    due_date: req.body?.due_date,
    currency: req.body?.currency || 'USD',
    tax_rate: req.body?.tax_rate ?? 0,
    notes: req.body?.notes || null,
    terms: req.body?.terms || null,
  }

  const validated = invoiceSchema.safeParse(rawData)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const taxRate = Number(rawData.tax_rate) || 0
  const subtotal = items.reduce((acc, item) => acc + Number(item.quantity) * Number(item.price), 0)
  const tax = subtotal * (taxRate / 100)
  const total = subtotal + tax

  try {
    const invoice = await Invoice.create({
      ...rawData,
      tax_rate: taxRate,
      workspace_id: workspace.id,
      subtotal,
      tax,
      total,
      invoice_items: items.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        price: Number(item.price),
      })),
    })

    await ActivityLog.create({
      user_id: req.user.id,
      workspace_id: workspace.id,
      entity_type: 'invoice',
      entity_id: invoice._id.toString(),
      action: 'created',
      metadata: { invoice_number: invoice.invoice_number, total },
    })

    await createNotification({
      workspace_id: workspace.id,
      type: 'invoice',
      title: 'Invoice created',
      body: `Invoice ${invoice.invoice_number} created.`,
      entity_type: 'invoice',
      entity_id: invoice._id.toString(),
      link: `/dashboard/${req.params.slug}/invoices/${invoice._id.toString()}`,
    })

    emitWorkspaceEvent(workspace.id, 'invoice', { id: invoice._id.toString(), action: 'created' })
    res.status(201).json({ invoice: invoice.toJSON() })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An invoice with this number already exists in the workspace.' })
    }
    return res.status(400).json({ error: err.message })
  }
})

router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Invoice not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const [invoiceDoc, logs] = await Promise.all([
    Invoice.findOne({ _id: req.params.id, workspace_id: workspace.id }).populate('client_id'),
    ActivityLog.find({ entity_id: req.params.id, workspace_id: workspace.id }).sort({ created_at: -1 }),
  ])

  if (!invoiceDoc) return res.status(404).json({ error: 'Invoice not found.' })
  res.json({
    invoice: formatInvoice(invoiceDoc),
    activityLogs: logs.map((l) => l.toJSON()),
  })
})

router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Invoice not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : []
  if (!items.length) return res.status(400).json({ error: 'At least one item is required.' })

  const rawData = {
    client_id: req.body?.client_id,
    invoice_number: req.body?.invoice_number,
    status: req.body?.status,
    issue_date: req.body?.issue_date || null,
    due_date: req.body?.due_date,
    currency: req.body?.currency || 'USD',
    tax_rate: req.body?.tax_rate ?? 0,
    notes: req.body?.notes || null,
    terms: req.body?.terms || null,
  }

  const validated = invoiceSchema.safeParse(rawData)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const taxRate = Number(rawData.tax_rate) || 0
  const subtotal = items.reduce((acc, item) => acc + Number(item.quantity) * Number(item.price), 0)
  const tax = subtotal * (taxRate / 100)
  const total = subtotal + tax

  const updated = await Invoice.findOneAndUpdate(
    { _id: req.params.id, workspace_id: workspace.id },
    {
      $set: {
        ...rawData,
        tax_rate: taxRate,
        subtotal,
        tax,
        total,
        invoice_items: items.map((item) => ({
          description: item.description,
          quantity: Number(item.quantity),
          price: Number(item.price),
        })),
      },
    },
    { new: true }
  )

  if (!updated) return res.status(404).json({ error: 'Invoice not found.' })

  await ActivityLog.create({
    user_id: req.user.id,
    workspace_id: workspace.id,
    entity_type: 'invoice',
    entity_id: req.params.id,
    action: 'updated',
    metadata: { invoice_number: rawData.invoice_number, status: rawData.status, total },
  })

  emitWorkspaceEvent(workspace.id, 'invoice', { id: req.params.id, action: 'updated' })
  res.json({ success: true })
})

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Invoice not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const deleted = await Invoice.findOneAndDelete({ _id: req.params.id, workspace_id: workspace.id })
  if (!deleted) return res.status(404).json({ error: 'Invoice not found.' })

  await Promise.all([
    Dispute.deleteMany({ invoice_id: req.params.id, workspace_id: workspace.id }),
    ActivityLog.create({
      user_id: req.user.id,
      workspace_id: workspace.id,
      entity_type: 'invoice',
      entity_id: req.params.id,
      action: 'deleted',
      metadata: { id: req.params.id },
    }),
  ])

  emitWorkspaceEvent(workspace.id, 'invoice', { id: req.params.id, action: 'deleted' })
  res.json({ success: true })
})

router.post('/:id/mark-paid', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Invoice not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const paidAt = new Date()
  const paidInvoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, workspace_id: workspace.id },
    { $set: { status: 'Paid', paid_at: paidAt } },
    { new: true }
  )
  if (!paidInvoice) return res.status(404).json({ error: 'Invoice not found.' })

  await ActivityLog.create({
    user_id: req.user.id,
    workspace_id: workspace.id,
    entity_type: 'invoice',
    entity_id: req.params.id,
    action: 'status_changed',
    metadata: { status: 'Paid', paid_at: paidAt.toISOString() },
  })

  await createNotification({
    workspace_id: workspace.id,
    type: 'payment',
    title: 'Payment received',
    body: `Payment received for ${paidInvoice.invoice_number}.`,
    entity_type: 'invoice',
    entity_id: req.params.id,
  })

  emitWorkspaceEvent(workspace.id, 'invoice', { id: req.params.id, action: 'paid' })
  res.json({ success: true })
})

router.post('/:id/mark-reminder-sent', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Invoice not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  const inv = await Invoice.findOneAndUpdate(
    { _id: req.params.id, workspace_id: workspace.id },
    { $set: { reminder_sent_at: new Date() } },
    { new: true }
  )
  if (!inv) return res.status(404).json({ error: 'Invoice not found.' })

  await createNotification({
    workspace_id: workspace.id,
    type: 'invoice',
    title: 'Invoice sent',
    body: `Invoice ${inv.invoice_number} sent to client.`,
    entity_type: 'invoice',
    entity_id: req.params.id,
  })

  res.json({ success: true })
})

export default router
