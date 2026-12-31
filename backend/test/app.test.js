const { expect } = require('chai')
const sinon = require('sinon')
const request = require('supertest')
const jwt = require('jsonwebtoken')

const app = require('../src/app')
const tokenRepository = require('../src/repositories/token.repository')
const authService = require('../src/services/auth.service')
const noteService = require('../src/services/note.service')

// Yeh tests poori app ko HTTP ke zariye chalate hain (routes + middleware + controllers ek saath).
// Sirf neeche ki layers (services, repository) nakli hain, database nahi chalta.

const makeToken = () =>
  jwt.sign({ sub: '4' }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
    jwtid: 'jti-1',
  })

describe('app (routes, middleware order and wiring)', () => {
  let isRevoked

  beforeEach(() => {
    // Zyadatar tests mein token revoke nahi hua
    isRevoked = sinon.stub(tokenRepository, 'isRevoked').resolves(false)
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('general', () => {
    it('GET / answers that the server is running', async () => {
      const res = await request(app).get('/')

      expect(res.status).to.equal(200)
      expect(res.body).to.deep.equal({ success: true, message: 'server is running' })
    })

    it('answers 404 with JSON for an unknown route', async () => {
      const res = await request(app).get('/does-not-exist')

      expect(res.status).to.equal(404)
      expect(res.body.message).to.include('/does-not-exist')
    })

    it('answers 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/auth/login')
        .set('Content-Type', 'application/json')
        .send('{bad json')

      expect(res.status).to.equal(400)
      expect(res.body.message).to.equal('Invalid JSON payload')
    })

    for (const origin of ['http://localhost:5173', 'http://localhost:4173']) {
      it(`allows cross-origin requests from ${origin}`, async () => {
        const res = await request(app).get('/').set('Origin', origin)

        expect(res.headers['access-control-allow-origin']).to.equal(origin)
      })
    }
  })

  describe('/auth routes', () => {
    it('POST /auth/register rejects invalid input with validation errors', async () => {
      const res = await request(app).post('/auth/register').send({ name: 'A', email: 'bad', password: '1' })

      expect(res.status).to.equal(400)
      expect(res.body.message).to.equal('Validation failed')
      expect(res.body.errors).to.be.an('array').that.is.not.empty
    })

    it('POST /auth/register answers 201 for valid input', async () => {
      sinon.stub(authService, 'registerUser').resolves({ user: { id: 1 }, token: 'tok' })

      const res = await request(app)
        .post('/auth/register')
        .send({ name: 'Alvina', email: 'a@test.com', password: 'Secret123' })

      expect(res.status).to.equal(201)
      expect(res.body.data.token).to.equal('tok')
    })

    it('POST /auth/login answers 200 for valid input', async () => {
      sinon.stub(authService, 'loginUser').resolves({ user: { id: 1 }, token: 'tok' })

      const res = await request(app).post('/auth/login').send({ email: 'a@test.com', password: 'Secret123' })

      expect(res.status).to.equal(200)
      expect(res.body.token).to.equal('tok')
    })

    it('POST /auth/logout needs a token', async () => {
      const res = await request(app).post('/auth/logout')

      expect(res.status).to.equal(401)
    })

    it('POST /auth/logout works with a valid token', async () => {
      const logout = sinon.stub(authService, 'logoutUser').resolves()

      const res = await request(app).post('/auth/logout').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(200)
      expect(logout.firstCall.args[0].jti).to.equal('jti-1')
    })

    it('GET /auth/me returns the logged-in user', async () => {
      sinon.stub(authService, 'getUser').resolves({ id: 4, name: 'Alvina' })

      const res = await request(app).get('/auth/me').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(200)
      expect(res.body.user.id).to.equal(4)
    })

    it('GET /auth/me rejects a revoked token', async () => {
      isRevoked.resolves(true)

      const res = await request(app).get('/auth/me').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(401)
    })
  })

  describe('/notes routes', () => {
    it('are all protected: no token means 401', async () => {
      const calls = [
        request(app).get('/notes'),
        request(app).post('/notes').send({ title: 'x' }),
        request(app).get('/notes/1'),
        request(app).put('/notes/1').send({ title: 'x' }),
        request(app).delete('/notes/1'),
      ]

      const responses = await Promise.all(calls)

      responses.forEach((res) => expect(res.status).to.equal(401))
    })

    it('GET /notes lists the notes of the logged-in user', async () => {
      const getNotes = sinon.stub(noteService, 'getNotes').resolves([{ id: 1 }])

      const res = await request(app).get('/notes?limit=5').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(200)
      expect(res.body.notes).to.deep.equal([{ id: 1 }])
      expect(getNotes.firstCall.args).to.deep.equal(['4', { limit: 5, offset: 0 }])
    })

    it('POST /notes creates a note', async () => {
      sinon.stub(noteService, 'createNote').resolves({ id: 9, title: 'Hello' })

      const res = await request(app)
        .post('/notes')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ title: 'Hello', content: '<p>Hi</p>' })

      expect(res.status).to.equal(201)
      expect(res.body.note.id).to.equal(9)
    })

    it('GET /notes/:id returns one note', async () => {
      sinon.stub(noteService, 'getNoteById').resolves({ id: 5 })

      const res = await request(app).get('/notes/5').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(200)
      expect(res.body.note.id).to.equal(5)
    })

    it('PUT /notes/:id updates a note', async () => {
      sinon.stub(noteService, 'updateNote').resolves({ id: 5, title: 'Edited' })

      const res = await request(app)
        .put('/notes/5')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ title: 'Edited', content: '<p>x</p>' })

      expect(res.status).to.equal(200)
      expect(res.body.note.title).to.equal('Edited')
    })

    it('PUT /notes/:id rejects an invalid id', async () => {
      const res = await request(app)
        .put('/notes/abc')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ title: 'x' })

      expect(res.status).to.equal(400)
    })

    it('DELETE /notes/:id deletes a note', async () => {
      const remove = sinon.stub(noteService, 'deleteNote').resolves()

      const res = await request(app).delete('/notes/5').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(200)
      expect(remove.firstCall.args).to.deep.equal(['4', 5])
    })

    it('hides the details of an unexpected server error', async () => {
      sinon.stub(noteService, 'getNotes').rejects(new Error('password=secret leaked'))

      const res = await request(app).get('/notes').set('Authorization', `Bearer ${makeToken()}`)

      expect(res.status).to.equal(500)
      expect(res.body).to.deep.equal({ message: 'Internal server error' })
    })
  })
})