import { Flame } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ForgotPasswordForm } from '@/features/auth/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function ForgotPasswordPage() {
  return (
    <main className={uiStyles.gate}>
      <div className={uiStyles.gateCard}>
        <p className={uiStyles.brandLockup}>
          <span className={uiStyles.logoMark} aria-hidden="true"><Flame size={16} strokeWidth={1.75} /></span>
          BurnDo
        </p>
        <h1>Сброс пароля</h1>
        <ForgotPasswordForm />
        <p><Link to="/login">Вернуться ко входу</Link></p>
      </div>
    </main>
  )
}
