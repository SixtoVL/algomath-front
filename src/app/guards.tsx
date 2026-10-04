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

  if (session.data.user.role !== 'ADMIN') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function RequireAnon() {
  const session = useSession()

  if (session.isPending) {
    return <p role="status">Verificando sesión…</p>
  }

  if (session.isSuccess) {
    return <Navigate to="/cursos" replace />
  }

  return <Outlet />
}
