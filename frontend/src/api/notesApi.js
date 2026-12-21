import { request } from './client'

// Har function backend ke /notes route ko bulata hai (auth: true = token ke saath)

// Jawab ki shakal galat ho (jaise proxy ka HTML ya purana backend) to chupke se aage mat badho:
// error do, taake screen par "Try again" dikhe, khaali ya toota hua page nahi
const UNEXPECTED = 'Unexpected response from the server'

const readNotes = (res) => {
  if (!Array.isArray(res?.notes)) throw new Error(UNEXPECTED)
  return res.notes
}

const readNote = (res) => {
  if (!res?.note || typeof res.note !== 'object') throw new Error(UNEXPECTED)
  return res.note
}

export const getNotes = async ({ limit = 20, offset = 0, search = '', sessionToken } = {}) => {
  try {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
    if (search.trim()) params.set('search', search.trim())
    const res = await request(`/notes?${params.toString()}`, { auth: true, sessionToken })
    return readNotes(res) // { notes: [...] }
  } catch (error) {
    console.error('Load notes request failed:', error)
    throw error
  }
}

export const createNote = async ({ title, content, sessionToken }) => {
  try {
    const res = await request('/notes', { method: 'POST', body: { title, content }, auth: true, sessionToken })
    return readNote(res) // { note }
  } catch (error) {
    console.error('Create note request failed:', error)
    throw error
  }
}

export const updateNote = async (id, { title, content, sessionToken }) => {
  try {
    const res = await request(`/notes/${id}`, { method: 'PUT', body: { title, content }, auth: true, sessionToken })
    return readNote(res)
  } catch (error) {
    console.error('Update note request failed:', error)
    throw error
  }
}

export const deleteNote = async (id, { sessionToken } = {}) => {
  try {
    return await request(`/notes/${id}`, { method: 'DELETE', auth: true, sessionToken })
  } catch (error) {
    console.error('Delete note request failed:', error)
    throw error
  }
}