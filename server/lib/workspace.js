import { isValidId } from './db.js'
import { Workspace } from '../models/Workspace.js'
import { WorkspaceMember } from '../models/WorkspaceMember.js'

export async function findWorkspace(slugOrId) {
  if (!slugOrId) return null
  if (isValidId(slugOrId)) {
    return Workspace.findById(slugOrId)
  }
  return Workspace.findOne({ slug: String(slugOrId).toLowerCase() })
}

export async function getUserWorkspaces(userId) {
  if (!userId) return []

  const memberships = await WorkspaceMember.find({ user_id: userId }).populate('workspace_id')
  const valid = memberships.filter((m) => m.workspace_id)

  if (valid.length === 0) {
    const ws = await Workspace.create({ name: 'My Workspace', owner_id: userId })
    await WorkspaceMember.create({ workspace_id: ws._id, user_id: userId, role: 'owner' })
    const wsObj = ws.toJSON()
    return [{ ...wsObj, slug: wsObj.slug || wsObj.id, role: 'owner' }]
  }

  return valid.map((m) => {
    const wsObj = m.workspace_id.toJSON()
    return {
      ...wsObj,
      slug: wsObj.slug || wsObj.id,
      role: m.role,
    }
  })
}

export async function getWorkspaceBySlug(userId, slugOrId) {
  if (!userId || !slugOrId) return null
  const workspace = await findWorkspace(slugOrId)
  if (!workspace) return null

  const membership = await WorkspaceMember.findOne({
    workspace_id: workspace._id,
    user_id: userId,
  })
  if (!membership) return null

  const wsObj = workspace.toJSON()
  return {
    id: wsObj.id,
    name: wsObj.name,
    slug: wsObj.slug || wsObj.id,
    logo_url: wsObj.logo_url,
    currency: wsObj.currency || 'USD',
    role: membership.role,
  }
}

export async function verifyCanEdit(workspaceId, userId) {
  const membership = await WorkspaceMember.findOne({
    workspace_id: workspaceId,
    user_id: userId,
  })

  if (!membership || membership.role === 'member') {
    const err = new Error('Unauthorized: Members cannot perform this action.')
    err.status = 403
    throw err
  }
  return membership.role
}
