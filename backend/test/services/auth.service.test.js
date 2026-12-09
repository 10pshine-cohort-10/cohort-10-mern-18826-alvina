const { expect } = require('chai')
const sinon = require('sinon')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const userRepository = require('../../src/repositories/user.repository')
const tokenRepository = require('../../src/repositories/token.repository')
const authService = require('../../src/services/auth.service')

// Jab promise fail ho to error wapas deta hai, taake hum uska status check kar saken
const getError = async (fn) => {
  try {
    await fn()
  } catch (err) {
    return err
  }
  return undefined
}

// Database se jaisa user aata hai (snake_case: created_at)
const dbUser = {
  id: 1,
  name: 'Alvina',
  email: 'alvina@test.com',
  created_at: new Date('2026-01-01T00:00:00Z'),
}

describe('auth.service', () => {
  // Har test ke baad saari nakli (stub) cheezein wapas asli kar do
  afterEach(() => {
    sinon.restore()
  })

  describe('registerUser', () => {
    it('hashes the password and returns the user with a token', async () => {
      // 1. Taiyari: nakli repository jo ek user "bana" de
      const create = sinon.stub(userRepository, 'create').resolves(dbUser)

      // 2. Kaam: asli service ko bulao
      const result = await authService.registerUser({
        name: 'Alvina',
        email: 'alvina@test.com',
        password: 'Secret123',
      })

      // 3. Check: database ko asli password nahi, hash gaya
      const saved = create.firstCall.args[0]
      expect(saved.passwordHash).to.not.equal('Secret123')
      expect(await bcrypt.compare('Secret123', saved.passwordHash)).to.equal(true)

      // Jawab mein user ki safe fields aur ek asli token
      expect(result.user).to.deep.equal({
        id: 1,
        name: 'Alvina',
        email: 'alvina@test.com',
        createdAt: dbUser.created_at,
      })
      const payload = jwt.verify(result.token, process.env.JWT_SECRET)
      expect(payload.sub).to.equal('1')
      expect(payload.jti).to.be.a('string')
    })

    it('never returns the password hash', async () => {
      sinon.stub(userRepository, 'create').resolves({ ...dbUser, password_hash: 'secret-hash' })

      const result = await authService.registerUser({
        name: 'Alvina',
        email: 'alvina@test.com',
        password: 'Secret123',
      })

      expect(result.user).to.not.have.property('password_hash')
    })

    it('throws 409 when the email is already registered', async () => {
      // Postgres ka "duplicate" error code 23505 hota hai
      sinon.stub(userRepository, 'create').rejects(Object.assign(new Error('duplicate'), { code: '23505' }))

      const error = await getError(() =>
        authService.registerUser({ name: 'Alvina', email: 'alvina@test.com', password: 'Secret123' })
      )

      expect(error.status).to.equal(409)
      expect(error.message).to.equal('Email already registered')
    })

    it('rethrows unexpected database errors', async () => {
      sinon.stub(userRepository, 'create').rejects(new Error('db down'))

      const error = await getError(() =>
        authService.registerUser({ name: 'Alvina', email: 'alvina@test.com', password: 'Secret123' })
      )

      expect(error.message).to.equal('db down')
      expect(error.status).to.equal(undefined) // AppError nahi, asli server error
    })
  })

  describe('loginUser', () => {
    let passwordHash

    before(async () => {
      // 4 rounds: tests tez rahein (asli code 10 use karta hai)
      passwordHash = await bcrypt.hash('Secret123', 4)
    })

    it('returns the user and a token for correct credentials', async () => {
      sinon.stub(userRepository, 'findbyEmail').resolves({ ...dbUser, password_hash: passwordHash })

      const result = await authService.loginUser({ email: 'alvina@test.com', password: 'Secret123' })

      expect(result.user.email).to.equal('alvina@test.com')
      expect(result.user).to.not.have.property('password_hash')
      expect(jwt.verify(result.token, process.env.JWT_SECRET).sub).to.equal('1')
    })

    it('throws 401 for a wrong password', async () => {
      sinon.stub(userRepository, 'findbyEmail').resolves({ ...dbUser, password_hash: passwordHash })

      const error = await getError(() =>
        authService.loginUser({ email: 'alvina@test.com', password: 'Wrong12345' })
      )

      expect(error.status).to.equal(401)
      expect(error.message).to.equal('Invalid email or password')
    })

    it('throws the same 401 message when the email does not exist', async () => {
      sinon.stub(userRepository, 'findbyEmail').resolves(null)

      const error = await getError(() =>
        authService.loginUser({ email: 'nobody@test.com', password: 'Secret123' })
      )

      // Ek hi message, taake hacker ko pata na chale email register hai ya nahi
      expect(error.status).to.equal(401)
      expect(error.message).to.equal('Invalid email or password')
    })
  })

  describe('getUser', () => {
    it('returns the public user fields', async () => {
      sinon.stub(userRepository, 'findbyId').resolves(dbUser)

      const user = await authService.getUser(1)

      expect(user).to.deep.equal({
        id: 1,
        name: 'Alvina',
        email: 'alvina@test.com',
        createdAt: dbUser.created_at,
      })
    })

    it('throws 404 when the user does not exist', async () => {
      sinon.stub(userRepository, 'findbyId').resolves(null)

      const error = await getError(() => authService.getUser(99))

      expect(error.status).to.equal(404)
    })
  })

  describe('logoutUser', () => {
    it('revokes the token and then cleans up expired ones', async () => {
      const revoke = sinon.stub(tokenRepository, 'revoke').resolves()
      const deleteExpired = sinon.stub(tokenRepository, 'deleteExpired').resolves()
      const exp = 1893456000 // seconds (JWT ki expiry seconds mein hoti hai)

      await authService.logoutUser({ jti: 'abc-123', exp })

      expect(revoke.calledOnce).to.equal(true)
      expect(revoke.firstCall.args[0].jti).to.equal('abc-123')
      // Service seconds ko Date mein badalti hai
      expect(revoke.firstCall.args[0].expiresAt.getTime()).to.equal(exp * 1000)
      expect(deleteExpired.calledAfter(revoke)).to.equal(true)
    })

    it('fails when revoking the token fails', async () => {
      sinon.stub(tokenRepository, 'revoke').rejects(new Error('db down'))
      const deleteExpired = sinon.stub(tokenRepository, 'deleteExpired').resolves()

      const error = await getError(() => authService.logoutUser({ jti: 'abc-123', exp: 1893456000 }))

      expect(error.message).to.equal('db down')
      expect(deleteExpired.called).to.equal(false)
    })

    it('still succeeds when only the cleanup fails', async () => {
      sinon.stub(tokenRepository, 'revoke').resolves()
      sinon.stub(tokenRepository, 'deleteExpired').rejects(new Error('cleanup failed'))

      const error = await getError(() => authService.logoutUser({ jti: 'abc-123', exp: 1893456000 }))

      expect(error).to.equal(undefined)
    })
  })
})