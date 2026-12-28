import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import AuthProvider from '../../src/context/authContext.jsx'
import { useAuth } from '../../src/hooks/useAuth'
import { request } from '../../src/api/client'
import { json, pendingFetch, user } from '../helpers'

// Chhota sa component jo AuthProvider ki haalat dikhata hai aur uske buttons dabane deta hai
function Probe() {
  const { user: current, loading, sessionError, signIn, signUp, signOut, retrySession } = useAuth()
  const [error, setError] = useState('')
  const report = (promise) => promise.catch((err) => setError(err.message))

  return (
    <div>
      <p data-testid="state">{loading ? 'loading' : current ? `user:${current.name}` : 'anonymous'}</p>
      {sessionError && <p role="alert">{sessionError}</p>}
      {error && <p data-testid="action-error">{error}</p>}
      <button onClick={() => report(signIn({ email: 'a@b.co', password: 'x' }))}>sign in</button>
      <button onClick={() => report(signUp({ name: 'A', email: 'a@b.co', password: 'x' }))}>sign up</button>
      <button onClick={() => report(signOut())}>sign out</button>
      <button onClick={() => retrySession()}>retry</button>
    </div>
  )
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  )

const state = () => screen.getByTestId('state')

describe('AuthProvider', () => {
  describe('starting up', () => {
    it('is anonymous (and not loading) when there is no saved token', async () => {
      global.fetch = jest.fn()
      renderProvider()

      expect(state()).toHaveTextContent('anonymous')
      await waitFor(() => expect(state()).not.toHaveTextContent('loading'))
      expect(fetch).not.toHaveBeenCalled()
    })

    it('restores the session from a saved token', async () => {
      localStorage.setItem('token', 'saved')
      global.fetch = jest.fn(() => json(200, { user }))
      renderProvider()

      expect(state()).toHaveTextContent('loading')
      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer saved')
    })

    it('removes the token when the server says it is no longer valid (401)', async () => {
      localStorage.setItem('token', 'old')
      global.fetch = jest.fn(() => json(401, { message: 'Invalid or expired token' }))
      renderProvider()

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBeNull()
    })

    it('also removes the token on a 403', async () => {
      localStorage.setItem('token', 'old')
      global.fetch = jest.fn(() => json(403, { message: 'Forbidden' }))
      renderProvider()

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBeNull()
    })

    it('keeps the token on a server error and offers a retry', async () => {
      localStorage.setItem('token', 'saved')
      global.fetch = jest.fn(() => json(500, { message: 'Internal server error' }))
      renderProvider()

      expect(await screen.findByRole('alert')).toHaveTextContent('We could not restore your session')
      expect(localStorage.getItem('token')).toBe('saved')

      global.fetch = jest.fn(() => json(200, { user }))
      await userEvent.setup().click(screen.getByRole('button', { name: 'retry' }))

      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('keeps the token when the network is down', async () => {
      localStorage.setItem('token', 'saved')
      global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')))
      renderProvider()

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBe('saved')
    })
  })

  describe('a token that changes while restoring', () => {
    it('ignores a late 401 for an old token and checks the newer token instead', async () => {
      localStorage.setItem('token', 'A')
      const first = pendingFetch()
      global.fetch = jest.fn().mockImplementationOnce(() => first.promise).mockImplementation(() => json(200, { user }))
      renderProvider()
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))

      localStorage.setItem('token', 'B') // dusre tab mein naya login
      first.finish(401, { message: 'expired' })

      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBe('B')
      expect(fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer B')
    })

    it('does not apply a late profile that belongs to an old token', async () => {
      localStorage.setItem('token', 'A')
      const first = pendingFetch()
      const other = { ...user, name: 'Someone Else' }
      global.fetch = jest.fn().mockImplementationOnce(() => first.promise).mockImplementation(() => json(200, { user: other }))
      renderProvider()
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))

      localStorage.setItem('token', 'B')
      first.finish(200, { user })

      expect(await screen.findByText('user:Someone Else')).toBeInTheDocument()
      expect(screen.queryByText('user:Alvina')).not.toBeInTheDocument()
    })

    it('does not show an error for a stale 500 when the newer token is fine', async () => {
      localStorage.setItem('token', 'A')
      const first = pendingFetch()
      global.fetch = jest.fn().mockImplementationOnce(() => first.promise).mockImplementation(() => json(200, { user }))
      renderProvider()
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))

      localStorage.setItem('token', 'B')
      first.finish(500, { message: 'Internal server error' })

      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('does not start again when the token was removed meanwhile', async () => {
      localStorage.setItem('token', 'A')
      const first = pendingFetch()
      global.fetch = jest.fn(() => first.promise)
      renderProvider()
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))

      localStorage.removeItem('token') // dusre tab mein logout
      first.finish(200, { user })

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(fetch).toHaveBeenCalledTimes(1)
    })
  })

  describe('signIn and signUp', () => {
    it('signIn saves the token and sets the user', async () => {
      global.fetch = jest.fn(() => json(200, { user, token: 'new-token' }))
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign in' }))

      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBe('new-token')
    })

    it('signIn passes a wrong-password error on and stays anonymous', async () => {
      global.fetch = jest.fn(() => json(401, { message: 'Invalid email or password' }))
      jest.spyOn(console, 'error').mockImplementation(() => {})
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign in' }))

      expect(await screen.findByTestId('action-error')).toHaveTextContent('Invalid email or password')
      expect(state()).toHaveTextContent('anonymous')
      expect(localStorage.getItem('token')).toBeNull()
    })

    it('signIn fails when the token cannot be saved', async () => {
      global.fetch = jest.fn(() => json(200, { user, token: 'new-token' }))
      jest.spyOn(console, 'error').mockImplementation(() => {})
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked')
      })
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign in' }))

      expect(await screen.findByTestId('action-error')).toHaveTextContent('Could not save your session')
      expect(state()).toHaveTextContent('anonymous')
    })

    it('signUp saves the token from the data field and sets the user', async () => {
      global.fetch = jest.fn(() => json(201, { success: true, message: 'ok', data: { user, token: 'reg-token' } }))
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign up' }))

      expect(await screen.findByText('user:Alvina')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBe('reg-token')
    })

    it('signUp passes an error on', async () => {
      global.fetch = jest.fn(() => json(409, { message: 'Email already registered' }))
      jest.spyOn(console, 'error').mockImplementation(() => {})
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign up' }))

      expect(await screen.findByTestId('action-error')).toHaveTextContent('Email already registered')
    })

    it('signUp fails when the token cannot be saved', async () => {
      global.fetch = jest.fn(() => json(201, { data: { user, token: 'reg-token' } }))
      jest.spyOn(console, 'error').mockImplementation(() => {})
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked')
      })
      renderProvider()

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign up' }))

      expect(await screen.findByTestId('action-error')).toHaveTextContent('Could not save your session')
    })
  })

  describe('signOut', () => {
    it('clears the session at once and still tells the server, using the token', async () => {
      localStorage.setItem('token', 'saved')
      global.fetch = jest.fn((url) => (url.endsWith('/auth/me') ? json(200, { user }) : json(200, { message: 'ok' })))
      renderProvider()
      await screen.findByText('user:Alvina')

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign out' }))

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBeNull()
      const logoutCall = fetch.mock.calls.find(([url]) => url.endsWith('/auth/logout'))
      expect(logoutCall[1].headers.Authorization).toBe('Bearer saved')
    })

    it('still logs out locally when the server request fails', async () => {
      localStorage.setItem('token', 'saved')
      jest.spyOn(console, 'error').mockImplementation(() => {})
      jest.spyOn(console, 'warn').mockImplementation(() => {})
      global.fetch = jest.fn((url) => (url.endsWith('/auth/me') ? json(200, { user }) : json(500, { message: 'down' })))
      renderProvider()
      await screen.findByText('user:Alvina')

      await userEvent.setup().click(screen.getByRole('button', { name: 'sign out' }))

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBeNull()
    })

    it('does not wait forever when the server never answers (3 seconds at most)', async () => {
      global.fetch = jest.fn(() => new Promise(() => {}))
      let finished = false
      function Waiter() {
        const { signOut } = useAuth()
        return (
          <button
            onClick={async () => {
              await signOut()
              finished = true
            }}
          >
            wait for sign out
          </button>
        )
      }
      render(
        <AuthProvider>
          <Probe />
          <Waiter />
        </AuthProvider>
      )
      localStorage.setItem('token', 'saved')

      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })

      await user.click(screen.getByRole('button', { name: 'wait for sign out' }))

      expect(state()).toHaveTextContent('anonymous') // pehle hi local logout
      expect(localStorage.getItem('token')).toBeNull()
      expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer saved')
      act(() => jest.advanceTimersByTime(2999))
      expect(finished).toBe(false)
      await act(async () => {
        jest.advanceTimersByTime(1)
        await Promise.resolve()
      })
      expect(finished).toBe(true)
      jest.useRealTimers()
    }, 15000)
  })

  describe('expired token during use', () => {
    it('logs the user out when an authenticated request gets a 401', async () => {
      localStorage.setItem('token', 'saved')
      global.fetch = jest.fn(() => json(200, { user }))
      function Caller() {
        return <button onClick={() => request('/notes', { auth: true }).catch(() => {})}>check again</button>
      }
      render(
        <AuthProvider>
          <Probe />
          <Caller />
        </AuthProvider>
      )
      await screen.findByText('user:Alvina')

      global.fetch = jest.fn(() => json(401, { message: 'Invalid or expired token' }))
      await act(async () => {
        await userEvent.setup().click(screen.getByRole('button', { name: 'check again' }))
      })

      expect(await screen.findByText('anonymous')).toBeInTheDocument()
      expect(localStorage.getItem('token')).toBeNull()
    })
  })
})
