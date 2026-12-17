import { useState, useEffect, useCallback, useMemo } from 'react'
import * as authApi from '../api/authApi'
import { getToken, setUnAuthorizeHandler, setToken, clearToken } from '../api/client'
import { AuthContext } from './authContext.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionError, setSessionError] = useState(null)
  const [loading, setLoading] = useState(() => {
    return Boolean(getToken())
  })

  useEffect(() => {
    setUnAuthorizeHandler(() => {
      clearToken()
      setUser(null)
    })
    return () => setUnAuthorizeHandler(null)
  }, [])

  const restoreSession = useCallback(async () => {
    // Is koshish ka token yaad rakho, taake late jawab ko pehchan saken
    const attemptToken = getToken()
    if (!attemptToken) {
      setLoading(false)
      setSessionError(null)
      return
    }

    setLoading(true)
    setSessionError(null)

    try {
      const profile = await authApi.getProfile()
      // Agar beech mein naya login ya logout ho gaya to purane jawab ko ignore karo
      if (getToken() === attemptToken) setUser(profile)
    } catch (error) {
      // Naya session aa chuka hai to uska token mat chhedo
      if (getToken() !== attemptToken) return

      if (error?.status === 401 || error?.status === 403) {
        clearToken()
        setUser(null)
      } else {
        setSessionError('We could not restore your session. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const restoreTimer = setTimeout(restoreSession, 0)
    return () => clearTimeout(restoreTimer)
  }, [restoreSession])

  const signIn = useCallback(async (credentials) => {
    try {
      const { user: loggedInUser, token } = await authApi.login(credentials)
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
    try {
      const { user: newUser, token } = await authApi.register(details)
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