import { Flame } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { ResetPasswordForm } from '@/features/auth/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  return (
    <main className={uiStyles.gate}>
      <div className={uiStyles.gateCard}>
        <p className={uiStyles.brandLockup}>
          <span className={uiStyles.logoMark} aria-hidden="true"><Flame size={16} strokeWidth={1.75} /></span>
          BurnDo
        </p>
        <h1>Новый пароль</h1>
        {token ? <ResetPasswordForm token={token} /> : <p>В ссылке нет токена.</p>}
      </div>
    </main>
  )
}
