import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useMe } from '@/entities/session/index.ts'
import { inviteReturnPath } from '@/shared/lib/index.ts'

export function RequireAuth() {
  const me = useMe()
  const location = useLocation()
  if (me.isLoading) return <p>Загрузка…</p>
  if (!me.data) {
    const next = inviteReturnPath(location.pathname)
    const target = next ? `/login?next=${encodeURIComponent(next)}` : '/login'
    return <Navigate to={target} replace />
  }
  return <Outlet />
}

export function RequireGroup() {
  const me = useMe()
  if (!me.data?.group_id) return <Navigate to="/join" replace />
  return <Outlet />
}
