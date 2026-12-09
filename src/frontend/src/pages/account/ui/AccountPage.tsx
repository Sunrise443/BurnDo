import { ChangePasswordForm, DeleteAccountButton, LogoutButton } from '@/features/auth/index.ts'
import { LeaveGroupButton } from '@/features/group-access/index.ts'
import { useMe } from '@/entities/session/index.ts'
import { roleLabel } from '@/shared/model/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function AccountPage() {
  const me = useMe()
  return (
    <div className={uiStyles.stack}>
      <header className={uiStyles.pageHead}>
        <h1>Аккаунт</h1>
        <p className={uiStyles.lead}>Профиль, пароль и доступ к группе.</p>
      </header>
      <section className={uiStyles.card}>
        <p className={uiStyles.identity}>{me.data?.name}</p>
        <p className={uiStyles.quiet}>{me.data?.email}</p>
        <span className={uiStyles.badge} data-role={me.data?.role ?? 'none'}>{roleLabel(me.data?.role)}</span>
      </section>
      <section className={uiStyles.card}>
        <h2>Пароль</h2>
        <ChangePasswordForm />
      </section>
      <LogoutButton />
      {me.data?.group_id ? <LeaveGroupButton /> : null}
      <DeleteAccountButton />
    </div>
  )
}
