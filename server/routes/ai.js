import express from 'express'
import { requireAuth } from '../lib/auth.js'
import { getWorkspaceBySlug } from '../lib/workspace.js'
import {
  generateFinancialInsightsText,
  generateForecastText,
  generateInvoiceSummaryText,
  generatePaymentReminderText,
} from '../lib/ai.js'
import { createNotification } from '../lib/notifications.js'
import { AIReport } from '../models/AIReport.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { Invoice } from '../models/Invoice.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

router.post('/ai/insights', async (req, res) => {
  const { revenueData, stats } = req.body || {}
  const result = await generateFinancialInsightsText(revenueData || [], stats || {})
  res.json({ text: result.text || result.error || 'No insights generated.' })
})

router.post('/ai/summary', async (req, res) => {
  const result = await generateInvoiceSummaryText(req.body || {})
  if (result.error) return res.status(400).json(result)
  res.json(result)
})

router.post('/ai/reminder', async (req, res) => {
  const { invoice, clientName } = req.body || {}
  const result = await generatePaymentReminderText(invoice, clientName)

  if (result.text && invoice?.id) {
    const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
    if (workspace) {
      await ActivityLog.create({
        workspace_id: workspace.id,
        user_id: req.user.id,
        entity_type: 'invoice',
        entity_id: invoice.id,
        action: 'ai_reminder_generated',
        metadata: { text: result.text },
      })
    }
  }

  res.json(result)
})

router.get('/forecast', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found.' })

  const latest = await AIReport.findOne({
    workspace_id: workspace.id,
    report_type: 'forecast',
  }).sort({ generated_at: -1 })

  res.json({ forecast: latest?.content || null })
})

router.post('/forecast', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'No workspace found.' })

  await createNotification({
    workspace_id: workspace.id,
    user_id: req.user.id,
    type: 'system',
    title: 'AI report started',
    body: 'Generating your financial forecast…',
  })

  const invoices = await Invoice.find({ workspace_id: workspace.id }).select('status total due_date paid_at')

  const now = new Date()
  let overdueAmount = 0
  let overdueCount = 0
  let pendingAmount = 0
  let pendingCount = 0
  const monthly = {}

  for (const inv of invoices) {
    const total = Number(inv.total || 0)
    if (inv.status === 'Paid' && inv.paid_at) {
      const key = new Date(inv.paid_at).toISOString().slice(0, 7)
      monthly[key] = (monthly[key] || 0) + total
    } else if (
      inv.status === 'Overdue' ||
      (inv.status === 'Pending' && inv.due_date && new Date(inv.due_date) < now)
    ) {
      overdueAmount += total
      overdueCount++
    } else if (inv.status === 'Pending') {
      pendingAmount += total
      pendingCount++
    }
  }

  const monthlyRevenue = Object.entries(monthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, revenue]) => ({ month, revenue }))

  const ai = await generateForecastText({
    overdueAmount,
    overdueCount,
    pendingAmount,
    pendingCount,
    monthlyRevenue,
    currency: workspace.currency || 'USD',
  })

  if (ai.error) {
    await createNotification({
      workspace_id: workspace.id,
      user_id: req.user.id,
      type: 'system',
      title: 'AI report failed',
      body: 'Forecast generation failed. Please try again.',
    })
    return res.status(400).json({ error: ai.error })
  }

  const content = {
    cashFlowPrediction: ai.cashFlowPrediction || '',
    riskScore: ai.riskScore ?? 50,
    riskLevel: ai.riskLevel || 'medium',
    recommendations: ai.recommendations || [],
    generatedFor: now.toISOString(),
  }

  await AIReport.create({
    workspace_id: workspace.id,
    report_type: 'forecast',
    content,
  })

  await ActivityLog.create({
    workspace_id: workspace.id,
    user_id: req.user.id,
    entity_type: 'workspace',
    entity_id: workspace.id,
    action: 'forecast_generated',
    metadata: { riskScore: content.riskScore },
  })

  await createNotification({
    workspace_id: workspace.id,
    user_id: req.user.id,
    type: 'system',
    title: 'AI report ready',
    body: 'Your financial forecast has been generated.',
    link: `/dashboard/${req.params.slug}/forecast`,
  })

  res.json({ content })
})

export default router
