import { ApiError, clearToken, getToken, request, setToken, setUnAuthorizeHandler } from '../../src/api/client'
import { json, pendingFetch } from '../helpers'

describe('token storage', () => {
  it('saves, reads and removes the token', () => {
    expect(getToken()).toBeNull()
    expect(setToken('abc')).toBe(true)
    expect(getToken()).toBe('abc')
    clearToken()
    expect(getToken()).toBeNull()
  })

  it('returns false when the browser blocks saving', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(setToken('abc')).toBe(false)
  })

  it('returns null when reading is blocked', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(getToken()).toBeNull()
  })

  it('does not fail when removing is blocked', () => {
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() => clearToken()).not.toThrow()
  })
})

describe('ApiError', () => {
  it('keeps the status and the list of errors', () => {
    const error = new ApiError('Validation failed', 400, ['a', 'b'])

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ApiError')
    expect(error.message).toBe('Validation failed')
    expect(error.status).toBe(400)
    expect(error.errors).toEqual(['a', 'b'])
  })

  it('has an empty list of errors by default', () => {
    expect(new ApiError('x', 500).errors).toEqual([])
  })
})

describe('request', () => {
  afterEach(() => setUnAuthorizeHandler(null))

  it('calls the backend and returns the JSON', async () => {
    global.fetch = jest.fn(() => json(200, { hello: 'world' }))

    const data = await request('/ping')

    expect(data).toEqual({ hello: 'world' })
    expect(fetch).toHaveBeenCalledWith('http://localhost:5000/ping', expect.objectContaining({ method: 'GET' }))
  })

  it('sends the body as JSON', async () => {
    global.fetch = jest.fn(() => json(201, {}))

    await request('/notes', { method: 'POST', body: { title: 'x' } })

    const [, options] = fetch.mock.calls[0]
    expect(options.method).toBe('POST')
    expect(options.body).toBe('{"title":"x"}')
    expect(options.headers['Content-Type']).toBe('application/json')
  })

  it('adds the token only when auth is true', async () => {
    setToken('secret-token')
    global.fetch = jest.fn(() => json(200, {}))

    await request('/auth/me', { auth: true })
    await request('/auth/login', { method: 'POST', body: {} })

    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer secret-token')
    expect(fetch.mock.calls[1][1].headers.Authorization).toBeUndefined()
  })

  it('sends no Authorization header when there is no saved token', async () => {
    global.fetch = jest.fn(() => json(200, {}))

    await request('/auth/me', { auth: true })

    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('turns an error reply into an ApiError with the message, status and error list', async () => {
    global.fetch = jest.fn(() => json(400, { message: 'Validation failed', errors: ['Title is required'] }))

    await expect(request('/notes', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Validation failed',
      status: 400,
      errors: ['Title is required'],
    })
  })

  it('uses an empty list when the backend sends no errors', async () => {
    global.fetch = jest.fn(() => json(401, { message: 'Invalid email or password' }))

    await expect(request('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Invalid email or password',
      status: 401,
      errors: [],
    })
  })

  it('uses a general message when the error reply is not JSON', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: false, status: 502, json: () => Promise.reject(new Error('not json')) })
    )

    await expect(request('/anything')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Something went wrong',
      status: 502,
    })
  })

  it('turns a network failure into a friendly ApiError with status 0', async () => {
    global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')))

    await expect(request('/auth/me')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: expect.stringMatching(/Unable to contact the server/),
    })
  })

  describe('401 handling', () => {
    it('calls the handler for an authenticated request with the current token', async () => {
      const handler = jest.fn()
      setUnAuthorizeHandler(handler)
      setToken('current')
      global.fetch = jest.fn(() => json(401, { message: 'expired' }))

      await request('/auth/me', { auth: true }).catch(() => {})

      expect(handler).toHaveBeenCalledTimes(1)
    })

    it('does not call it for a wrong password on login', async () => {
      const handler = jest.fn()
      setUnAuthorizeHandler(handler)
      setToken('other-session')
      global.fetch = jest.fn(() => json(401, { message: 'Invalid email or password' }))

      await request('/auth/login', { method: 'POST', body: {} }).catch(() => {})

      expect(handler).not.toHaveBeenCalled()
      expect(getToken()).toBe('other-session')
    })

    it('does not call it when no token was sent', async () => {
      const handler = jest.fn()
      setUnAuthorizeHandler(handler)
      global.fetch = jest.fn(() => json(401, { message: 'Authentication required' }))

      await request('/auth/me', { auth: true }).catch(() => {})

      expect(handler).not.toHaveBeenCalled()
    })

    it('ignores a late 401 that belongs to an older session', async () => {
      const handler = jest.fn()
      setUnAuthorizeHandler(handler)
      setToken('old')
      const pending = pendingFetch()
      global.fetch = jest.fn(() => pending.promise)

      const call = request('/auth/me', { auth: true }).catch(() => {})
      setToken('fresh') // beech mein naya login ho gaya
      pending.finish(401, { message: 'expired' })
      await call

      expect(handler).not.toHaveBeenCalled()
    })

    it('does not call the handler for other errors such as 500', async () => {
      const handler = jest.fn()
      setUnAuthorizeHandler(handler)
      setToken('current')
      global.fetch = jest.fn(() => json(500, { message: 'Internal server error' }))

      await request('/auth/me', { auth: true }).catch(() => {})

      expect(handler).not.toHaveBeenCalled()
    })

    it('works when no handler is set', async () => {
      setToken('current')
      global.fetch = jest.fn(() => json(401, { message: 'expired' }))

      await expect(request('/auth/me', { auth: true })).rejects.toMatchObject({
        name: 'ApiError',
        message: 'expired',
        status: 401,
      })
    })
  })
})
