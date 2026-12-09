import { Link, useParams } from 'react-router-dom'

import { useGroup } from '@/entities/group/index.ts'
import { useLesson } from '@/entities/lesson/index.ts'
import { useMe } from '@/entities/session/index.ts'
import { useSubjects } from '@/entities/subject/index.ts'
import { useTasks } from '@/entities/task/index.ts'
import { DeleteLessonButton, LessonForm } from '@/features/lesson-form/index.ts'
import { formatClock, formatDate } from '@/shared/lib/index.ts'
import { canEditAcademic } from '@/shared/model/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function LessonDetailsPage() {
  const params = useParams()
  const lessonId = Number(params.lessonId)
  const me = useMe()
  const group = useGroup()
  const lesson = useLesson(lessonId)
  const subjects = useSubjects()
  const tasks = useTasks()
  const timeZone = group.data?.timezone ?? me.data?.timezone ?? 'Europe/Moscow'
  if (lesson.isLoading) return <p className={uiStyles.quiet}>Загрузка…</p>
  if (!lesson.data) return <p className={uiStyles.quiet}>Занятие не найдено.</p>
  const item = lesson.data
  const editable = canEditAcademic(me.data?.role)
  return (
    <div className={uiStyles.stack}>
      <header className={uiStyles.pageHead}>
        <p className={uiStyles.kicker}>Занятие</p>
        <h1>{item.subject_name}</h1>
        <p>
          <Link to={`/subjects/${item.subject_id}`}>К предмету</Link>
        </p>
      </header>
      <section className={uiStyles.card}>
        <dl className={uiStyles.facts}>
          <div>
            <dt>Дата</dt>
            <dd>{formatDate(item.starts_at, timeZone)}</dd>
          </div>
          <div>
            <dt>Начало</dt>
            <dd>{formatClock(item.starts_at, timeZone)}</dd>
          </div>
          <div>
            <dt>Конец</dt>
            <dd>{formatClock(item.ends_at, timeZone)}</dd>
          </div>
          <div>
            <dt>Место</dt>
            <dd>{item.classroom || 'Не указано'}</dd>
          </div>
          <div>
            <dt>Преподаватель</dt>
            <dd>{item.teacher || 'Не указан'}</dd>
          </div>
          <div>
            <dt>Задание</dt>
            <dd>
              {item.task_id ? <Link to={`/tasks/${item.task_id}`}>{item.task_title}</Link> : 'Без задания'}
            </dd>
          </div>
        </dl>
      </section>
      {editable && subjects.data && tasks.data ? (
        <section className={uiStyles.card}>
          <h2>Редактирование</h2>
          <LessonForm
            key={`${item.id}-${item.version}`}
            subjects={subjects.data}
            tasks={tasks.data}
            timeZone={timeZone}
            lesson={item}
          />
          <DeleteLessonButton lessonId={item.id} />
        </section>
      ) : null}
    </div>
  )
}
