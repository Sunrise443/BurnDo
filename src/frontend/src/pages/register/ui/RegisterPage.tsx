import { Link, useSearchParams } from 'react-router-dom'

import { RegisterForm } from '@/features/auth/index.ts'
import { inviteReturnPath } from '@/shared/lib/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function RegisterPage() {
  const [params] = useSearchParams()
  const next = inviteReturnPath(params.get('next'))
  return (
    <main className={uiStyles.card} style={{ maxWidth: '32rem', margin: '4rem auto' }}>
      <h1>Регистрация</h1>
      <RegisterForm />
      <p><Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}>Уже есть аккаунт</Link></p>
    </main>
  )
}
