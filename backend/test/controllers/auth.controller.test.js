const { expect } = require('chai')
const sinon = require('sinon')

const authService = require('../../src/services/auth.service')
const { AppError } = require('../../src/middlewares/errorHandler')
const authController = require('../../src/controllers/auth.controller')

const mockRes = () => {
  const res = {}
  res.status = sinon.stub().returns(res)
  res.json = sinon.stub().returns(res)
  return res
}

const authResult = { user: { id: 1, name: 'Alvina', email: 'a@test.com' }, token: 'tok' }

describe('auth.controller', () => {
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

  describe('registerUser', () => {
    it('answers 201 with the user and token', async () => {
      const register = sinon.stub(authService, 'registerUser').resolves(authResult)
      const req = { body: { name: '  Alvina  ', email: 'A@Test.COM', password: 'Secret123' } }

      await authController.registerUser(req, res, next)

      // Controller naam trim karta hai aur email chhota (lowercase) karta hai
      expect(register.firstCall.args[0]).to.deep.equal({
        name: 'Alvina',
        email: 'a@test.com',
        password: 'Secret123',
      })
      expect(res.status.calledWith(201)).to.equal(true)
      expect(res.json.firstCall.args[0]).to.deep.equal({
        success: true,
        message: 'User registered successfully',
        data: authResult,
      })
      expect(next.called).to.equal(false)
    })

    it('rejects invalid input with a 400 and never calls the service', async () => {
      const register = sinon.stub(authService, 'registerUser')
      const req = { body: { name: 'A', email: 'not-an-email', password: '123' } }

      await authController.registerUser(req, res, next)

      expect(register.called).to.equal(false)
      expect(nextError().status).to.equal(400)
      expect(nextError().details).to.include.members([
        'Name must be 2 to 100 characters',
        'Invalid email address',
        'Password must be at least 8 characters',
      ])
    })

    it('rejects a password longer than 72 bytes (even if it has fewer than 72 characters)', async () => {
      sinon.stub(authService, 'registerUser')
      // 'é' 2 bytes ka hota hai: 40 characters = 80 bytes
      const req = { body: { name: 'Alvina', email: 'a@test.com', password: 'é'.repeat(40) } }

      await authController.registerUser(req, res, next)

      expect(nextError().status).to.equal(400)
      expect(nextError().details).to.include('Password must be at most 72 bytes')
    })

    it('rejects a missing body', async () => {
      await authController.registerUser({ body: undefined }, res, next)

      expect(nextError().status).to.equal(400)
    })

    it('passes a service error (e.g. 409) on to next', async () => {
      sinon.stub(authService, 'registerUser').rejects(new AppError('Email already registered', 409))
      const req = { body: { name: 'Alvina', email: 'a@test.com', password: 'Secret123' } }

      await authController.registerUser(req, res, next)

      expect(nextError().status).to.equal(409)
      expect(res.status.called).to.equal(false)
    })
  })

  describe('loginUser', () => {
    it('answers 200 with the service result', async () => {
      const login = sinon.stub(authService, 'loginUser').resolves(authResult)
      const req = { body: { email: 'A@Test.com', password: 'Secret123' } }

      await authController.loginUser(req, res, next)

      expect(login.firstCall.args[0]).to.deep.equal({ email: 'a@test.com', password: 'Secret123' })
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.calledWith(authResult)).to.equal(true)
    })

    it('rejects an empty password', async () => {
      sinon.stub(authService, 'loginUser')

      await authController.loginUser({ body: { email: 'a@test.com', password: '' } }, res, next)

      expect(nextError().status).to.equal(400)
      expect(nextError().details).to.include('Password is required')
    })

    it('does not apply the 8 character rule at login', async () => {
      // Purane chhote password wale user bhi login kar saken
      const login = sinon.stub(authService, 'loginUser').resolves(authResult)

      await authController.loginUser({ body: { email: 'a@test.com', password: 'abc' } }, res, next)

      expect(login.calledOnce).to.equal(true)
    })

    it('rejects an invalid email', async () => {
      sinon.stub(authService, 'loginUser')

      await authController.loginUser({ body: { email: 'nope', password: 'x' } }, res, next)

      expect(nextError().status).to.equal(400)
    })

    it('passes a 401 from the service on to next', async () => {
      sinon.stub(authService, 'loginUser').rejects(new AppError('Invalid email or password', 401))

      await authController.loginUser({ body: { email: 'a@test.com', password: 'x' } }, res, next)

      expect(nextError().status).to.equal(401)
    })
  })

  describe('logoutUser', () => {
    it('revokes the current token and answers 200', async () => {
      const logout = sinon.stub(authService, 'logoutUser').resolves()
      const req = { userId: '4', tokenJti: 'jti-1', tokenExp: 1893456000 }

      await authController.logoutUser(req, res, next)

      expect(logout.firstCall.args[0]).to.deep.equal({ jti: 'jti-1', exp: 1893456000 })
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.firstCall.args[0].message).to.equal('User logged out successfully')
    })

    it('passes a failure on to next', async () => {
      sinon.stub(authService, 'logoutUser').rejects(new Error('db down'))

      await authController.logoutUser({ userId: '4', tokenJti: 'j', tokenExp: 1 }, res, next)

      expect(nextError().message).to.equal('db down')
    })
  })

  describe('getUser', () => {
    it('answers 200 with the logged-in user', async () => {
      const user = { id: 4, name: 'Alvina' }
      const getUser = sinon.stub(authService, 'getUser').resolves(user)

      await authController.getUser({ userId: '4' }, res, next)

      expect(getUser.calledWith('4')).to.equal(true)
      expect(res.status.calledWith(200)).to.equal(true)
      expect(res.json.firstCall.args[0]).to.deep.equal({ user })
    })

    it('passes a 404 on to next', async () => {
      sinon.stub(authService, 'getUser').rejects(new AppError('user not found', 404))

      await authController.getUser({ userId: '99' }, res, next)

      expect(nextError().status).to.equal(404)
    })
  })
})