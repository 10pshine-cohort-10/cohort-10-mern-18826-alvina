const { expect } = require('chai')
const sinon = require('sinon')
const jwt = require('jsonwebtoken')

const tokenRepository = require('../../src/repositories/token.repository')
const { authenticate } = require('../../src/middlewares/auth.middleware')

const SECRET = process.env.JWT_SECRET

// Asli jaisa token banata hai (test mein hum khud "login" kar lete hain)
const makeToken = (options = {}, secret = SECRET, payload = { sub: '4' }) =>
  jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: '1h', jwtid: 'jti-1', ...options })

const makeReq = (authorization) => ({ headers: authorization ? { authorization } : {} })

describe('auth.middleware authenticate', () => {
  let next
  let isRevoked

  beforeEach(() => {
    next = sinon.stub()
    isRevoked = sinon.stub(tokenRepository, 'isRevoked').resolves(false)
  })

  afterEach(() => {
    sinon.restore()
  })

  // next(error) ka error nikalta hai
  const nextError = () => next.firstCall.args[0]

  it('rejects a request without an Authorization header', async () => {
    await authenticate(makeReq(), {}, next)

    expect(nextError().status).to.equal(401)
    expect(nextError().message).to.equal('Authentication required')
  })

  it('rejects a header that is not a Bearer token', async () => {
    await authenticate(makeReq('Basic abc123'), {}, next)

    expect(nextError().status).to.equal(401)
    expect(nextError().message).to.equal('Authentication required')
  })

  it('rejects "Bearer" with no token after it', async () => {
    await authenticate(makeReq('Bearer'), {}, next)

    expect(nextError().status).to.equal(401)
  })

  it('returns a 500 error when JWT_SECRET is not configured', async () => {
    delete process.env.JWT_SECRET
    try {
      await authenticate(makeReq(`Bearer ${makeToken()}`), {}, next)
    } finally {
      process.env.JWT_SECRET = SECRET // dusre tests ke liye wapas
    }

    expect(nextError().status).to.equal(500)
  })

  it('rejects a token that is not a valid JWT', async () => {
    await authenticate(makeReq('Bearer abc.def.ghi'), {}, next)

    expect(nextError().status).to.equal(401)
    expect(nextError().message).to.equal('Invalid or expired token')
  })

  it('rejects an expired token', async () => {
    const expired = makeToken({ expiresIn: -10 })

    await authenticate(makeReq(`Bearer ${expired}`), {}, next)

    expect(nextError().status).to.equal(401)
  })

  it('rejects a token signed with a different secret', async () => {
    const forged = makeToken({}, 'some-other-secret')

    await authenticate(makeReq(`Bearer ${forged}`), {}, next)

    expect(nextError().status).to.equal(401)
  })

  it('rejects a token signed with a different algorithm', async () => {
    const hs512 = makeToken({ algorithm: 'HS512' })

    await authenticate(makeReq(`Bearer ${hs512}`), {}, next)

    expect(nextError().status).to.equal(401)
  })

  it('rejects a token that has no jti', async () => {
    const noJti = jwt.sign({ sub: '4' }, SECRET, { algorithm: 'HS256', expiresIn: '1h' })

    await authenticate(makeReq(`Bearer ${noJti}`), {}, next)

    expect(nextError().status).to.equal(401)
  })

  it('rejects a token that was revoked by logout', async () => {
    isRevoked.resolves(true)

    await authenticate(makeReq(`Bearer ${makeToken()}`), {}, next)

    expect(isRevoked.calledWith('jti-1')).to.equal(true)
    expect(nextError().status).to.equal(401)
    expect(nextError().message).to.equal('Invalid or expired token')
  })

  it('accepts a valid token and puts the user info on the request', async () => {
    const req = makeReq(`Bearer ${makeToken()}`)

    await authenticate(req, {}, next)

    expect(next.calledOnce).to.equal(true)
    expect(next.firstCall.args).to.have.length(0) // next() bina error ke
    expect(req.userId).to.equal('4')
    expect(req.tokenJti).to.equal('jti-1')
    expect(req.tokenExp).to.be.a('number')
  })

  it('passes a database failure on as a server error, not as a 401', async () => {
    isRevoked.rejects(new Error('db down'))

    await authenticate(makeReq(`Bearer ${makeToken()}`), {}, next)

    expect(nextError().message).to.equal('db down')
    expect(nextError().status).to.equal(undefined)
  })
})