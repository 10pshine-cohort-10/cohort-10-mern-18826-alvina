import { useCallback, useEffect, useState } from 'react'
import * as notesApi from '../api/notesApi'

const PAGE_SIZE = 20

// Notes ki list aur uske kaam (load, add, edit, delete) ek jagah
export function useNotes() {
  const [notes, setNotes] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState('')

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [searchQuery])

  const loadFirstPage = useCallback(async (isCancelled = () => false) => {
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: 0, search: debouncedSearch })
      if (isCancelled()) return
      setNotes(page)
      setHasMore(page.length === PAGE_SIZE)
      setError('')
      setStatus('ready')
    } catch (err) {
      if (isCancelled()) return
      setError(err.message)
      setStatus('error')
    }
  }, [debouncedSearch])

  useEffect(() => {
    let cancelled = false
    loadFirstPage(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [loadFirstPage])

  const retry = useCallback(() => {
    setStatus('loading')
    setError('')
    loadFirstPage()
  }, [loadFirstPage])

  const loadMore = useCallback(async () => {
    setLoadingMore(true)
    setMoreError('')
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: notes.length, search: debouncedSearch })
      setNotes((previous) => {
        const known = new Set(previous.map((note) => note.id))
        return [...previous, ...page.filter((note) => !known.has(note.id))]
      })
      setHasMore(page.length === PAGE_SIZE)
    } catch (err) {
      setMoreError(err.message)
    } finally {
      setLoadingMore(false)
    }
  }, [notes.length, debouncedSearch])

  const addNote = useCallback(async (data) => {
    const note = await notesApi.createNote(data)
    setNotes((previous) => [note, ...previous])
    return note
  }, [])

  // Edit ke baad note sab se upar aata hai (backend updated_at se sort karta hai)
  const editNote = useCallback(async (id, data) => {
    const note = await notesApi.updateNote(id, data)
    setNotes((previous) => [note, ...previous.filter((item) => item.id !== id)])
    return note
  }, [])

  const removeNote = useCallback(async (id) => {
    try {
      await notesApi.deleteNote(id)
    } catch (err) {
      // 404 = note pehle hi delete ho chuka (dusre tab mein), list se hata dena theek hai
      if (err.status !== 404) throw err
    }
    setNotes((previous) => previous.filter((item) => item.id !== id))
  }, [])

  return {
    notes, status, error, hasMore, loadingMore, moreError,
    searchQuery, setSearchQuery, retry, loadMore, addNote, editNote, removeNote,
  }
}
