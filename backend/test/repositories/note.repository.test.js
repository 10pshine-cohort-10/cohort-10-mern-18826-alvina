const { expect } = require('chai')
const sinon = require('sinon')

const pool = require('../../src/config/db')
const noteRepository = require('../../src/repositories/note.repository')

describe('note.repository', () => {
  let query

  beforeEach(() => {
    query = sinon.stub(pool, 'query')
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('create', () => {
    it('inserts the note for the user and returns the new row', async () => {
      const row = { id: 1, title: 'T', content: 'C' }
      query.resolves({ rows: [row] })

      const result = await noteRepository.create({ userId: 4, title: 'T', content: 'C' })

      const [sql, values] = query.firstCall.args
      expect(sql).to.include('INSERT INTO notes')
      // Order bahut zaroori hai: user_id, title, content
      expect(values).to.deep.equal([4, 'T', 'C'])
      expect(result).to.equal(row)
    })
  })

  describe('update', () => {
    it('updates by note id AND user id', async () => {
      const row = { id: 1, title: 'New' }
      query.resolves({ rows: [row] })

      const result = await noteRepository.update({ id: 1, userId: 4, title: 'New', content: 'C' })

      const [sql, values] = query.firstCall.args
      expect(sql).to.include('UPDATE notes')
      expect(sql).to.match(/WHERE id\s*=\s*\$1 AND user_id\s*=\s*\$2/)
      expect(values).to.deep.equal([1, 4, 'New', 'C'])
      expect(result).to.equal(row)
    })

    it('returns null when the note does not belong to the user', async () => {
      query.resolves({ rows: [] })

      const result = await noteRepository.update({ id: 1, userId: 99, title: 'x', content: 'y' })

      expect(result).to.equal(null)
    })
  })

  describe('remove', () => {
    it('deletes by note id AND user id and returns true when a row was deleted', async () => {
      query.resolves({ rowCount: 1 })

      const result = await noteRepository.remove(1, 4)

      const [sql, values] = query.firstCall.args
      expect(sql).to.include('DELETE FROM notes')
      expect(sql).to.match(/WHERE id\s*=\s*\$1 AND user_id\s*=\s*\$2/)
      expect(values).to.deep.equal([1, 4])
      expect(result).to.equal(true)
    })

    it('returns false when nothing was deleted', async () => {
      query.resolves({ rowCount: 0 })

      expect(await noteRepository.remove(1, 99)).to.equal(false)
    })
  })

  describe('findAllByUser', () => {
    it('lists only the notes of that user, newest first, with limit and offset', async () => {
      const rows = [{ id: 2 }, { id: 1 }]
      query.resolves({ rows })

      const result = await noteRepository.findAllByUser(4, { limit: 10, offset: 20 })

      const [sql, values] = query.firstCall.args
      expect(sql).to.match(/WHERE user_id\s*=\s*\$1/)
      expect(sql).to.include('ORDER BY updated_at DESC')
      expect(sql).to.include('LIMIT $2 OFFSET $3')
      expect(values).to.deep.equal([4, 10, 20])
      expect(result).to.equal(rows)
    })

    it('searches title and visible content with the limit and offset', async () => {
      const rows = [{ id: 3 }]
      query.resolves({ rows })

      const result = await noteRepository.findAllByUser(4, { limit: 10, offset: 20, search: 'meeting' })

      const [sql, values] = query.firstCall.args
      expect(sql).to.match(/WHERE user_id\s*=\s*\$1/)
      expect(sql).to.include('title ILIKE $2 OR')
      expect(sql).to.include('regexp_replace')
      expect(sql).to.not.include('content ILIKE')
      expect(sql).to.include('LIMIT $3 OFFSET $4')
      expect(values).to.deep.equal([4, '%meeting%', 10, 20])
      expect(result).to.equal(rows)
    })
  })

  describe('findByIdAndUser', () => {
    it('finds a note by id only for its owner', async () => {
      const row = { id: 1 }
      query.resolves({ rows: [row] })

      const result = await noteRepository.findByIdAndUser(1, 4)

      const [sql, values] = query.firstCall.args
      expect(sql).to.match(/WHERE id\s*=\s*\$1 AND user_id\s*=\s*\$2/)
      expect(values).to.deep.equal([1, 4])
      expect(result).to.equal(row)
    })

    it('returns null when the note is not found', async () => {
      query.resolves({ rows: [] })

      expect(await noteRepository.findByIdAndUser(1, 99)).to.equal(null)
    })
  })
})