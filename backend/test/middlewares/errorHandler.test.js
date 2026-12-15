const { expect } = require('chai')
const sinon = require('sinon')

const logger = require('../../src/config/logger')
const { AppError, notFound, errorHandler } = require('../../src/middlewares/errorHandler')

// Nakli res: status() aur json() ko pakad leta hai
const mockRes = () => {
  const res = { headersSent: false }
  res.status = sinon.stub().returns(res)
  res.json = sinon.stub().returns(res)
  return res
}

const req = { method: 'GET', originalUrl: '/notes/1' }

describe('errorHandler middleware', () => {
  let res
  let next
  let warn
  let error

  beforeEach(() => {
    res = mockRes()
    next = sinon.stub()
    warn = sinon.stub(logger, 'warn')
    error = sinon.stub(logger, 'error')
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('AppError', () => {
    it('stores the status and details', () => {
      const err = new AppError('Bad', 400, ['a', 'b'])

      expect(err).to.be.instanceOf(Error)
      expect(err.message).to.equal('Bad')
      expect(err.status).to.equal(400)
      expect(err.details).to.deep.equal(['a', 'b'])
    })

    it('defaults to status 500 and no details', () => {
      const err = new AppError('Oops')

      expect(err.status).to.equal(500)
      expect(err.details).to.equal(null)
    })
  })

  describe('notFound', () => {
    it('answers 404 with the method and url', () => {
      notFound({ method: 'GET', originalUrl: '/nope' }, res)

      expect(res.status.calledWith(404)).to.equal(true)
      expect(res.json.firstCall.args[0].message).to.include('GET /nope')
    })
  })

  describe('errorHandler', () => {
    it('hands over to Express if the response was already sent', () => {
      res.headersSent = true
      const err = new Error('late')

      errorHandler(err, req, res, next)

      expect(next.calledWith(err)).to.equal(true)
      expect(res.status.called).to.equal(false)
    })

    it('returns the message and validation details for a 4xx error', () => {
      errorHandler(new AppError('Validation failed', 400, ['Title is required']), req, res, next)

      expect(res.status.calledWith(400)).to.equal(true)
      expect(res.json.firstCall.args[0]).to.deep.equal({
        message: 'Validation failed',
        errors: ['Title is required'],
      })
    })

    it('leaves out "errors" when there are no details', () => {
      errorHandler(new AppError('Note not found', 404), req, res, next)

      expect(res.status.calledWith(404)).to.equal(true)
      expect(res.json.firstCall.args[0]).to.deep.equal({ message: 'Note not found' })
    })

    it('hides the real message of a server error', () => {
      errorHandler(new Error('password=secret leaked in message'), req, res, next)

      expect(res.status.calledWith(500)).to.equal(true)
      expect(res.json.firstCall.args[0]).to.deep.equal({ message: 'Internal server error' })
    })

    it('treats an error without a status as a 500', () => {
      errorHandler(new Error('boom'), req, res, next)

      expect(res.status.calledWith(500)).to.equal(true)
    })

    it('answers 400 for malformed JSON', () => {
      const err = Object.assign(new Error('Unexpected token'), { type: 'entity.parse.failed' })

      errorHandler(err, req, res, next)

      expect(res.status.calledWith(400)).to.equal(true)
      expect(res.json.firstCall.args[0].message).to.equal('Invalid JSON payload')
    })

    it('answers 400 for a database duplicate error', () => {
      const err = Object.assign(new Error('duplicate key'), { code: '23505' })

      errorHandler(err, req, res, next)

      expect(res.status.calledWith(400)).to.equal(true)
      expect(res.json.firstCall.args[0].message).to.equal('Duplicate entry')
    })

    it('logs a server error with logger.error', () => {
      const err = new Error('boom')

      errorHandler(err, req, res, next)

      expect(error.calledOnce).to.equal(true)
      expect(error.firstCall.args[0].err).to.equal(err)
      expect(warn.called).to.equal(false)
    })

    it('logs a client error with logger.warn only', () => {
      errorHandler(new AppError('Bad', 400), req, res, next)

      expect(warn.calledOnce).to.equal(true)
      expect(error.called).to.equal(false)
    })
  })
})