import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

export const AUTH_COOKIE_NAME = 'billmate_token'

function getJwtSecret() {
  return process.env.JWT_SECRET || process.env.PORTAL_SESSION_SECRET || 'billmate-mern-dev-jwt-secret'
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn: '7d' })
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret())
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' })
}

export async function resolveUserFromRequest(req) {
  const authHeader = req.headers.authorization || ''
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  const token = bearerToken || req.cookies?.[AUTH_COOKIE_NAME]
  if (!token) return null

  try {
    const decoded = verifyAuthToken(token)
    const user = await User.findById(decoded.sub)
    return user ? user.toJSON() : null
  } catch {
    return null
  }
}

export async function requireAuth(req, res, next) {
  const user = await resolveUserFromRequest(req)
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  req.user = user
  next()
}
