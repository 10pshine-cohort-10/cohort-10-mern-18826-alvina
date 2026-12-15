const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const TOKEN_KEY = 'token'

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export const getToken=()=>{
  try{
    return localStorage.getItem(TOKEN_KEY)
  }catch(err){
    return null
  }
}

export const setToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
  }
}

export const clearToken=()=>{
  try{
    localStorage.removeItem(TOKEN_KEY)
  }catch(err){}
}

let onUnAuthorized=null
export const setUnAuthorizeHandler=(handler)=>{
  onUnAuthorized = handler
}

export const request=async (path,{method='GET',body,auth=false}={})=>{
  const headers={'Content-Type': 'application/json' }
  if(auth){
    const token=getToken()
    if(token) 
      headers.Authorization = `Bearer ${token}`
  }

  const response= await fetch(`${API_URL}${path}`,{
    method,headers,body:body?JSON.stringify(body):undefined
  })
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401) {
      onUnAuthorized?.()
    }
    throw new ApiError(data?.message || 'Something went wrong', response.status, data?.details)
  }

  return data
}