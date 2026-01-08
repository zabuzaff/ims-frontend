const apiBase = import.meta.env.VITE_API_URL ?? ''
const appBase = import.meta.env.VITE_API_BASE ?? ''

function buildUrl (base: string, path: string) {
  if (!base) {
    return path
  }
  return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}

const tokenStorageKey = 'ims_auth_token'

export function getStoredToken () {
  return localStorage.getItem(tokenStorageKey) || ''
}

export function setStoredToken (token: string) {
  if (token) {
    localStorage.setItem(tokenStorageKey, token)
  } else {
    localStorage.removeItem(tokenStorageKey)
  }
}

const getCookie = (name: string) => {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length < 2) return ''
  return parts.pop()?.split(';').shift() ?? ''
}

const getXsrfToken = () => {
  const token = getCookie('XSRF-TOKEN')
  return token ? decodeURIComponent(token) : ''
}

export async function ensureCsrfCookie () {
  const base = appBase || apiBase
  if (!base) return
  await fetch(buildUrl(base, '/sanctum/csrf-cookie'), { credentials: 'include' })
}

export async function apiRequest<T> (path: string, options: RequestInit = {}) {
  const token = getStoredToken()
  const method = String(options.method || 'GET').toUpperCase()
  const xsrfToken = method === 'GET' || method === 'HEAD' ? '' : getXsrfToken()

  const response = await fetch(buildUrl(apiBase, path), {
    credentials: 'include',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
      ...options.headers,
    },
    ...options,
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = (isJson ? await response.json() : null) as T | { message?: string; errors?: Record<string, string[]> } | null

  if (!response.ok) {
    const error = (data && typeof data === 'object') ? data : {}
    throw Object.assign(new Error((error as { message?: string }).message || 'Request failed'), {
      status: response.status,
      error,
    })
  }

  return data as T
}
