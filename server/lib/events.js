import { EventEmitter } from 'node:events'

const bus = new EventEmitter()
bus.setMaxListeners(0)

export function emitWorkspaceEvent(workspaceId, eventType, payload = {}) {
  if (!workspaceId) return
  bus.emit(`workspace:${String(workspaceId)}`, { type: eventType, payload })
}

export function subscribeWorkspaceEvents(workspaceId, listener) {
  const channel = `workspace:${String(workspaceId)}`
  bus.on(channel, listener)
  return () => bus.off(channel, listener)
}
