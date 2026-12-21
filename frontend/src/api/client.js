const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const TOKEN_KEY = 'token'

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export const setToken = (token, source) => {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    notifyTokenChanged(token, source)
    return true
  } catch {
    return false
  }
}



export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY)
    notifyTokenChanged(null)
  } catch {
    // Storage may be unavailable; the in-memory session is already cleared.
  }
}

export const TOKEN_CHANGED_EVENT = 'app:token-changed'

const notifyTokenChanged = (token, source) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOKEN_CHANGED_EVENT, { detail: { token, source } }))
  }
}

let onUnAuthorized = null
export const setUnAuthorizeHandler = (handler) => {
  onUnAuthorized = handler
}

export const request = async (path, { method = 'GET', body, auth = false, sessionToken } = {}) => {
  try {
    const headers = { 'Content-Type': 'application/json' }
    let requestToken = null
    if (auth) {
      requestToken = sessionToken !== undefined ? sessionToken : getToken()
      if (requestToken) headers.Authorization = `Bearer ${requestToken}`
    }

    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      // Sirf authenticated request ka 401, aur sirf tab jab token abhi bhi wahi ho.
      // Galat password wale login (auth: false) ya purani request ka late 401 kisi session ko nahi mitata
      if (response.status === 401 && auth && requestToken && requestToken === getToken()) {
        onUnAuthorized?.()
      }
      throw new ApiError(data?.message || 'Something went wrong', response.status, data?.errors)
    }

    return data
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    throw new ApiError('Unable to contact the server. Check your connection and try again.', 0)
  }
}