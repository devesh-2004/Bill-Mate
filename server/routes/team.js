import express from 'express'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.js'
import { isValidId } from '../lib/db.js'
import { getWorkspaceBySlug } from '../lib/workspace.js'
import { sendEmail } from '../lib/email.js'
import { createNotification } from '../lib/notifications.js'
import { WorkspaceMember } from '../models/WorkspaceMember.js'
import { User } from '../models/User.js'

const router = express.Router({ mergeParams: true })
router.use(requireAuth)

const APP_URL =
  process.env.VITE_SITE_URL ||
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:5173')

const inviteSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'accountant', 'member']),
})

router.get('/', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found' })

  const members = await WorkspaceMember.find({ workspace_id: workspace.id })
    .populate('user_id', 'full_name email')
    .sort({ joined_at: 1 })

  res.json({
    members: members.map((m) => ({
      id: m._id.toString(),
      role: m.role,
      joined_at: m.joined_at,
      profiles: m.user_id
        ? {
            id: m.user_id._id.toString(),
            full_name: m.user_id.full_name,
            email: m.user_id.email,
          }
        : null,
    })),
    currentUserRole: workspace.role,
    canManage: workspace.role === 'owner' || workspace.role === 'admin',
  })
})

router.post('/invite', async (req, res) => {
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found' })

  if (workspace.role !== 'owner' && workspace.role !== 'admin') {
    return res.status(403).json({ error: 'Only workspace owners and admins can invite members' })
  }

  const rawData = {
    email: String(req.body?.email || '').trim().toLowerCase(),
    role: String(req.body?.role || 'member'),
  }
  const validated = inviteSchema.safeParse(rawData)
  if (!validated.success) {
    return res.status(400).json({
      error: validated.error.flatten().fieldErrors.email?.[0] || 'Invalid input',
    })
  }

  const invitedUser = await User.findOne({ email: rawData.email })

  if (!invitedUser) {
    await sendEmail({
      to: rawData.email,
      fromName: workspace.name,
      subject: `${workspace.name} invited you to BillMate`,
      text:
        `Hi,\n\n${workspace.name} has invited you to join their workspace on BillMate as a ${rawData.role}.\n\n` +
        `Create your account here to get started: ${APP_URL}/register\n\n` +
        `Once you've signed up, ask them to invite you again and you'll be added automatically.\n\n— ${workspace.name}`,
    })
    await createNotification({
      workspace_id: workspace.id,
      type: 'system',
      title: 'Team member invited',
      body: `Invitation sent to ${rawData.email}.`,
      link: `/dashboard/${req.params.slug}/settings/team`,
    })
    return res.status(404).json({
      error: `No BillMate account exists for "${rawData.email}" yet — we've emailed them an invite to sign up. Re-invite them after they register.`,
    })
  }

  const existing = await WorkspaceMember.findOne({
    workspace_id: workspace.id,
    user_id: invitedUser._id,
  })
  if (existing) {
    return res.status(409).json({ error: 'This user is already a member of this workspace' })
  }

  await WorkspaceMember.create({
    workspace_id: workspace.id,
    user_id: invitedUser._id,
    role: rawData.role,
  })

  await createNotification({
    workspace_id: workspace.id,
    type: 'system',
    title: 'Team member joined',
    body: `${rawData.email} joined the workspace as ${rawData.role}.`,
    link: `/dashboard/${req.params.slug}/settings/team`,
  })

  await sendEmail({
    to: rawData.email,
    fromName: workspace.name,
    subject: `You've been added to ${workspace.name} on BillMate`,
    text:
      `Hi,\n\nYou've been added to the "${workspace.name}" workspace on BillMate as a ${rawData.role}.\n\n` +
      `Open it here: ${APP_URL}/dashboard/${workspace.slug}\n\n— ${workspace.name}`,
  })

  res.json({ success: true })
})

router.patch('/:memberId/role', async (req, res) => {
  if (!isValidId(req.params.memberId)) return res.status(404).json({ error: 'Member not found' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found' })
  if (workspace.role !== 'owner') {
    return res.status(403).json({ error: 'Only the workspace owner can change roles' })
  }

  const newRole = String(req.body?.role || '')
  if (!['admin', 'accountant', 'member'].includes(newRole)) {
    return res.status(400).json({ error: 'Invalid role' })
  }

  const memberRecord = await WorkspaceMember.findOne({
    _id: req.params.memberId,
    workspace_id: workspace.id,
  })
  if (!memberRecord) return res.status(404).json({ error: 'Member not found' })
  if (String(memberRecord.user_id) === String(req.user.id)) {
    return res.status(400).json({ error: 'You cannot change your own role' })
  }
  if (memberRecord.role === 'owner') return res.status(400).json({ error: 'Cannot change the owner role' })

  memberRecord.role = newRole
  await memberRecord.save()

  res.json({ success: true })
})

router.delete('/:memberId', async (req, res) => {
  if (!isValidId(req.params.memberId)) return res.status(404).json({ error: 'Member not found' })
  const workspace = await getWorkspaceBySlug(req.user.id, req.params.slug)
  if (!workspace) return res.status(404).json({ error: 'Workspace not found' })
  if (workspace.role !== 'owner' && workspace.role !== 'admin') {
    return res.status(403).json({ error: 'Only owners and admins can remove members' })
  }

  const memberRecord = await WorkspaceMember.findOne({
    _id: req.params.memberId,
    workspace_id: workspace.id,
  })
  if (!memberRecord) return res.status(404).json({ error: 'Member not found' })
  if (memberRecord.role === 'owner') return res.status(400).json({ error: 'Cannot remove the workspace owner' })
  if (String(memberRecord.user_id) === String(req.user.id)) {
    return res.status(400).json({ error: 'You cannot remove yourself' })
  }

  await WorkspaceMember.deleteOne({ _id: req.params.memberId, workspace_id: workspace.id })
  res.json({ success: true })
})

export default router
