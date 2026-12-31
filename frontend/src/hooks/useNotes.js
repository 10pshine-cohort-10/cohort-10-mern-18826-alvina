import { useCallback, useEffect, useRef, useState } from 'react'
import * as notesApi from '../api/notesApi'
import { getToken, TOKEN_CHANGED_EVENT } from '../api/client'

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
  const firstPageGeneration = useRef(0)
  const sessionToken = useRef(getToken())

  useEffect(() => {
    const nextSearch = searchQuery.trim()
    if (nextSearch === debouncedSearch) return undefined
    const timeout = window.setTimeout(() => {
      setStatus('loading')
      // Purani search ka "Load more" ab bekaar hai
      pageGeneration.current += 1
      setLoadingMore(false)
      setMoreError('')
      setHasMore(false)
      setDebouncedSearch(nextSearch)
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [searchQuery, debouncedSearch])

  useEffect(() => {
    const resetForToken = (nextToken) => {
      sessionToken.current = nextToken
      pageGeneration.current += 1
      firstPageGeneration.current += 1
      setNotes([])
      setHasMore(false)
      setLoadingMore(false)
      setMoreError('')
      setStatus(nextToken ? 'loading' : 'ready')
      setError('')
      setReloadRevision((value) => value + 1)
    }

    const handleTokenChange = (event) => resetForToken(event.detail?.token ?? null)

    const handleStorage = (event) => {
      if (event.key !== 'token' && event.key !== null) return
      resetForToken(getToken())
    }

    window.addEventListener(TOKEN_CHANGED_EVENT, handleTokenChange)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(TOKEN_CHANGED_EVENT, handleTokenChange)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const loadFirstPage = useCallback(async (isCancelled = () => false) => {
    const generation = ++firstPageGeneration.current
    const expectedToken = sessionToken.current
    if (getToken() !== expectedToken) {
      setStatus('loading')
      return
    }
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: 0, search: debouncedSearch, sessionToken: expectedToken })
      if (
        isCancelled() ||
        generation !== firstPageGeneration.current ||
        getToken() !== expectedToken
      ) return
      setNotes(page)
      setHasMore(page.length === PAGE_SIZE)
      setError('')
      setStatus('ready')
    } catch (err) {
      if (
        isCancelled() ||
        generation !== firstPageGeneration.current ||
        getToken() !== expectedToken
      ) return
      setError(err.errors?.length ? err.errors.join(', ') : err.message)
      setStatus('error')
    }
  }, [debouncedSearch])

  useEffect(() => {
    let cancelled = false
    void loadFirstPage(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [loadFirstPage, reloadRevision])

  const retry = useCallback(() => {
    setStatus('loading')
    setError('')
    void loadFirstPage()
  }, [loadFirstPage])

  const loadMore = useCallback(async () => {
    const generation = ++pageGeneration.current
    const expectedToken = sessionToken.current
    if (getToken() !== expectedToken) return
    setLoadingMore(true)
    setMoreError('')
    try {
      const page = await notesApi.getNotes({ limit: PAGE_SIZE, offset: notes.length, search: debouncedSearch, sessionToken: expectedToken })
      if (generation !== pageGeneration.current || getToken() !== expectedToken) return
      setNotes((previous) => {
        const known = new Set(previous.map((note) => note.id))
        return [...previous, ...page.filter((note) => !known.has(note.id))]
      })
      setHasMore(page.length === PAGE_SIZE)
      setMoreError('')
    } catch (err) {
      if (generation !== pageGeneration.current || getToken() !== expectedToken) return
      setMoreError(err.message)
    } finally {
      if (generation === pageGeneration.current && getToken() === expectedToken) {
        setLoadingMore(false)
      }
    }
  }, [notes.length, debouncedSearch])

  const addNote = useCallback(async (data) => {
    const expectedToken = sessionToken.current
    if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
    const note = await notesApi.createNote({ ...data, sessionToken: expectedToken })
    if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
    pageGeneration.current += 1
    setLoadingMore(false)
    setReloadRevision((value) => value + 1)
    setStatus('loading')
    return note
  }, [])

  // Edit ke baad note sab se upar aata hai (backend updated_at se sort karta hai)
  const editNote = useCallback(async (id, data) => {
    const expectedToken = sessionToken.current
    if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
    const note = await notesApi.updateNote(id, { ...data, sessionToken: expectedToken })
    if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
    pageGeneration.current += 1
    setLoadingMore(false)
    setReloadRevision((value) => value + 1)
    setStatus('loading')
    return note
  }, [])

  const removeNote = useCallback(async (id) => {
    const expectedToken = sessionToken.current
    try {
      if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
      await notesApi.deleteNote(id, { sessionToken: expectedToken })
      if (getToken() !== expectedToken) throw new Error('Your session changed. Please retry.')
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