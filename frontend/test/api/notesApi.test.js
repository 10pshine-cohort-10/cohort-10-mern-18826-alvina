import { createNote, deleteNote, getNotes, updateNote } from '../../src/api/notesApi'
import { setToken } from '../../src/api/client'
import { json } from '../helpers'

describe('notesApi', () => {
  beforeEach(() => {
    setToken('tok')
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('getNotes', () => {
    it('asks for a page with the token and returns the list', async () => {
      global.fetch = jest.fn(() => json(200, { notes: [{ id: 1 }] }))

      const notes = await getNotes({ limit: 5, offset: 10 })

      expect(notes).toEqual([{ id: 1 }])
      const [url, options] = fetch.mock.calls[0]
      expect(url).toBe('http://localhost:5000/notes?limit=5&offset=10')
      expect(options.headers.Authorization).toBe('Bearer tok')
    })

    it('uses limit 20 and offset 0 by default', async () => {
      global.fetch = jest.fn(() => json(200, { notes: [] }))

      await getNotes()

      expect(fetch.mock.calls[0][0]).toBe('http://localhost:5000/notes?limit=20&offset=0')
    })

    it('returns an empty list when the user has no notes', async () => {
      global.fetch = jest.fn(() => json(200, { notes: [] }))

      expect(await getNotes()).toEqual([])
    })

    it('throws when "notes" is not a list (unexpected reply)', async () => {
      global.fetch = jest.fn(() => json(200, { data: 'oops' }))

      await expect(getNotes()).rejects.toThrow('Unexpected response from the server')
    })

    it('logs and passes on a server error', async () => {
      global.fetch = jest.fn(() => json(500, { message: 'Internal server error' }))

      await expect(getNotes()).rejects.toMatchObject({ message: 'Internal server error', status: 500 })
      expect(console.error).toHaveBeenCalled()
    })
  })

  describe('createNote', () => {
    it('posts the title and content and returns the new note', async () => {
      global.fetch = jest.fn(() => json(201, { note: { id: 7, title: 'T' } }))

      const note = await createNote({ title: 'T', content: '<p>c</p>' })

      expect(note).toEqual({ id: 7, title: 'T' })
      const [url, options] = fetch.mock.calls[0]
      expect(url).toBe('http://localhost:5000/notes')
      expect(options.method).toBe('POST')
      expect(JSON.parse(options.body)).toEqual({ title: 'T', content: '<p>c</p>' })
    })

    it('throws when the reply has no note', async () => {
      global.fetch = jest.fn(() => json(201, { success: true }))

      await expect(createNote({ title: 'T', content: '' })).rejects.toThrow('Unexpected response')
    })

    it('passes on validation errors from the server', async () => {
      global.fetch = jest.fn(() => json(400, { message: 'Validation failed', errors: ['title is required'] }))

      await expect(createNote({ title: '', content: '' })).rejects.toMatchObject({ errors: ['title is required'] })
    })
  })

  describe('updateNote', () => {
    it('puts to the note id and returns the updated note', async () => {
      global.fetch = jest.fn(() => json(200, { note: { id: 3, title: 'New' } }))

      const note = await updateNote(3, { title: 'New', content: '' })

      expect(note.title).toBe('New')
      const [url, options] = fetch.mock.calls[0]
      expect(url).toBe('http://localhost:5000/notes/3')
      expect(options.method).toBe('PUT')
      expect(JSON.parse(options.body)).toEqual({ title: 'New', content: '' })
    })

    it('throws when the reply has no note', async () => {
      global.fetch = jest.fn(() => json(200, {}))

      await expect(updateNote(3, { title: 'x', content: '' })).rejects.toThrow('Unexpected response')
    })

    it('passes on a 404', async () => {
      global.fetch = jest.fn(() => json(404, { message: 'Note not found' }))

      await expect(updateNote(99, { title: 'x', content: '' })).rejects.toMatchObject({ status: 404 })
    })
  })

  describe('deleteNote', () => {
    it('sends DELETE to the note id', async () => {
      global.fetch = jest.fn(() => json(200, { message: 'Note deleted successfully' }))

      await deleteNote(5)

      const [url, options] = fetch.mock.calls[0]
      expect(url).toBe('http://localhost:5000/notes/5')
      expect(options.method).toBe('DELETE')
    })

    it('passes on an error', async () => {
      global.fetch = jest.fn(() => json(500, { message: 'Internal server error' }))

      await expect(deleteNote(5)).rejects.toMatchObject({ status: 500 })
    })
  })
})
