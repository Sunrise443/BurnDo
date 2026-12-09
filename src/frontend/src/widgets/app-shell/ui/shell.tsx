import { BookOpen, CalendarDays, Flame, ListChecks, UserRound, Users } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { useMe } from '@/entities/session/index.ts'

import styles from './shell.module.css'

export function AppShell() {
  const me = useMe()
  const account = me.data
  return (
    <div className={styles.shell}>
      <header className={styles.bar}>
        <NavLink to="/calendar" className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            <Flame size={15} strokeWidth={1.75} />
          </span>
          BurnDo
        </NavLink>
        <nav className={styles.nav}>
          <NavLink to="/calendar">
            <CalendarDays size={16} strokeWidth={1.75} />
            <span>Календарь</span>
          </NavLink>
          <NavLink to="/subjects">
            <BookOpen size={16} strokeWidth={1.75} />
            <span>Предметы</span>
          </NavLink>
          <NavLink to="/tasks">
            <ListChecks size={16} strokeWidth={1.75} />
            <span>Задания</span>
          </NavLink>
          {account?.role === 'head' ? (
            <NavLink to="/members">
              <Users size={16} strokeWidth={1.75} />
              <span>Группа</span>
            </NavLink>
          ) : null}
        </nav>
        <NavLink to="/account" className={styles.profile} aria-label="Аккаунт">
          <UserRound size={16} strokeWidth={1.75} />
        </NavLink>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
