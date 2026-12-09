const { expect } = require('chai')
const sinon = require('sinon')

const pool = require('../../src/config/db')
const userRepository = require('../../src/repositories/user.repository')

// Asli database ki jagah nakli pool.query: hum dekhte hain ke SQL aur values sahi jati hain
describe('user.repository', () => {
  let query

  beforeEach(() => {
    query = sinon.stub(pool, 'query')
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('create', () => {
    it('inserts the user with the given values and returns the new row', async () => {
      const row = { id: 1, name: 'Alvina', email: 'a@test.com', created_at: new Date() }
      query.resolves({ rows: [row] })

      const result = await userRepository.create({
        name: 'Alvina',
        email: 'a@test.com',
        passwordHash: 'hash123',
      })

      const [sql, values] = query.firstCall.args
      expect(sql).to.include('INSERT INTO users')
      expect(values).to.deep.equal(['Alvina', 'a@test.com', 'hash123'])
      expect(result).to.equal(row)
    })

    it('does not return the password hash', async () => {
      query.resolves({ rows: [{}] })

      await userRepository.create({ name: 'A', email: 'a@test.com', passwordHash: 'h' })

      const sql = query.firstCall.args[0]
      const returning = sql.split('RETURNING')[1]
      expect(returning).to.not.include('password_hash')
    })
  })

  describe('findbyEmail', () => {
    it('looks the user up by email using a placeholder', async () => {
      const row = { id: 1, email: 'a@test.com', password_hash: 'hash' }
      query.resolves({ rows: [row] })

      const result = await userRepository.findbyEmail('a@test.com')

      const [sql, values] = query.firstCall.args
      expect(sql).to.match(/WHERE email\s*=\s*\$1/)
      expect(values).to.deep.equal(['a@test.com'])
      expect(result).to.equal(row)
    })

    it('includes password_hash because login needs it', async () => {
      query.resolves({ rows: [] })

      await userRepository.findbyEmail('a@test.com')

      expect(query.firstCall.args[0]).to.include('password_hash')
    })

    it('returns null when no user is found', async () => {
      query.resolves({ rows: [] })

      expect(await userRepository.findbyEmail('none@test.com')).to.equal(null)
    })
  })

  describe('findbyId', () => {
    it('looks the user up by id', async () => {
      const row = { id: 7, name: 'Alvina' }
      query.resolves({ rows: [row] })

      const result = await userRepository.findbyId(7)

      const [sql, values] = query.firstCall.args
      expect(sql).to.match(/WHERE id\s*=\s*\$1/)
      expect(values).to.deep.equal([7])
      expect(result).to.equal(row)
    })

    it('never selects the password hash', async () => {
      query.resolves({ rows: [] })

      await userRepository.findbyId(7)

      expect(query.firstCall.args[0]).to.not.include('password_hash')
    })

    it('returns null when no user is found', async () => {
      query.resolves({ rows: [] })

      expect(await userRepository.findbyId(99)).to.equal(null)
    })
  })
})