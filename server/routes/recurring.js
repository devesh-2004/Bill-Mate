import express from 'express'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug, verifyCanEdit } from '../lib/workspace.js'
import { RecurringInvoice } from '../models/RecurringInvoice.js'
import { ActivityLog } from '../models/ActivityLog.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

const recurringSchema = z.object({
  client_id: z.string().refine(isValidId, { message: 'Invalid client ID' }),
  title: z.string().optional(),
  frequency: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
  interval_count: z.coerce.number().int().min(1).default(1),
  currency: z.string().default('USD'),
  tax_rate: z.coerce.number().min(0).max(100).default(0),
  discount: z.coerce.number().min(0).default(0),
  due_days: z.coerce.number().int().min(0).default(14),
  auto_send: z.coerce.boolean().default(false),
  start_date: z.string().refine((v) => !isNaN(Date.parse(v)), { message: 'Invalid start date' }),
  end_date: z.string().optional(),
  max_occurrences: z.coerce.number().int().min(1).optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
})

router.get('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const schedules = await RecurringInvoice.find({ workspace_id: workspace.id })
    .populate('client_id', 'name')
    .sort({ created_at: -1 })

  res.json({
    schedules: schedules.map((s) => {
      const obj = s.toJSON()
      const c = s.client_id && typeof s.client_id === 'object' && s.client_id.name ? s.client_id : null
      return {
        ...obj,
        clients: c ? { name: c.name } : null,
        client_id: c ? c._id.toString() : obj.client_id?.toString(),
      }
    }),
    canManage: workspace.role !== 'member',
  })
})

router.post('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const raw = {
    client_id: req.body?.client_id,
    title: req.body?.title || undefined,
    frequency: req.body?.frequency,
    interval_count: req.body?.interval_count ?? 1,
    currency: req.body?.currency || 'USD',
    tax_rate: req.body?.tax_rate ?? 0,
    discount: req.body?.discount ?? 0,
    due_days: req.body?.due_days ?? 14,
    auto_send: Boolean(req.body?.auto_send),
    start_date: req.body?.start_date,
    end_date: req.body?.end_date || undefined,
    max_occurrences: req.body?.max_occurrences || undefined,
    notes: req.body?.notes || undefined,
    terms: req.body?.terms || undefined,
  }

  const validated = recurringSchema.safeParse(raw)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const lineItems = Array.isArray(req.body?.line_items) ? req.body.line_items : []
  if (!lineItems.length) return res.status(400).json({ error: 'Add at least one line item.' })

  const v = validated.data
  const schedule = await RecurringInvoice.create({
    workspace_id: workspace.id,
    client_id: v.client_id,
    title: v.title ?? null,
    frequency: v.frequency,
    interval_count: v.interval_count,
    currency: v.currency,
    tax_rate: v.tax_rate,
    discount: v.discount,
    due_days: v.due_days,
    auto_send: v.auto_send,
    start_date: v.start_date,
    end_date: v.end_date ?? null,
    max_occurrences: v.max_occurrences ?? null,
    notes: v.notes ?? null,
    terms: v.terms ?? null,
    next_run_at: new Date(v.start_date),
    line_items: lineItems.map((it) => ({
      description: String(it.description || ''),
      quantity: Number(it.quantity || 1),
      price: Number(it.price || 0),
    })),
    created_by: req.user.id,
  })

  await ActivityLog.create({
    workspace_id: workspace.id,
    user_id: req.user.id,
    entity_type: 'recurring_invoice',
    entity_id: schedule._id.toString(),
    action: 'created',
    metadata: { frequency: v.frequency, title: v.title },
  })

  res.status(201).json({ schedule: schedule.toJSON() })
})

router.patch('/:id/status', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Schedule not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const status = req.body?.status
  if (!['active', 'paused', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' })
  }

  const updated = await RecurringInvoice.findOneAndUpdate(
    { _id: req.params.id, workspace_id: workspace.id },
    { $set: { status } },
    { new: true }
  )
  if (!updated) return res.status(404).json({ error: 'Schedule not found.' })

  await ActivityLog.create({
    workspace_id: workspace.id,
    user_id: req.user.id,
    entity_type: 'recurring_invoice',
    entity_id: req.params.id,
    action: 'status_changed',
    metadata: { status },
  })

  res.json({ success: true })
})

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Schedule not found.' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const deleted = await RecurringInvoice.findOneAndDelete({ _id: req.params.id, workspace_id: workspace.id })
  if (!deleted) return res.status(404).json({ error: 'Schedule not found.' })

  res.json({ success: true })
})

export default router
