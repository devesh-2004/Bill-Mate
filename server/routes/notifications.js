import express from 'express'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug } from '../lib/workspace.js'
import { Notification } from '../models/Notification.js'

const router = express.Router()

router.patch('/notifications/:id/read', requireAuth, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Notification not found' })

  const notif = await Notification.findById(req.params.id)
  if (!notif) return res.status(404).json({ error: 'Notification not found' })

  const workspace = await getWorkspaceBySlug(req.user.id, notif.workspace_id.toString())
  if (!workspace) return res.status(403).json({ error: 'Forbidden' })
  if (notif.user_id && String(notif.user_id) !== String(req.user.id)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  notif.read = true
  notif.read_at = new Date()
  await notif.save()

  res.json({ success: true })
})

router.post('/workspaces/:workspaceId/notifications/read-all', requireAuth, async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.workspaceId)
  if (!workspace) return res.status(403).json({ error: 'Forbidden' })

  await Notification.updateMany(
    {
      workspace_id: workspace.id,
      read: false,
      $or: [{ user_id: null }, { user_id: req.user.id }],
    },
    { $set: { read: true, read_at: new Date() } }
  )

  res.json({ success: true })
})

export default router
