import { useState,useEffect,useCallback,useMemo} from "react";
import * as authApi from '../api/authApi'
import { getToken,setUnAuthorizeHandler,setToken,clearToken } from "../api/client";
import { AuthContext } from './authContext'

export default function AuthProvider({children}){
  const[user,setUser]=useState(null)
  const [loading,setLoading]=useState(()=>{
    return Boolean(getToken())
  })

  useEffect(() => {
    setUnAuthorizeHandler(() => {
      clearToken()
      setUser(null)
    })
    return () => setUnAuthorizeHandler(null)
  }, [])

  useEffect(()=>{
    if(!getToken()) {
      return undefined
    }
    let cancelled=false
    authApi.getProfile().then((profile)=>{
      if(!cancelled) setUser(profile)
    }).catch((error)=>{
      if (!cancelled) {
        if (error?.status === 401 || error?.status === 403) {
          clearToken()
          setUser(null)
        }
      }
    }).finally(() => {
        if (!cancelled) setLoading(false)
      })
    return()=>{
      cancelled=true
    }
  },[])

  const signIn = useCallback(async (credentials) => {
    const { user: loggedInUser, token } = await authApi.login(credentials)
    if (!setToken(token)) {
      throw new Error('Could not save your session. Please allow browser storage and try again.')
    }
    setUser(loggedInUser)
  }, [])

  const signUp = useCallback(async (details) => {
    const { user: newUser, token } = await authApi.register(details)
    if (!setToken(token)) {
      throw new Error('Could not save your session. Please allow browser storage and try again.')
    }
    setUser(newUser)
  }, [])

  const signOut = useCallback(async () => {
    const logoutRequest = authApi.logout()
    clearToken()
    setUser(null)

    try {
      await Promise.race([
        logoutRequest,
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ])
    } catch (error) {
      console.warn('Server logout failed:', error)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut }),
    [user, loading, signIn, signUp, signOut]
  )

  return (<AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
