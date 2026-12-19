import { useState } from 'react'
import Button from '../components/Button'
import NotesSection from '../components/NotesSection'
import { useAuth } from '../hooks/useAuth'

const formatDate = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [activeView, setActiveView] = useState('notes')

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
    } catch (error) {
      console.warn('Logout failed:', error)
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[#d9ddd9] bg-white/95 px-4 backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 py-3">
          <button type="button" onClick={() => setActiveView('notes')} className="text-left">
            <strong className="font-display text-xl font-bold text-[#2f5139]">Notes App</strong>
            <p className="text-xs text-[#7a807a]">Personal notebook</p>
          </button>

          <nav className="flex items-center gap-1 rounded-full border border-[#dde1dc] bg-[#fafbf9] p-1" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => setActiveView('notes')}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                activeView === 'notes' ? 'bg-[#2f5139] text-white shadow-sm' : 'text-[#596159] hover:bg-white'
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                activeView === 'profile' ? 'bg-[#2f5139] text-white shadow-sm' : 'text-[#596159] hover:bg-white'
              }`}
            >
              Profile
            </button>
          </nav>

          <Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out...' : 'Log out'}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeView === 'profile' ? (
          <section className="mx-auto max-w-2xl" aria-label="Profile">
            <div className="mb-6">
              <p className="text-sm font-medium text-[#74806f]">Account</p>
              <h1 className="font-display mt-1 text-3xl font-bold text-[#26332c]">My profile</h1>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#d9ddd9] bg-white shadow-[0_16px_40px_rgba(47,81,57,0.08)]">
              <div className="h-24 bg-[#dfe8d7]"></div>
              <div className="-mt-12 px-6 pb-8 sm:px-8">
                <div className="grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-[#2f5139] text-3xl font-bold text-white shadow-md">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <h2 className="mt-4 text-2xl font-semibold">{user.name}</h2>
                <dl className="mt-6 grid gap-4 border-t border-[#e5e8e3] pt-6 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#899087]">Name</dt>
                    <dd className="mt-1 font-medium">{user.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#899087]">Email</dt>
                    <dd className="mt-1 font-medium break-all">{user.email}</dd>
                  </div>
                  {user.createdAt && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-[#899087]">Started on</dt>
                      <dd className="mt-1 font-medium">{formatDate(user.createdAt)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </section>
        ) : (
          <NotesSection />
        )}
      </main>
    </div>
  )
}
