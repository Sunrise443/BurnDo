import { Link, useParams } from 'react-router-dom'

import { useGroup } from '@/entities/group/index.ts'
import { useMe } from '@/entities/session/index.ts'
import { useSubjects } from '@/entities/subject/index.ts'
import { useTask } from '@/entities/task/index.ts'
import { DeleteTaskButton, TaskForm } from '@/features/task-form/index.ts'
import { formatDeadline } from '@/shared/lib/index.ts'
import { canEditAcademic } from '@/shared/model/index.ts'
import { deadlineState, deadlineStateLabel, uiStyles } from '@/shared/ui/index.ts'

export function TaskDetailsPage() {
  const params = useParams()
  const taskId = Number(params.taskId)
  const me = useMe()
  const group = useGroup()
  const task = useTask(taskId)
  const subjects = useSubjects()
  const timeZone = group.data?.timezone ?? 'Europe/Moscow'
  if (task.isLoading) return <p className={uiStyles.quiet}>Загрузка…</p>
  if (!task.data) return <p className={uiStyles.quiet}>Задание не найдено.</p>
  const state = deadlineState(task.data.deadline, timeZone)
  return (
    <div className={uiStyles.stack}>
      <header className={uiStyles.pageHead}>
        <p className={uiStyles.kicker}>Задание</p>
        <h1>{task.data.title}</h1>
        <div className={uiStyles.row}>
          <Link className={uiStyles.badge} to={`/subjects/${task.data.subject_id}`}>{task.data.subject_name}</Link>
          <span className={uiStyles.badge} data-state={state}>{deadlineStateLabel(state)}</span>
          <span className={uiStyles.quiet}>
            Срок: {formatDeadline(task.data.deadline, timeZone, task.data.deadline_has_time)}
          </span>
        </div>
      </header>
      {task.data.description ? (
        <section className={uiStyles.card}>
          <h2>Описание</h2>
          <p className={uiStyles.prose}>{task.data.description}</p>
        </section>
      ) : null}
      {task.data.materials ? (
        <section className={uiStyles.card}>
          <h2>Материалы</h2>
          <p className={uiStyles.prose}>{task.data.materials}</p>
        </section>
      ) : null}
      {canEditAcademic(me.data?.role) && subjects.data ? (
        <section className={uiStyles.card}>
          <h2>Редактирование</h2>
          <TaskForm subjects={subjects.data} timeZone={timeZone} task={task.data} />
          <DeleteTaskButton taskId={task.data.id} />
        </section>
      ) : null}
    </div>
  )
}
