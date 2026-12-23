import crypto from 'node:crypto'

export const PORTAL_COOKIE_NAME = 'billmate_portal_session'

function getSecret() {
  return process.env.PORTAL_SESSION_SECRET || process.env.JWT_SECRET || 'billmate-dev-portal-secret'
}

function sign(payload) {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex')
}

export function createPortalSessionCookieValue(clientId, workspaceId) {
  const payload = `${clientId}:${workspaceId}`
  const sig = sign(payload)
  return `${payload}.${sig}`
}

export function parsePortalSessionCookie(cookieValue) {
  if (!cookieValue || typeof cookieValue !== 'string') return null
  const dotIdx = cookieValue.lastIndexOf('.')
  if (dotIdx <= 0) return null

  const payload = cookieValue.slice(0, dotIdx)
  const sig = cookieValue.slice(dotIdx + 1)
  const expected = sign(payload)

  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null

  const [clientId, workspaceId] = payload.split(':')
  if (!clientId || !workspaceId) return null
  return { clientId, workspaceId }
}
