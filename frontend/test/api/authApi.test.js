import { getProfile, login, logout, register } from '../../src/api/authApi'
import { setToken } from '../../src/api/client'
import { json } from '../helpers'

const user = { id: 1, name: 'Alvina' }

describe('authApi', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('register posts the details and returns { user, token } from the data field', async () => {
    global.fetch = jest.fn(() => json(201, { success: true, message: 'ok', data: { user, token: 'tok' } }))

    const result = await register({ name: 'Alvina', email: 'a@b.co', password: 'Secret123' })

    expect(result).toEqual({ user, token: 'tok' })
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('http://localhost:5000/auth/register')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ name: 'Alvina', email: 'a@b.co', password: 'Secret123' })
  })

  it('login posts the credentials and returns { user, token } as sent', async () => {
    global.fetch = jest.fn(() => json(200, { user, token: 'tok' }))

    const result = await login({ email: 'a@b.co', password: 'x' })

    expect(result).toEqual({ user, token: 'tok' })
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:5000/auth/login')
  })

  it('logout posts with the saved token', async () => {
    setToken('tok')
    global.fetch = jest.fn(() => json(200, { message: 'ok' }))

    await logout()

    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('http://localhost:5000/auth/logout')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer tok')
  })

  it('getProfile returns the user with the saved token', async () => {
    setToken('tok')
    global.fetch = jest.fn(() => json(200, { user }))

    expect(await getProfile()).toEqual(user)
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer tok')
  })

  it.each([
    ['register', () => register({}), 400],
    ['login', () => login({}), 401],
    ['logout', () => logout(), 500],
    ['getProfile', () => getProfile(), 401],
  ])('%s logs the failure and passes the error on', async (name, call, status) => {
    global.fetch = jest.fn(() => json(status, { message: 'nope' }))

    const error = await call().catch((e) => e)

    expect(error.message).toBe('nope')
    expect(error.status).toBe(status)
    expect(console.error).toHaveBeenCalled()
  })

  it('register passes a server error on', async () => {
    global.fetch = jest.fn(() => json(409, { message: 'Email already registered' }))

    const error = await register({}).catch((e) => e)

    expect(error.message).toBe('Email already registered')
    expect(error.status).toBe(409)
  })
})
