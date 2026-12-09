import { useGroup, useMembers } from '@/entities/group/index.ts'
import { GroupSettings, MemberList } from '@/features/group-access/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function MembersPage() {
  const group = useGroup()
  const members = useMembers(true)
  if (!group.data) return <p className={uiStyles.quiet}>Загрузка группы…</p>
  return (
    <div className={uiStyles.stack}>
      <header className={uiStyles.pageHead}>
        <h1>{group.data.name}</h1>
        <p className={uiStyles.lead}>Название, часовой пояс и состав группы.</p>
      </header>
      <section className={uiStyles.card}>
        <h2>Настройки</h2>
        <GroupSettings group={group.data} />
      </section>
      <h2>Участники</h2>
      {members.isError ? <p className={uiStyles.quiet}>Список участников доступен старосте.</p> : null}
      {members.data ? <MemberList members={members.data} /> : null}
      {members.isLoading ? <p className={uiStyles.quiet}>Загрузка участников…</p> : null}
    </div>
  )
}
