import crypto from 'node:crypto'
import express from 'express'
import { isValidId } from '../lib/db.js'
import {
  PORTAL_COOKIE_NAME,
  createPortalSessionCookieValue,
  parsePortalSessionCookie,
} from '../lib/portalSession.js'
import { ClientPortalAccess } from '../models/ClientPortalAccess.js'
import { Invoice } from '../models/Invoice.js'
import { Workspace } from '../models/Workspace.js'
import { Client } from '../models/Client.js'
import { Dispute } from '../models/Dispute.js'
import { Message } from '../models/Message.js'

const router = express.Router()

function getPortalSession(req) {
  return parsePortalSessionCookie(req.cookies?.[PORTAL_COOKIE_NAME])
}

function requirePortalSession(req, res, next) {
  const session = getPortalSession(req)
  if (!session) return res.status(401).json({ error: 'Unauthorized' })
  req.portalSession = session
  next()
}

router.post('/verify', async (req, res) => {
  const { token, client_id: clientId } = req.body || {}
  if (!token || !clientId || !isValidId(clientId)) {
    return res.status(400).json({ error: 'Missing or invalid required parameters.' })
  }

  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex')
  const access = await ClientPortalAccess.findOne({ client_id: clientId, token_hash: tokenHash })
  if (!access) {
    return res.status(401).json({ error: 'Invalid or expired portal token.' })
  }

  if (access.expires_at && new Date(access.expires_at) < new Date()) {
    return res.status(401).json({ error: 'Portal token has expired. Please request a new link.' })
  }

  access.last_used_at = new Date()
  await access.save()

  const signed = createPortalSessionCookieValue(clientId, access.workspace_id.toString())
  res.cookie(PORTAL_COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 * 1000,
  })

  res.json({ success: true })
})

router.post('/signout', (_req, res) => {
  res.clearCookie(PORTAL_COOKIE_NAME, { path: '/' })
  res.json({ success: true })
})

router.get('/invoices/:invoiceId', async (req, res) => {
  if (!isValidId(req.params.invoiceId)) return res.status(404).json({ error: 'Invoice not found' })

  const invoiceDoc = await Invoice.findById(req.params.invoiceId)
    .populate('client_id')
    .populate('workspace_id', 'name logo_url currency')

  if (!invoiceDoc) return res.status(404).json({ error: 'Invoice not found' })

  const obj = invoiceDoc.toJSON()
  const invoice = {
    ...obj,
    clients: invoiceDoc.client_id ? invoiceDoc.client_id.toJSON() : null,
    client_id: invoiceDoc.client_id?._id?.toString(),
    workspaces: invoiceDoc.workspace_id ? invoiceDoc.workspace_id.toJSON() : null,
    workspace_id: invoiceDoc.workspace_id?._id?.toString(),
  }

  const session = getPortalSession(req)
  const isOwnerClient = Boolean(session && session.clientId === invoice.client_id)
  let hasDispute = false

  if (isOwnerClient) {
    const dispute = await Dispute.findOne({ invoice_id: invoiceDoc._id, status: 'open' }).select('_id')
    if (dispute) hasDispute = true
  }

  res.json({ invoice, canDispute: isOwnerClient, hasDispute })
})

router.get('/overview', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession

  const [workspace, client, invoices, disputes] = await Promise.all([
    Workspace.findById(workspaceId).select('name logo_url'),
    Client.findById(clientId).select('name'),
    Invoice.find({ client_id: clientId, workspace_id: workspaceId })
      .sort({ created_at: -1 })
      .limit(5),
    Dispute.find({ client_id: clientId, workspace_id: workspaceId, status: 'open' })
      .populate('invoice_id', 'invoice_number'),
  ])

  res.json({
    workspace: workspace ? workspace.toJSON() : null,
    client: client ? client.toJSON() : null,
    invoices: invoices.map((i) => i.toJSON()),
    disputes: disputes.map((d) => ({
      ...d.toJSON(),
      invoices: d.invoice_id ? { invoice_number: d.invoice_id.invoice_number } : null,
    })),
  })
})

router.get('/invoices', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession
  const invoices = await Invoice.find({ client_id: clientId, workspace_id: workspaceId }).sort({
    created_at: -1,
  })
  res.json({ invoices: invoices.map((i) => i.toJSON()) })
})

router.get('/messages', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession

  const [workspace, disputes, messages] = await Promise.all([
    Workspace.findById(workspaceId).select('name'),
    Dispute.find({ client_id: clientId, workspace_id: workspaceId })
      .populate('invoice_id', 'invoice_number')
      .sort({ created_at: -1 }),
    Message.find({ client_id: clientId, workspace_id: workspaceId })
      .populate('invoice_id', 'invoice_number')
      .populate('sender_user_id', 'full_name')
      .sort({ created_at: 1 }),
  ])

  res.json({
    workspace: workspace ? workspace.toJSON() : null,
    disputes: disputes.map((d) => ({
      ...d.toJSON(),
      invoices: d.invoice_id ? { invoice_number: d.invoice_id.invoice_number } : null,
      invoice_id: d.invoice_id?._id?.toString() || null,
    })),
    messages: messages.map((m) => ({
      ...m.toJSON(),
      invoices: m.invoice_id ? { invoice_number: m.invoice_id.invoice_number } : null,
      invoice_id: m.invoice_id?._id?.toString() || null,
      profiles: m.sender_user_id ? { full_name: m.sender_user_id.full_name } : null,
    })),
  })
})

router.post('/messages', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession
  const body = String(req.body?.body || '').trim()
  if (!body) return res.status(400).json({ error: 'Message body is required.' })

  await Message.create({
    workspace_id: workspaceId,
    client_id: clientId,
    invoice_id: req.body?.invoice_id || null,
    dispute_id: req.body?.dispute_id || null,
    sender_type: 'client',
    body,
  })

  res.status(201).json({ success: true })
})

router.post('/disputes', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession
  const invoiceId = req.body?.invoice_id
  const reason = String(req.body?.reason || '').trim()
  const details = String(req.body?.details || '').trim()

  if (!invoiceId || !isValidId(invoiceId) || !reason) {
    return res.status(400).json({ error: 'Invoice ID and reason are required.' })
  }

  const inv = await Invoice.findOne({ _id: invoiceId, client_id: clientId, workspace_id: workspaceId })
  if (!inv) return res.status(403).json({ error: 'Invoice does not belong to your portal account.' })

  await Dispute.create({
    workspace_id: workspaceId,
    client_id: clientId,
    invoice_id: invoiceId,
    reason,
    details,
  })

  res.status(201).json({ success: true })
})

router.get('/profile', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession
  const client = await Client.findOne({ _id: clientId, workspace_id: workspaceId })
  if (!client) return res.status(404).json({ error: 'Client not found' })
  res.json({ client: client.toJSON() })
})

router.put('/profile', requirePortalSession, async (req, res) => {
  const { clientId, workspaceId } = req.portalSession
  await Client.updateOne(
    { _id: clientId, workspace_id: workspaceId },
    {
      $set: {
        billing_name: req.body?.billing_name || '',
        billing_email: req.body?.billing_email || '',
        billing_address: req.body?.billing_address || '',
      },
    }
  )
  res.json({ success: true })
})

export default router
