const { expect } = require('chai')
const sinon = require('sinon')

const noteService = require('../../src/services/note.service')
const { AppError } = require('../../src/middlewares/errorHandler')
const noteController = require('../../src/controllers/note.controller')

const mockRes = () => {
  const res = {}
  res.status = sinon.stub().returns(res)
  res.json = sinon.stub().returns(res)
  return res
}

const note = { id: 5, title: 'My note', content: '<p>Hi</p>' }

describe('note.controller', () => {
  let res
  let next

  beforeEach(() => {
    res = mockRes()
    next = sinon.stub()
  })

  afterEach(() => {
    sinon.restore()
  })

  const nextError = () => next.firstCall.args[0]

  describe('createNote', () => {
    it('creates the note for the logged-in user and answers 201', async () => {
      const create = sinon.stub(noteService, 'createNote').resolves(note)
      const req = { userId: '4', body: { title: '  My note  ', content: '<p>Hi</p>' } }

      await noteController.createNote(req, res, next)

      expect(create.firstCall.args[0]).to.deep.equal({
        userId: '4',
        title: 'My note', // trim hua
        content: '<p>Hi</p>',
      })
      expect(res.status.calledWith(201)).to.equal(true)
      expect(res.json.calledWith({ note })).to.equal(true)
    })

    it('uses an empty string when content is missing', async () => {
      const create = sinon.stub(noteService, 'createNote').resolves(note)

      await noteController.createNote({ userId: '4', body: { title: 'Only title' } }, res, next)

      expect(create.firstCall.args[0].content).to.equal('')
    })

    it('rejects an empty title', async () => {
      const create = sinon.stub(noteService, 'createNote')

      await noteController.createNote({ userId: '4', body: { title: '   ' } }, res, next)

      expect(create.called).to.equal(false)
      expect(nextError().status).to.equal(400)
      expect(nextError().details).to.include('title is required')
    })

    it('rejects a title longer than 200 characters', async () => {
      sinon.stub(noteService, 'createNote')

      await noteController.createNote({ userId: '4', body: { title: 'a'.repeat(201) } }, res, next)

      expect(nextError().status).to.equal(400)
    })

    it('passes a service error on to next', async () => {
      sinon.stub(noteService, 'createNote').rejects(new Error('db down'))

      await noteController.createNote({ userId: '4', body: { title: 'x' } }, res, next)

      expect(nextError().message).to.equal('db down')
    })
  })

  describe('getNotes', () => {
    it('uses limit 50 and offset 0 by default', async () => {
      const getNotes = sinon.stub(noteService, 'getNotes').resolves([note])

      await noteController.getNotes({ userId: '4', query: {} }, res, next)

      expect(getNotes.firstCall.args).to.deep.equal(['4', { limit: 50, offset: 0 }])
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.calledWith({ notes: [note] })).to.equal(true)
    })

    it('turns query strings into numbers', async () => {
      const getNotes = sinon.stub(noteService, 'getNotes').resolves([])

      await noteController.getNotes({ userId: '4', query: { limit: '10', offset: '20' } }, res, next)

      expect(getNotes.firstCall.args[1]).to.deep.equal({ limit: 10, offset: 20 })
    })

    it('passes a trimmed search term', async () => {
      const getNotes = sinon.stub(noteService, 'getNotes').resolves([])

      await noteController.getNotes({ userId: '4', query: { search: '  meeting  ' } }, res, next)

      expect(getNotes.firstCall.args[1]).to.deep.equal({ limit: 50, offset: 0, search: 'meeting' })
    })

    it('rejects a limit above 100', async () => {
      sinon.stub(noteService, 'getNotes')

      await noteController.getNotes({ userId: '4', query: { limit: '500' } }, res, next)

      expect(nextError().status).to.equal(400)
    })

    it('rejects a negative offset', async () => {
      sinon.stub(noteService, 'getNotes')

      await noteController.getNotes({ userId: '4', query: { offset: '-1' } }, res, next)

      expect(nextError().status).to.equal(400)
    })
  })

  describe('getNote', () => {
    it('gets the note using the id as a number', async () => {
      const getNoteById = sinon.stub(noteService, 'getNoteById').resolves(note)

      await noteController.getNote({ userId: '4', params: { id: '5' } }, res, next)

      expect(getNoteById.firstCall.args).to.deep.equal(['4', 5])
      expect(res.json.calledWith({ note })).to.equal(true)
    })

    it('rejects an id that is not a number', async () => {
      const getNoteById = sinon.stub(noteService, 'getNoteById')

      await noteController.getNote({ userId: '4', params: { id: 'abc' } }, res, next)

      expect(getNoteById.called).to.equal(false)
      expect(nextError().status).to.equal(400)
      expect(nextError().message).to.equal('Invalid note id')
    })

    it('rejects an id that is too big for the database', async () => {
      sinon.stub(noteService, 'getNoteById')

      await noteController.getNote({ userId: '4', params: { id: '99999999999' } }, res, next)

      expect(nextError().status).to.equal(400)
    })

    it('rejects zero and negative ids', async () => {
      sinon.stub(noteService, 'getNoteById')

      await noteController.getNote({ userId: '4', params: { id: '0' } }, res, next)
      await noteController.getNote({ userId: '4', params: { id: '-3' } }, res, next)

      expect(next.callCount).to.equal(2)
      expect(next.firstCall.args[0].status).to.equal(400)
      expect(next.secondCall.args[0].status).to.equal(400)
    })

    it('passes a 404 from the service on to next', async () => {
      sinon.stub(noteService, 'getNoteById').rejects(new AppError('Note not found', 404))

      await noteController.getNote({ userId: '4', params: { id: '5' } }, res, next)

      expect(nextError().status).to.equal(404)
    })
  })

  describe('updateNote', () => {
    it('updates the note with the parsed id and the validated body', async () => {
      const update = sinon.stub(noteService, 'updateNote').resolves(note)
      const req = { userId: '4', params: { id: '5' }, body: { title: 'Edited', content: '<p>New</p>' } }

      await noteController.updateNote(req, res, next)

      expect(update.firstCall.args[0]).to.deep.equal({
        userId: '4',
        id: 5,
        title: 'Edited',
        content: '<p>New</p>',
      })
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.calledWith({ note })).to.equal(true)
    })

    it('rejects an invalid id before touching the service', async () => {
      const update = sinon.stub(noteService, 'updateNote')

      await noteController.updateNote({ userId: '4', params: { id: 'x' }, body: { title: 'T' } }, res, next)

      expect(update.called).to.equal(false)
      expect(nextError().status).to.equal(400)
    })

    it('rejects an empty title', async () => {
      const update = sinon.stub(noteService, 'updateNote')

      await noteController.updateNote({ userId: '4', params: { id: '5' }, body: { title: '' } }, res, next)

      expect(update.called).to.equal(false)
      expect(nextError().status).to.equal(400)
    })
  })

  describe('deleteNote', () => {
    it('deletes the note using the id as a number', async () => {
      const remove = sinon.stub(noteService, 'deleteNote').resolves()

      await noteController.deleteNote({ userId: '4', params: { id: '5' } }, res, next)

      expect(remove.firstCall.args).to.deep.equal(['4', 5])
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.firstCall.args[0].message).to.equal('Note deleted successfully')
    })

    it('sends the parsed id even for an id like 1e0', async () => {
      // "1e0" number mein 1 ban jata hai. Database ko string "1e0" nahi jani chahiye
      const remove = sinon.stub(noteService, 'deleteNote').resolves()

      await noteController.deleteNote({ userId: '4', params: { id: '1e0' } }, res, next)

      expect(remove.firstCall.args[1]).to.equal(1)
    })

    it('rejects an invalid id', async () => {
      const remove = sinon.stub(noteService, 'deleteNote')

      await noteController.deleteNote({ userId: '4', params: { id: 'abc' } }, res, next)

      expect(remove.called).to.equal(false)
      expect(nextError().status).to.equal(400)
    })

    it('passes a 404 from the service on to next', async () => {
      sinon.stub(noteService, 'deleteNote').rejects(new AppError('Note not found', 404))

      await noteController.deleteNote({ userId: '4', params: { id: '5' } }, res, next)

      expect(nextError().status).to.equal(404)
    })
  })
})