const { expect } = require('chai')
const sinon = require('sinon')

const pool = require('../../src/config/db')
const tokenRepository = require('../../src/repositories/token.repository')

describe('token.repository', () => {
  let query

  beforeEach(() => {
    query = sinon.stub(pool, 'query').resolves({ rows: [] })
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('revoke', () => {
    it('stores the token id and its expiry', async () => {
      const expiresAt = new Date('2026-12-31T00:00:00Z')

      await tokenRepository.revoke({ jti: 'abc-123', expiresAt })

      const [sql, values] = query.firstCall.args
      expect(sql).to.include('INSERT INTO revoked_tokens')
      expect(values).to.deep.equal(['abc-123', expiresAt])
    })

    it('does not fail if the same token is revoked twice', async () => {
      await tokenRepository.revoke({ jti: 'abc-123', expiresAt: new Date() })

      expect(query.firstCall.args[0]).to.include('ON CONFLICT (jti) DO NOTHING')
    })
  })

  describe('isRevoked', () => {
    it('returns true when the token id is in the list', async () => {
      query.resolves({ rows: [{ '?column?': 1 }] })

      const result = await tokenRepository.isRevoked('abc-123')

      expect(query.firstCall.args[1]).to.deep.equal(['abc-123'])
      expect(result).to.equal(true)
    })

    it('returns false when the token id is not in the list', async () => {
      query.resolves({ rows: [] })

      expect(await tokenRepository.isRevoked('other')).to.equal(false)
    })
  })

  describe('deleteExpired', () => {
    it('deletes only tokens whose expiry has passed', async () => {
      await tokenRepository.deleteExpired()

      const sql = query.firstCall.args[0]
      expect(sql).to.include('DELETE FROM revoked_tokens')
      expect(sql).to.match(/expires_at\s*<\s*NOW\(\)/)
    })
  })
})