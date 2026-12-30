import { request } from "./client";

export const register=async (Payload)=>{
  try {
    const res=await request('/auth/register',{method:`POST`, body:Payload})
    return res.data
  } catch (error) {
    console.error('Registration request failed:', error)
    throw error
  }
}

export const login=async (payload)=>{
  try {
    return await request('/auth/login',{
      method:'POST',body:payload
    })
  } catch (error) {
    console.error('Login request failed:', error)
    throw error
  }
}
export const logout = async () => {
  try {
    return await request('/auth/logout', { method: 'POST', auth: true })
  } catch (error) {
    console.error('Logout request failed:', error)
    throw error
  }
}

export const getProfile = async (sessionToken) => {
  try {
    const res = await request('/auth/me', { auth: true, sessionToken })
    return res.user
  } catch (error) {
    console.error('Profile request failed:', error)
    throw error
  }
}