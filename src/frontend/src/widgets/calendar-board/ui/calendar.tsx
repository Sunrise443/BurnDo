import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useCalendar, type CalendarDeadline, type CalendarLesson } from '@/entities/calendar/index.ts'
import { useLesson } from '@/entities/lesson/index.ts'
import type { Subject } from '@/entities/subject/index.ts'
import type { Task } from '@/entities/task/index.ts'
import { DeleteLessonButton, LessonForm } from '@/features/lesson-form/index.ts'
import { dayKey, formatClock, formatDate, formatDeadline, formatDay, fortnightRange, monthRange, shiftAnchor, shiftMonth, toUtcIso } from '@/shared/lib/index.ts'
import { accentTone, Button } from '@/shared/ui/index.ts'

import styles from './calendar.module.css'

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const weekdayLong = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']

type Selection =
  | { kind: 'lesson'; id: number }
  | { kind: 'deadline'; id: number; title: string; subjectId: number; subjectTag: string; when: string }

export function CalendarBoard({
  timeZone,
  editable,
  subjects,
  tasks,
}: {
  timeZone: string
  editable: boolean
  subjects: Subject[] | undefined
  tasks: Task[] | undefined
}) {
  const [mode, setMode] = useState<'week' | 'month'>('week')
  const [anchor, setAnchor] = useState(() => new Date())
  const [now] = useState(() => new Date().toISOString())
  const [selected, setSelected] = useState<Selection | null>(null)
  const fortnight = fortnightRange(anchor, timeZone)
  const month = monthRange(anchor, timeZone)
  const range = mode === 'week' ? fortnight : month
  const calendar = useCalendar(range.start, range.end)
  const period = mode === 'month' ? capitalize(month.label) : formatSpan(fortnight.days, timeZone)
  const lessonsByDay = groupByDay(calendar.data?.lessons ?? [], (lesson) => dayKey(lesson.starts_at, timeZone))
  const deadlinesByDay = groupByDay(calendar.data?.deadlines ?? [], (deadline) => dayKey(deadline.deadline, timeZone))
  const openLesson =
    selected?.kind === 'lesson'
      ? (calendar.data?.lessons.find((lesson) => lesson.id === selected.id) ?? null)
      : null
  const todayKey = dayKey(now, timeZone)

  function step(direction: -1 | 1) {
    setAnchor((current) =>
      mode === 'week' ? shiftAnchor(current, timeZone, direction * 14) : shiftMonth(current, timeZone, direction),
    )
  }

  return (
    <section className={styles.board}>
      <div className={styles.toolbar}>
        <div className={styles.modes}>
          <button type="button" className={mode === 'week' ? styles.modeOn : styles.mode} aria-pressed={mode === 'week'} onClick={() => setMode('week')}>
            Неделя
          </button>
          <button type="button" className={mode === 'month' ? styles.modeOn : styles.mode} aria-pressed={mode === 'month'} onClick={() => setMode('month')}>
            Месяц
          </button>
        </div>
        <div className={styles.nav}>
          <button type="button" className={styles.arrow} aria-label="Назад" onClick={() => step(-1)}>
            <ChevronLeft size={16} strokeWidth={1.75} />
          </button>
          <p className={styles.period}>{period}</p>
          <button type="button" className={styles.arrow} aria-label="Вперёд" onClick={() => step(1)}>
            <ChevronRight size={16} strokeWidth={1.75} />
          </button>
          <Button type="button" tone="ghost" onClick={() => setAnchor(new Date())}>Сегодня</Button>
        </div>
      </div>
      {calendar.isLoading ? <p className={styles.note}>Загрузка календаря…</p> : null}
      {calendar.isError ? <p className={styles.note}>Не удалось загрузить календарь.</p> : null}
      {mode === 'week' ? (
        <div className={styles.frame}>
        <div className={styles.fortnight}>
          <div className={styles.weekdays}>
            {weekdays.map((label) => (
              <span key={label} className={styles.weekday}>
                {label}
              </span>
            ))}
          </div>
          {fortnight.weeks.map((week) => (
            <div key={week[0]} className={styles.week}>
              {week.map((day, index) => (
                <div key={day} className={dayClass(day, index, todayKey)}>
                  <h3>
                    <span className={styles.visuallyHidden}>{weekdayLong[index]}, </span>
                    {formatDay(day, timeZone)}
                  </h3>
                  {(lessonsByDay.get(day) ?? []).map((lesson) => (
                    <button
                      key={`lesson-${lesson.id}`}
                      type="button"
                      className={styles.lesson}
                      data-tone={accentTone(lesson.subject_id)}
                      onClick={() => setSelected({ kind: 'lesson', id: lesson.id })}
                    >
                      <span className={styles.eventTime}>{formatClock(lesson.starts_at, timeZone)}</span>
                      <span className={styles.eventTitle}>{lesson.subject_name}</span>
                    </button>
                  ))}
                  {(deadlinesByDay.get(day) ?? []).map((deadline) => (
                    <button
                      key={`deadline-${deadline.id}`}
                      type="button"
                      className={styles.deadline}
                      data-tone={accentTone(deadline.subject_id)}
                      onClick={() =>
                        setSelected({
                          kind: 'deadline',
                          id: deadline.id,
                          title: deadline.title,
                          subjectId: deadline.subject_id,
                          subjectTag: subjectTag(deadline),
                          when: formatDeadline(deadline.deadline, timeZone, deadline.deadline_has_time),
                        })
                      }
                    >
                      <span className={styles.badge}>{subjectTag(deadline)}</span>
                      <span className={styles.eventTitle}>{deadline.title}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        </div>
      ) : (
        <div className={styles.frame}>
        <div className={styles.month}>
          {weekdays.map((label) => (
            <span key={label} className={styles.weekday}>
              {label}
            </span>
          ))}
          {month.days.map((day) => {
            const inMonth = day.startsWith(month.monthKey)
            return (
              <div key={day} className={monthCellClass(inMonth, day === todayKey)}>
                <span className={styles.dayNum}>{Number(day.slice(-2))}</span>
                {(lessonsByDay.get(day) ?? []).map((lesson) => (
                  <button
                    key={`lesson-${lesson.id}`}
                    type="button"
                    className={styles.monthTag}
                    data-tone={accentTone(lesson.subject_id)}
                    title={lesson.subject_name}
                    onClick={() => setSelected({ kind: 'lesson', id: lesson.id })}
                  >
                    {subjectTag(lesson)}
                  </button>
                ))}
                {(deadlinesByDay.get(day) ?? []).map((deadline) => (
                  <button
                    key={`deadline-${deadline.id}`}
                    type="button"
                    className={styles.monthDeadline}
                    data-tone={accentTone(deadline.subject_id)}
                    title={deadline.title}
                    onClick={() =>
                      setSelected({
                        kind: 'deadline',
                        id: deadline.id,
                        title: deadline.title,
                        subjectId: deadline.subject_id,
                        subjectTag: subjectTag(deadline),
                        when: formatDeadline(deadline.deadline, timeZone, deadline.deadline_has_time),
                      })
                    }
                  >
                    {subjectTag(deadline)}
                  </button>
                ))}
              </div>
            )
          })}
        </div>
        </div>
      )}
      {selected?.kind === 'deadline' ? (
        <article className={styles.details} data-tone={accentTone(selected.subjectId)}>
          <h3>
            <span className={styles.badge}>{selected.subjectTag}</span>
            {selected.title}
          </h3>
          <p>{selected.when}</p>
          <Link to={`/subjects/${selected.subjectId}`}>К предмету</Link>
          <Link to={`/tasks/${selected.id}`}>К заданию</Link>
        </article>
      ) : null}
      {openLesson ? (
        <article className={styles.details} data-tone={accentTone(openLesson.subject_id)}>
          <div className={styles.facts}>
            <h3>{openLesson.subject_name}</h3>
            <p>Дата: {formatDate(openLesson.starts_at, timeZone)}</p>
            <p>
              Начало: {formatClock(openLesson.starts_at, timeZone)} · Конец: {formatClock(openLesson.ends_at, timeZone)}
            </p>
            <p>Место: {openLesson.classroom || 'Не указано'}</p>
            <p>Преподаватель: {openLesson.teacher || 'Не указан'}</p>
            <p>Задание: {openLesson.task_title || 'Без задания'}</p>
          </div>
          <Link to={`/lessons/${openLesson.id}`}>Открыть занятие</Link>
          <Link to={`/subjects/${openLesson.subject_id}`}>К предмету</Link>
          {openLesson.task_id ? <Link to={`/tasks/${openLesson.task_id}`}>К заданию</Link> : null}
          {editable && subjects && tasks ? (
            <LessonEditor
              lessonId={openLesson.id}
              subjects={subjects}
              tasks={tasks}
              timeZone={timeZone}
              onDeleted={() => setSelected(null)}
            />
          ) : null}
        </article>
      ) : null}
    </section>
  )
}

function LessonEditor({
  lessonId,
  subjects,
  tasks,
  timeZone,
  onDeleted,
}: {
  lessonId: number
  subjects: Subject[]
  tasks: Task[]
  timeZone: string
  onDeleted: () => void
}) {
  const lesson = useLesson(lessonId)
  if (!lesson.data) return <p>Загрузка занятия…</p>
  return (
    <div className={styles.editor}>
      <LessonForm key={lesson.data.id} subjects={subjects} tasks={tasks} timeZone={timeZone} lesson={lesson.data} />
      <DeleteLessonButton lessonId={lesson.data.id} onDeleted={onDeleted} />
    </div>
  )
}

function dayClass(day: string, index: number, todayKey: string) {
  return [styles.day, index >= 5 ? styles.weekend : '', day === todayKey ? styles.today : ''].filter(Boolean).join(' ')
}

function monthCellClass(inMonth: boolean, today: boolean) {
  return [inMonth ? styles.cell : styles.muted, today ? styles.today : ''].filter(Boolean).join(' ')
}

function subjectTag(item: Pick<CalendarLesson | CalendarDeadline, 'subject_tag' | 'subject_name'>) {
  const tag = item.subject_tag.trim()
  return tag || item.subject_name
}

function groupByDay<T>(items: T[], keyOf: (item: T) => string) {
  const grouped = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const bucket = grouped.get(key)
    if (bucket) bucket.push(item)
    else grouped.set(key, [item])
  }
  return grouped
}

function capitalize(value: string) {
  return value ? value.charAt(0).toLocaleUpperCase('ru-RU') + value.slice(1) : value
}

function formatSpan(days: string[], timeZone: string) {
  const format = (ymd: string, withYear: boolean) =>
    new Intl.DateTimeFormat('ru-RU', {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: withYear ? 'numeric' : undefined,
    }).format(new Date(toUtcIso(`${ymd}T12:00`, timeZone)))
  const start = days[0]
  const end = days[days.length - 1]
  const sameYear = start.slice(0, 4) === end.slice(0, 4)
  return `${format(start, !sameYear)} — ${format(end, true)}`
}
