const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')
const ACCESS_TOKEN_KEY = 'nexus-ai-access-token'
const REFRESH_TOKEN_KEY = 'nexus-ai-refresh-token'
const USER_KEY = 'nexus-ai-user'
const LOGOUT_EVENT = 'nexus-auth-logout'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')
  } catch {
    return null
  }
}

export function storeSession(data) {
  if (data?.access_token) localStorage.setItem(ACCESS_TOKEN_KEY, data.access_token)
  if (data?.refresh_token) localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token)
  if (data?.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user))
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  window.dispatchEvent(new Event(LOGOUT_EVENT))
}

function errorMessage(detail, status) {
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg ?? item.message ?? JSON.stringify(item)).join(', ')
  }
  if (detail && typeof detail === 'object') {
    return detail.msg ?? detail.message ?? JSON.stringify(detail)
  }
  return detail || `Request failed with status ${status}`
}

async function refreshSession() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    if (!response.ok) {
      clearSession()
      return false
    }
    const data = await response.json()
    storeSession(data)
    return true
  } catch {
    clearSession()
    return false
  }
}

function canRefreshPath(path) {
  return path === '/api/auth/me' || path === '/api/users/me' || !path.startsWith('/api/auth/')
}

async function request(path, { method = 'GET', body, signal, _retry = false } = {}) {
  const accessToken = getAccessToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    if (response.status === 401 && !_retry && canRefreshPath(path) && (await refreshSession())) {
      return request(path, { method, body, signal, _retry: true })
    }
    throw new Error(errorMessage(data?.detail, response.status))
  }

  return data
}

async function requestForm(path, { method = 'POST', body, signal, _retry = false } = {}) {
  const accessToken = getAccessToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body,
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    if (response.status === 401 && !_retry && canRefreshPath(path) && (await refreshSession())) {
      return requestForm(path, { method, body, signal, _retry: true })
    }
    throw new Error(errorMessage(data?.detail, response.status))
  }

  return data
}

export async function documentChatStream(payload, { signal, onDelta } = {}) {
  const send = async () => fetch(`${API_BASE_URL}/api/documents/chat/stream`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
    },
    body: JSON.stringify(payload),
  })

  let response = await send()
  if (response.status === 401 && (await refreshSession())) {
    response = await send()
  }
  if (!response.ok) {
    let data = null
    try {
      data = await response.json()
    } catch {
      data = null
    }
    throw new Error(errorMessage(data?.detail, response.status))
  }
  if (!response.body) throw new Error('Streaming is not supported by this browser')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let doneData = null
  let streamError = null

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''

    for (const part of parts) {
      for (const line of part.split('\n')) {
        if (!line.startsWith('data:')) continue
        const raw = line.slice(5).trim()
        if (!raw || raw === '[DONE]') continue
        try {
          const event = JSON.parse(raw)
          if (event.delta && onDelta) onDelta(event.delta)
          if (event.done) doneData = event
          if (event.error) streamError = new Error(event.error)
        } catch {
          // Ignore malformed SSE payloads.
        }
      }
    }
  }

  if (streamError) throw streamError
  return doneData
}

export async function searchStream(payload, { signal, onDelta, onStatus } = {}) {
  const send = async () => fetch(`${API_BASE_URL}/api/search/stream`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
    },
    body: JSON.stringify(payload),
  })

  let response = await send()
  if (response.status === 401 && (await refreshSession())) {
    response = await send()
  }
  if (!response.ok) {
    let data = null
    try {
      data = await response.json()
    } catch {
      data = null
    }
    throw new Error(errorMessage(data?.detail, response.status))
  }
  if (!response.body) throw new Error('Streaming is not supported by this browser')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let doneData = null
  let streamError = null

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''

    for (const part of parts) {
      for (const line of part.split('\n')) {
        if (!line.startsWith('data:')) continue
        const raw = line.slice(5).trim()
        if (!raw || raw === '[DONE]') continue
        try {
          const event = JSON.parse(raw)
          if (event.status && onStatus) onStatus(event.status)
          if (event.delta && onDelta) onDelta(event.delta)
          if (event.done) doneData = event
          if (event.error) streamError = new Error(event.error)
        } catch {
          // Ignore malformed SSE payloads.
        }
      }
    }
  }

  if (streamError) throw streamError
  return doneData
}

