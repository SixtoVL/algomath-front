import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/lib/auth'

export function RequireAuth() {
  const session = useSession()
  const location = useLocation()

  if (session.isPending) {
    return <p role="status">Verificando sesión…</p>
  }

  if (session.isError) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (
    session.data.user.must_change_password &&
    location.pathname !== '/cambiar-password'
  ) {
    return <Navigate to="/cambiar-password" replace />
  }

  return <Outlet />
}

export function RequireAdmin() {
  const session = useSession()
  const location = useLocation()

  if (session.isPending) {
    return <p role="status">Verificando sesión…</p>
  }

  if (session.isError) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (
    session.data.user.must_change_password &&
    location.pathname !== '/cambiar-password'
  ) {
    return <Navigate to="/cambiar-password" replace />
  }

  if (session.data.user.role !== 'ADMIN') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function RequireNotebooks() {
  const session = useSession()

  if (session.isPending) {
    return <p role="status">Verificando sesión…</p>
  }

  if (session.isError || !session.data.user.notebooks_enabled) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
