import axios from 'axios'

const TOKEN_KEY = 'billmate_token'

function getApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
  if (configured) return configured

  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location
    if (port === '5173' || port === '4173') {
      const apiPort = (import.meta.env.VITE_API_PORT || '4000').trim()
      return `${protocol}//${hostname}:${apiPort}`
    }
  }

  return ''
}

export const API_BASE_URL = getApiBaseUrl()

export function resolveApiUrl(path) {
  if (!path) return API_BASE_URL
  if (/^https?:\/\//i.test(path)) return path
  if (!API_BASE_URL) return path
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null
  if (token && !config.headers.get('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

export const portalClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  withCredentials: true,
})

function normalizeAxiosError(error) {
  const status = error?.response?.status
  const data = error?.response?.data ?? null
  const message =
    (data && typeof data === 'object' && data.error) ||
    (status ? `Request failed (${status})` : error?.message || 'Request failed')
  const err = new Error(message)
  err.status = status
  err.data = data
  return err
}

async function requestWithClient(client, path, options = {}) {
  const headers = { ...(options.headers || {}) }
  const data = options.data !== undefined ? options.data : options.body
  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData

  if (!isFormData && data !== undefined && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json'
  }

  try {
    const res = await client.request({
      url: path,
      method: options.method || 'GET',
      data,
      params: options.params,
      headers,
      signal: options.signal,
    })
    return res.data
  } catch (error) {
    throw normalizeAxiosError(error)
  }
}

export function apiFetch(path, options = {}) {
  return requestWithClient(apiClient, path, options)
}

export function portalFetch(path, options = {}) {
  return requestWithClient(portalClient, path, options)
}
