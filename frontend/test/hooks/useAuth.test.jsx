import { render, screen } from '@testing-library/react'
import { AuthContext } from '../../src/context/authContext.js'
import { useAuth } from '../../src/hooks/useAuth'

const Show = () => <p>{useAuth().user.name}</p>

describe('useAuth', () => {
  it('gives the value of the nearest AuthContext', () => {
    render(
      <AuthContext.Provider value={{ user: { name: 'Alvina' } }}>
        <Show />
      </AuthContext.Provider>
    )

    expect(screen.getByText('Alvina')).toBeInTheDocument()
  })

  it('throws a clear error outside the AuthProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {}) // React error ko console mein bharta hai

    expect(() => render(<Show />)).toThrow('useAuth must be used inside <AuthProvider>')
  })
})
