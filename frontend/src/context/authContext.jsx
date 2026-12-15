import { createContext, useState,useEffect,useCallback,useMemo} from "react";
import * as authApi from '../api/authApi'
import { getToken,setUnAuthorizeHandler,setToken,clearToken } from "../api/client";
export const AuthContext=createContext()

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
      setLoading(false)
      return undefined
    }
    let cancelled=false
    authApi.getProfile().then((profile)=>{
      if(!cancelled) setUser(profile)
    }).catch(()=>{
      if (!cancelled) {
          clearToken()
          setUser(null)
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
    setToken(token)
    setUser(loggedInUser)
  }, [])

  const signUp = useCallback(async (details) => {
    const { user: newUser, token } = await authApi.register(details)
    setToken(token)
    setUser(newUser)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
    }
    clearToken()
    setUser(null)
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