export async function researchExport(taskId, format = 'md') {
  const send = async () => fetch(`${API_BASE_URL}/api/research/tasks/${taskId}/export?format=${format}`, {
    headers: getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {},
  })
  let response = await send()
  if (response.status === 401 && (await refreshSession())) {
    response = await send()
  }
  if (!response.ok) {
    let data = null
    try { data = await response.json() } catch { data = null }
    throw new Error(errorMessage(data?.detail, response.status))
  }
  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/)
  const filename = match?.[1] || `research_report.${format}`
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export const api = {
  health: () => request('/api/health'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  updateMe: (payload) => request('/api/auth/me', { method: 'PATCH', body: payload }),
  createConversation: () => request('/api/chat/new', { method: 'POST' }),
  listConversations: () => request('/api/chat/conversations'),
  sendMessage: (payload, signal) => request('/api/chat', { method: 'POST', body: payload, signal }),
  getHistory: (conversationId) => request(`/api/chat/history/${conversationId}`),
  renameConversation: (conversationId, title) => request(`/api/chat/conversations/${conversationId}`, { method: 'PATCH', body: { title } }),
  deleteConversation: (conversationId) => request(`/api/chat/conversations/${conversationId}`, { method: 'DELETE' }),
  uploadDocument: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return requestForm('/api/documents/upload', { body: formData })
  },
  listDocuments: () => request('/api/documents'),
  getDocument: (documentId) => request(`/api/documents/${documentId}`),
  deleteDocument: (documentId) => request(`/api/documents/${documentId}`, { method: 'DELETE' }),
  reprocessDocument: (documentId) => request(`/api/documents/${documentId}/reprocess`, { method: 'POST' }),
  documentChat: (payload) => request('/api/documents/chat', { method: 'POST', body: payload }),
  documentChatStream,
  searchStream,
  startResearch: (payload) => request('/api/research/start', { method: 'POST', body: payload }),
  listResearchTasks: (page = 1, pageSize = 20) => request(`/api/research/tasks?page=${page}&page_size=${pageSize}`),
  getResearchTask: (taskId) => request(`/api/research/tasks/${taskId}`),
  getResearchProgress: (taskId) => request(`/api/research/tasks/${taskId}/progress`),
  cancelResearchTask: (taskId) => request(`/api/research/tasks/${taskId}/cancel`, { method: 'POST' }),
  continueResearchTask: (taskId, message) => request(`/api/research/tasks/${taskId}/continue`, { method: 'POST', body: message ? { message } : {} }),
  retryResearchTask: (taskId) => request(`/api/research/tasks/${taskId}/retry`, { method: 'POST' }),
  deleteResearchTask: (taskId) => request(`/api/research/tasks/${taskId}`, { method: 'DELETE' }),
  researchExport,
  dashboardOverview: () => request('/api/dashboard/overview'),
  dashboardActivity: (limit = 20) => request(`/api/dashboard/activity?limit=${limit}`),
  dashboardAnalytics: () => request('/api/dashboard/analytics'),
  getSettings: () => request('/api/users/me/settings'),
  updateSettings: (data) => request('/api/users/me/settings', { method: 'PATCH', body: { data } }),
  listNotifications: () => request('/api/users/me/notifications'),
  markNotification: (notificationId, isRead = true) => request(`/api/users/me/notifications/${notificationId}`, { method: 'PATCH', body: { is_read: isRead } }),
  deleteNotification: (notificationId) => request(`/api/users/me/notifications/${notificationId}`, { method: 'DELETE' }),
  uploadAvatar: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return requestForm('/api/users/me/avatar', { body: formData })
  },
  changePassword: (payload) => request('/api/users/me/password', { method: 'PATCH', body: payload }),
  deleteMe: (payload) => request('/api/users/me', { method: 'DELETE', body: payload }),
}
