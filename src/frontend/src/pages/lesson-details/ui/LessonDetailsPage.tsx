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
  if (lesson.isLoading) return <p>Загрузка…</p>
  if (!lesson.data) return <p>Занятие не найдено.</p>
  const item = lesson.data
  const editable = canEditAcademic(me.data?.role)
  return (
    <div className={uiStyles.stack}>
      <h1>{item.subject_name}</h1>
      <p>Дата: {formatDate(item.starts_at, timeZone)}</p>
      <p>Начало: {formatClock(item.starts_at, timeZone)}</p>
      <p>Конец: {formatClock(item.ends_at, timeZone)}</p>
      <p>Место: {item.classroom || 'Не указано'}</p>
      <p>Преподаватель: {item.teacher || 'Не указан'}</p>
      <p>
        Задание:{' '}
        {item.task_id ? <Link to={`/tasks/${item.task_id}`}>{item.task_title}</Link> : 'Без задания'}
      </p>
      <p>
        <Link to={`/subjects/${item.subject_id}`}>К предмету</Link>
      </p>
      {editable && subjects.data && tasks.data ? (
        <>
          <LessonForm
            key={`${item.id}-${item.version}`}
            subjects={subjects.data}
            tasks={tasks.data}
            timeZone={timeZone}
            lesson={item}
          />
          <DeleteLessonButton lessonId={item.id} />
        </>
      ) : null}
    </div>
  )
}
