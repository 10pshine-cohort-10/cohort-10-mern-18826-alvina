import { request } from "./client";

export const register=async (Payload)=>{
  const res=await request('/auth/register',{method:`POST`, body:Payload})
  return res.data
}

export const login=async (payload)=>{
  return request('/auth/login',{
    method:'POST',body:payload
  })
}
export const logout = async () => {
  return request('/auth/logout', { method: 'POST', auth: true })
}

export const getProfile = async () => {
  const res = await request('/auth/me', { auth: true })
  return res.user 
}