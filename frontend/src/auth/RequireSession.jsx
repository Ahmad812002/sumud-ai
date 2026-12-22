import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getEndReason } from '../services/session'
import { useSession } from './useSession'

/** Wraps /app. Signed-out visitors go to sign-in and come back to the page they wanted. */
export default function RequireSession() {
  const session = useSession()
  const { pathname, search } = useLocation()
  if (session) return <Outlet key={session.user_id} />

  const params = new URLSearchParams()
  const reason = getEndReason()
  if (pathname !== '/app' && reason !== 'signed-out') params.set('next', pathname + search)
  if (reason === 'expired') params.set('reason', 'expired')
  const query = params.toString()
  return <Navigate to={`/signin${query ? `?${query}` : ''}`} replace />
}
