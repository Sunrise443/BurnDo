import { Link } from 'react-router-dom'

import { useUpcomingTasks } from '@/entities/task/index.ts'
import { formatDeadline } from '@/shared/lib/index.ts'
import { accentTone, deadlineState, deadlineStateLabel } from '@/shared/ui/index.ts'

import styles from './deadlines.module.css'

export function DeadlineList({ timeZone }: { timeZone: string }) {
  const tasks = useUpcomingTasks()
  if (tasks.isLoading) return <p className={styles.empty}>Загрузка дедлайнов…</p>
  if (!tasks.data?.length) return <p className={styles.empty}>Ближайших дедлайнов нет.</p>
  return (
    <ul className={styles.list}>
      {tasks.data.map((task) => {
        const state = deadlineState(task.deadline, timeZone)
        return (
          <li key={task.id}>
            <span className={styles.mark} data-tone={accentTone(task.subject_id)} />
            <div className={styles.body}>
              <Link to={`/tasks/${task.id}`}>{task.title}</Link>
              <span>{task.subject_name}</span>
            </div>
            <div className={styles.aside}>
              <span className={styles.state} data-state={state}>
                {deadlineStateLabel(state)}
              </span>
              <time>{formatDeadline(task.deadline, timeZone, task.deadline_has_time)}</time>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
