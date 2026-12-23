import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const Loading = () => <p className="mt-12 text-center text-slate-500 dark:text-slate-400">Loading...</p>

// Sirf login wale users ke liye. Login nahi to /login par bhej do
export function ProtectedRoute({ children }) {
  const { user, loading, sessionError, retrySession } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (sessionError) {
    return (
      <div className="mx-auto mt-12 max-w-sm rounded-lg border border-[#d9ddd9] bg-white p-6 text-center">
        <p className="text-sm text-[#6b726b]">{sessionError}</p>
        <button
          type="button"
          onClick={retrySession}
          className="mt-4 rounded-md bg-[#2f5139] px-4 py-2 text-sm font-medium text-white hover:bg-[#24422d]"
        >
          Try again
        </button>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

// Login/Register pages: pehle se login ho to wapas app mein bhej do
export function GuestRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />
  return children
}
