import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const Loading = () => <p className="mt-12 text-center text-slate-500 dark:text-slate-400">Loading...</p>

// Sirf login wale users ke liye. Login nahi to /login par bhej do
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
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
