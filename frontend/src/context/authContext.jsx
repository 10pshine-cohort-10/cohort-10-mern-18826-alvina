import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import * as authApi from '../api/authApi'
import { getToken, setUnAuthorizeHandler, setToken, clearToken } from '../api/client'
import { AuthContext } from './authContext.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionError, setSessionError] = useState(null)
  const [loading, setLoading] = useState(() => {
    return Boolean(getToken())
  })
  const authAttempt = useRef(0)

  useEffect(() => {
    setUnAuthorizeHandler(() => {
      clearToken()
      authAttempt.current += 1
      setUser(null)
      setLoading(false)
    })
    return () => setUnAuthorizeHandler(null)
  }, [])

const restoreSession = useCallback(async () => {
  setSessionError(null)
  const restoreAttempt = authAttempt.current

  try {
    // Token beech mein badal jaye to naye token se dobara koshish karo
    for (;;) {
      const attemptToken = getToken()
      // Token hat chuka hai (logout), to restore karne ko kuch nahi
      if (!attemptToken || restoreAttempt !== authAttempt.current) return

      setLoading(true)

      try {
        const profile = await authApi.getProfile(attemptToken)
        if (restoreAttempt !== authAttempt.current || getToken() !== attemptToken) continue

        setUser(profile)
        return
      } catch (error) {
        // Purane token ka error naye session par asar na kare
        if (restoreAttempt !== authAttempt.current || getToken() !== attemptToken) continue

        if (error?.status === 401 || error?.status === 403) {
          clearToken()
          setUser(null)
        } else {
          setSessionError('We could not restore your session. Please try again.')
        }
        return
      }
    }
  } finally {
    if (restoreAttempt === authAttempt.current) setLoading(false)
  }
}, [])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'token') return
      authAttempt.current += 1
      setUser(null)
      setSessionError(null)
      setLoading(Boolean(event.newValue))
      if (event.newValue) restoreSession()
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [restoreSession])

  useEffect(() => {
    const restoreTimer = setTimeout(restoreSession, 0)
    return () => clearTimeout(restoreTimer)
  }, [restoreSession])

  const signIn = useCallback(async (credentials) => {
    const attempt = ++authAttempt.current
    try {
      const { user: loggedInUser, token } = await authApi.login(credentials)
      if (attempt !== authAttempt.current) return
      if (!setToken(token)) {
        throw new Error('Could not save your session. Please allow browser storage and try again.')
      }
      setSessionError(null)
      setUser(loggedInUser)
    } catch (error) {
      console.error('Sign-in failed:', error)
      throw error
    }
  }, [])

  const signUp = useCallback(async (details) => {
    const attempt = ++authAttempt.current
    try {
      const { user: newUser, token } = await authApi.register(details)
      if (attempt !== authAttempt.current) return
      if (!setToken(token)) {
        throw new Error('Could not save your session. Please allow browser storage and try again.')
      }
      setSessionError(null)
      setUser(newUser)
    } catch (error) {
      console.error('Sign-up failed:', error)
      throw error
    }
  }, [])

  const signOut = useCallback(async () => {
    authAttempt.current += 1
    const logoutRequest = authApi.logout()
    clearToken()
    setUser(null)
    try {
      await Promise.race([logoutRequest, new Promise((resolve) => setTimeout(resolve, 3000))])
    } catch (error) {
      console.warn('Server logout failed:', error)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, sessionError, retrySession: restoreSession, signIn, signUp, signOut }),
    [user, loading, sessionError, restoreSession, signIn, signUp, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}