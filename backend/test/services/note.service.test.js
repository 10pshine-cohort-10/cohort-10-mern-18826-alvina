const { expect } = require('chai')
const sinon = require('sinon')

const noteRepository = require('../../src/repositories/note.repository')
const noteService = require('../../src/services/note.service')

const getError = async (fn) => {
  try {
    await fn()
  } catch (err) {
    return err
  }
  return undefined
}

// Database se jaisa note aata hai
const dbNote = {
  id: 5,
  title: 'My note',
  content: '<p>Hello</p>',
  created_at: new Date('2026-01-01T00:00:00Z'),
  updated_at: new Date('2026-01-02T00:00:00Z'),
}

describe('note.service', () => {
  afterEach(() => {
    sinon.restore()
  })

  describe('createNote', () => {
    it('saves the note for the user and returns it in camelCase', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves(dbNote)

      const note = await noteService.createNote({ userId: 1, title: 'My note', content: '<p>Hello</p>' })

      expect(create.firstCall.args[0]).to.deep.equal({
        userId: 1,
        title: 'My note',
        content: '<p>Hello</p>',
      })
      expect(note).to.deep.equal({
        id: 5,
        title: 'My note',
        content: '<p>Hello</p>',
        createdAt: dbNote.created_at,
        updatedAt: dbNote.updated_at,
      })
    })

    it('removes scripts and event handlers from the content (XSS)', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves(dbNote)

      await noteService.createNote({
        userId: 1,
        title: 'x',
        content: '<p>hi</p><script>alert(1)</script><img src="x" onerror="alert(2)">',
      })

      const saved = create.firstCall.args[0].content
      expect(saved).to.equal('<p>hi</p>')
    })

    it('keeps safe formatting tags', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves(dbNote)

      await noteService.createNote({
        userId: 1,
        title: 'x',
        content: '<h1>Title</h1><p><strong>bold</strong> and <em>italic</em></p><ul><li>one</li></ul>',
      })

      expect(create.firstCall.args[0].content).to.equal(
        '<h1>Title</h1><p><strong>bold</strong> and <em>italic</em></p><ul><li>one</li></ul>'
      )
    })

    it('adds rel to links and blocks javascript: links', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves(dbNote)

      await noteService.createNote({
        userId: 1,
        title: 'x',
        content: '<a href="https://example.com">ok</a><a href="javascript:alert(3)">bad</a>',
      })

      const saved = create.firstCall.args[0].content
      expect(saved).to.include('href="https://example.com"')
      expect(saved).to.include('rel="noopener noreferrer"')
      expect(saved).to.not.include('javascript:')
    })
  })

  describe('updateNote', () => {
    it('updates the note and sanitizes the new content', async () => {
      const update = sinon.stub(noteRepository, 'update').resolves(dbNote)

      const note = await noteService.updateNote({
        userId: 1,
        id: 5,
        title: 'Edited',
        content: '<p>new</p><script>alert(1)</script>',
      })

      expect(update.firstCall.args[0]).to.deep.equal({
        id: 5,
        userId: 1,
        title: 'Edited',
        content: '<p>new</p>',
      })
      expect(note.id).to.equal(5)
    })

    it('throws 404 when the note is not found for this user', async () => {
      sinon.stub(noteRepository, 'update').resolves(null)

      const error = await getError(() =>
        noteService.updateNote({ userId: 1, id: 99, title: 'x', content: 'y' })
      )

      expect(error.status).to.equal(404)
      expect(error.message).to.equal('Note not found')
    })
  })

  describe('deleteNote', () => {
    it('deletes the note using the note id and the user id', async () => {
      const remove = sinon.stub(noteRepository, 'remove').resolves(true)

      await noteService.deleteNote(1, 5)

      // Repository ka order: (id, userId). Service ka order: (userId, id). Yahan check hota hai
      expect(remove.firstCall.args).to.deep.equal([5, 1])
    })

    it('throws 404 when nothing was deleted', async () => {
      sinon.stub(noteRepository, 'remove').resolves(false)

      const error = await getError(() => noteService.deleteNote(1, 99))

      expect(error.status).to.equal(404)
    })
  })

  describe('getNoteById', () => {
    it('returns the note for the user', async () => {
      const find = sinon.stub(noteRepository, 'findByIdAndUser').resolves(dbNote)

      const note = await noteService.getNoteById(1, 5)

      expect(find.firstCall.args).to.deep.equal([5, 1])
      expect(note.title).to.equal('My note')
    })

    it('throws 404 for a note that belongs to someone else', async () => {
      // Repository doosre user ka note nahi dikhata, to null aata hai
      sinon.stub(noteRepository, 'findByIdAndUser').resolves(null)

      const error = await getError(() => noteService.getNoteById(2, 5))

      expect(error.status).to.equal(404)
    })
  })

  describe('getNotes', () => {
    it('returns the notes in camelCase and passes limit and offset', async () => {
      const findAll = sinon.stub(noteRepository, 'findAllByUser').resolves([dbNote, { ...dbNote, id: 6 }])

      const notes = await noteService.getNotes(1, { limit: 10, offset: 20 })

      expect(findAll.firstCall.args).to.deep.equal([1, { limit: 10, offset: 20 }])
      expect(notes).to.have.length(2)
      expect(notes[0]).to.have.property('createdAt')
      expect(notes[0]).to.not.have.property('created_at')
    })

    it('returns an empty list when the user has no notes', async () => {
      sinon.stub(noteRepository, 'findAllByUser').resolves([])

      const notes = await noteService.getNotes(1, { limit: 50, offset: 0 })

      expect(notes).to.deep.equal([])
    })

    it('passes the search term to the repository', async () => {
      const findAll = sinon.stub(noteRepository, 'findAllByUser').resolves([])

      await noteService.getNotes(1, { limit: 10, offset: 0, search: 'meeting' })

      expect(findAll.firstCall.args).to.deep.equal([1, { limit: 10, offset: 0, search: 'meeting' }])
    })
  })
})