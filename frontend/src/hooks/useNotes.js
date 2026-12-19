import { useCallback, useEffect, useRef, useState } from 'react'
import * as notesApi from '../api/notesApi'
import { getToken } from '../api/client'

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
  const [reloadRevision, setReloadRevision] = useState(0)
  const pageGeneration = useRef(0)
  const sessionToken = useRef(getToken())

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [searchQuery])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'token') return
      sessionToken.current = event.newValue
      pageGeneration.current += 1
      setNotes([])
      setHasMore(false)
      setLoadingMore(false)
      setMoreError('')
      setStatus(event.newValue ? 'loading' : 'ready')
      setError('')
      setReloadRevision((value) => value + 1)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const loadFirstPage = useCallback(async (isCancelled = () => false) => {
    if (getToken() !== sessionToken.current) {
      setStatus('loading')
      return
    }
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: 0, search: debouncedSearch, sessionToken: sessionToken.current })
      if (isCancelled() || getToken() !== sessionToken.current) return
      setNotes(page)
      setHasMore(page.length === PAGE_SIZE)
      setError('')
      setStatus('ready')
    } catch (err) {
      if (isCancelled()) return
      setError(err.message)
      setStatus('error')
    }
  }, [debouncedSearch, reloadRevision])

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
    const generation = pageGeneration.current
    setLoadingMore(true)
    setMoreError('')
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: notes.length, search: debouncedSearch, sessionToken: sessionToken.current })
      if (generation !== pageGeneration.current) return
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
    if (getToken() !== sessionToken.current) throw new Error('Your session changed. Please retry.')
    const note = await notesApi.createNote({ ...data, sessionToken: sessionToken.current })
    pageGeneration.current += 1
    setLoadingMore(false)
    setReloadRevision((value) => value + 1)
    setStatus('loading')
    return note
  }, [])

  // Edit ke baad note sab se upar aata hai (backend updated_at se sort karta hai)
  const editNote = useCallback(async (id, data) => {
    if (getToken() !== sessionToken.current) throw new Error('Your session changed. Please retry.')
    const note = await notesApi.updateNote(id, { ...data, sessionToken: sessionToken.current })
    pageGeneration.current += 1
    setLoadingMore(false)
    setReloadRevision((value) => value + 1)
    setStatus('loading')
    return note
  }, [])

  const removeNote = useCallback(async (id) => {
    try {
      if (getToken() !== sessionToken.current) throw new Error('Your session changed. Please retry.')
      await notesApi.deleteNote(id, { sessionToken: sessionToken.current })
    } catch (err) {
      // 404 = note pehle hi delete ho chuka (dusre tab mein), list se hata dena theek hai
      if (err.status !== 404) throw err
    }
    pageGeneration.current += 1
    setLoadingMore(false)
    setReloadRevision((value) => value + 1)
    setStatus('loading')
  }, [])

  return {
    notes, status, error, hasMore, loadingMore, moreError,
    searchQuery, setSearchQuery, retry, loadMore, addNote, editNote, removeNote,
  }
}
