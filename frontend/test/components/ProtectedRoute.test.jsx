import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { GuestRoute, ProtectedRoute } from '../../src/components/ProtectedRoute'
import { useAuth } from '../../src/hooks/useAuth'

jest.mock('../../src/hooks/useAuth', () => ({ useAuth: jest.fn() }))

const renderProtected = (initialEntry = '/private') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/private" element={<ProtectedRoute><p>secret page</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>
  )

const renderGuest = (initialEntry = '/login', state) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: initialEntry, state }]}>
      <Routes>
        <Route path="/" element={<p>home page</p>} />
        <Route path="/notes" element={<p>notes page</p>} />
        <Route path="/login" element={<GuestRoute><p>login form</p></GuestRoute>} />
      </Routes>
    </MemoryRouter>
  )

describe('ProtectedRoute', () => {
  it('shows "Loading..." while the session is being checked', () => {
    useAuth.mockReturnValue({ user: null, loading: true })
    renderProtected()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(screen.queryByText('login page')).not.toBeInTheDocument()
  })

  it('shows the page for a logged-in user', () => {
    useAuth.mockReturnValue({ user: { name: 'Alvina' }, loading: false })
    renderProtected()

    expect(screen.getByText('secret page')).toBeInTheDocument()
  })

  it('sends a visitor to the login page', () => {
    useAuth.mockReturnValue({ user: null, loading: false })
    renderProtected()

    expect(screen.getByText('login page')).toBeInTheDocument()
    expect(screen.queryByText('secret page')).not.toBeInTheDocument()
  })

  it('shows the session error with "Try again" instead of the login page', async () => {
    const retrySession = jest.fn()
    useAuth.mockReturnValue({ user: null, loading: false, sessionError: 'We could not restore your session.', retrySession })
    renderProtected()

    expect(screen.getByText('We could not restore your session.')).toBeInTheDocument()
    expect(screen.queryByText('login page')).not.toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))

    expect(retrySession).toHaveBeenCalledTimes(1)
  })
})

describe('GuestRoute', () => {
  it('shows "Loading..." while the session is being checked', () => {
    useAuth.mockReturnValue({ user: null, loading: true })
    renderGuest()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })

  it('shows the form to a visitor', () => {
    useAuth.mockReturnValue({ user: null, loading: false })
    renderGuest()

    expect(screen.getByText('login form')).toBeInTheDocument()
  })

  it('sends a logged-in user to the home page', () => {
    useAuth.mockReturnValue({ user: { name: 'Alvina' }, loading: false })
    renderGuest()

    expect(screen.getByText('home page')).toBeInTheDocument()
    expect(screen.queryByText('login form')).not.toBeInTheDocument()
  })

  it('sends a logged-in user back to the page they first asked for', () => {
    useAuth.mockReturnValue({ user: { name: 'Alvina' }, loading: false })
    renderGuest('/login', { from: { pathname: '/notes' } })

    expect(screen.getByText('notes page')).toBeInTheDocument()
  })
})
