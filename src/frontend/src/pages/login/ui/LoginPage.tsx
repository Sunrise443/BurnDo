import { Flame } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'

import { useMe } from '@/entities/session/index.ts'
import { LoginForm } from '@/features/auth/index.ts'
import { inviteReturnPath } from '@/shared/lib/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function LoginPage() {
  const me = useMe()
  const [params] = useSearchParams()
  const next = inviteReturnPath(params.get('next'))
  if (me.isLoading) return <main className={uiStyles.gate}><div className={uiStyles.gateCard}>Загрузка…</div></main>
  if (me.data && next) return <Navigate to={next} replace />
  if (me.data?.group_id) return <Navigate to="/calendar" replace />
  if (me.data) return <Navigate to="/join" replace />

  return (
    <main className={uiStyles.gate}>
      <div className={uiStyles.gateCard}>
      <p className={uiStyles.brandLockup}>
        <span className={uiStyles.logoMark} aria-hidden="true"><Flame size={16} strokeWidth={1.75} /></span>
        BurnDo
      </p>
      <h1>Вход</h1>
      <p className={uiStyles.lead}>Планировщик учёбы и дедлайнов группы.</p>
      <LoginForm />
      <p><Link to="/forgot-password">Забыли пароль?</Link></p>
      <p><Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}>Регистрация</Link></p>
      </div>
    </main>
  )
}
