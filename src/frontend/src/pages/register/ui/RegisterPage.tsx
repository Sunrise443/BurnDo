import { Flame } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { RegisterForm } from '@/features/auth/index.ts'
import { inviteReturnPath } from '@/shared/lib/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function RegisterPage() {
  const [params] = useSearchParams()
  const next = inviteReturnPath(params.get('next'))
  return (
    <main className={uiStyles.gate}>
      <div className={uiStyles.gateCard}>
        <p className={uiStyles.brandLockup}>
          <span className={uiStyles.logoMark} aria-hidden="true"><Flame size={16} strokeWidth={1.75} /></span>
          BurnDo
        </p>
        <h1>Регистрация</h1>
        <RegisterForm />
        <p><Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}>Уже есть аккаунт</Link></p>
      </div>
    </main>
  )
}
