import express from 'express'
import multer from 'multer'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug, verifyCanEdit } from '../lib/workspace.js'
import {
  deleteReceiptFile,
  getReceiptFileInfo,
  openReceiptDownloadStream,
  uploadReceiptBuffer,
} from '../lib/gridfs.js'
import { Expense } from '../models/Expense.js'
import { ExpenseCategory } from '../models/ExpenseCategory.js'
import { Invoice } from '../models/Invoice.js'
import { ActivityLog } from '../models/ActivityLog.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

const expenseSchema = z.object({
  description: z.string().min(1),
  amount: z.coerce.number().min(0),
  vendor: z.string().optional(),
  category_id: z.string().refine((v) => !v || isValidId(v), { message: 'Invalid category' }).optional(),
  currency: z.string().default('USD'),
  expense_date: z.string().refine((v) => !isNaN(Date.parse(v)), { message: 'Invalid date' }),
  status: z.enum(['recorded', 'reimbursed', 'pending']).default('recorded'),
})

function formatExpense(doc) {
  const obj = doc.toJSON()
  const cat = doc.category_id && typeof doc.category_id === 'object' && doc.category_id.name ? doc.category_id : null
  return {
    ...obj,
    expense_categories: cat ? { name: cat.name, color: cat.color } : null,
    category_id: cat ? cat._id.toString() : obj.category_id?.toString() || null,
  }
}

router.get('/expenses', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const [expenses, categories, paidInvoices] = await Promise.all([
    Expense.find({ workspace_id: workspace.id })
      .populate('category_id', 'name color')
      .sort({ expense_date: -1 }),
    ExpenseCategory.find({ workspace_id: workspace.id }).sort({ name: 1 }),
    Invoice.find({ workspace_id: workspace.id, status: 'Paid' }).select('total'),
  ])

  const totalRevenue = paidInvoices.reduce((a, i) => a + Number(i.total || 0), 0)
  res.json({
    expenses: expenses.map(formatExpense),
    categories: categories.map((c) => c.toJSON()),
    totalRevenue,
    canManage: workspace.role !== 'member',
  })
})

router.post('/expenses', upload.single('receipt'), async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const raw = {
    description: req.body?.description,
    amount: req.body?.amount,
    vendor: req.body?.vendor || undefined,
    category_id: req.body?.category_id || '',
    currency: req.body?.currency || 'USD',
    expense_date: req.body?.expense_date,
    status: req.body?.status || 'recorded',
  }

  const validated = expenseSchema.safeParse(raw)
  if (!validated.success) {
    return res.status(400).json({ error: 'Invalid inputs', errors: validated.error.flatten().fieldErrors })
  }

  const v = validated.data
  const expense = await Expense.create({
    workspace_id: workspace.id,
    description: v.description,
    amount: v.amount,
    vendor: v.vendor ?? null,
    category_id: v.category_id || null,
    currency: v.currency,
    expense_date: v.expense_date,
    status: v.status,
    created_by: req.user.id,
  })

  if (req.file && req.file.size > 0) {
    const fileId = await uploadReceiptBuffer({
      buffer: req.file.buffer,
      filename: req.file.originalname || 'receipt',
      contentType: req.file.mimetype,
      metadata: { workspace_id: workspace.id, expense_id: expense._id.toString() },
    })
    expense.receipt_file_id = fileId
    expense.receipt_url = `/api/workspaces/${req.params.slug}/expenses/${expense._id.toString()}/receipt`
    await expense.save()
  }

  await ActivityLog.create({
    workspace_id: workspace.id,
    user_id: req.user.id,
    entity_type: 'expense',
    entity_id: expense._id.toString(),
    action: 'created',
    metadata: { amount: v.amount, description: v.description },
  })

  res.status(201).json({ success: true, expense: expense.toJSON() })
})

router.get('/expenses/:id/receipt', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Not found' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Not found' })

  const expense = await Expense.findOne({ _id: req.params.id, workspace_id: workspace.id })
  if (!expense?.receipt_file_id) return res.status(404).json({ error: 'Receipt not found' })

  const info = await getReceiptFileInfo(expense.receipt_file_id)
  if (!info) return res.status(404).json({ error: 'Receipt file missing' })

  if (info.contentType) res.setHeader('Content-Type', info.contentType)
  res.setHeader('Content-Disposition', `inline; filename="${info.filename || 'receipt'}"`)
  openReceiptDownloadStream(expense.receipt_file_id).pipe(res)
})

router.delete('/expenses/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Expense not found' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  const deleted = await Expense.findOneAndDelete({ _id: req.params.id, workspace_id: workspace.id })
  if (!deleted) return res.status(404).json({ error: 'Expense not found' })

  await deleteReceiptFile(deleted.receipt_file_id)

  await ActivityLog.create({
    workspace_id: workspace.id,
    user_id: req.user.id,
    entity_type: 'expense',
    entity_id: req.params.id,
    action: 'deleted',
    metadata: {},
  })

  res.json({ success: true })
})

router.post('/expense-categories', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  try {
    await verifyCanEdit(workspace.id, req.user.id)
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message })
  }

  try {
    await ExpenseCategory.create({
      workspace_id: workspace.id,
      name: req.body?.name,
      color: req.body?.color || '#6366f1',
    })
    res.status(201).json({ success: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
