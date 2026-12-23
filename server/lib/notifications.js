import { Notification } from '../models/Notification.js'
import { emitWorkspaceEvent } from './events.js'

export async function createNotification(input) {
  try {
    const doc = await Notification.create({
      workspace_id: input.workspace_id,
      user_id: input.user_id ?? null,
      type: input.type ?? 'info',
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
      entity_type: input.entity_type ?? null,
      entity_id: input.entity_id ?? null,
    })
    const serialized = doc.toJSON()
    emitWorkspaceEvent(input.workspace_id, 'notification', serialized)
    return serialized
  } catch (err) {
    console.error('createNotification failed:', err.message)
    return null
  }
}
