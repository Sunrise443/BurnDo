import { useState } from 'react'

import { TextField, uiStyles } from '@/shared/ui/index.ts'

import { isPairRange, loadPairs, savePairs, type PairSlot } from '../model/pairSlots.ts'
import styles from './forms.module.css'

type Draft = { start: string; end: string }

export function LessonWhen({
  start,
  end,
  onTime,
}: {
  start: string
  end: string
  onTime: (start: string, end: string) => void
}) {
  const [pairs, setPairs] = useState(() => loadPairs())
  const [drafts, setDrafts] = useState<Draft[]>(() => loadPairs().map(toDraft))
  const [editing, setEditing] = useState(false)
  const invalidLesson = Boolean(start && end && start >= end)
  const invalidDraft = drafts.findIndex((draft) => draft.start && draft.end && draft.start >= draft.end)

  function applyPair(index: number) {
    const slot = pairs[index]
    if (!slot) {
      if (!editing) openEditor()
      return
    }
    onTime(slot.start, slot.end)
  }

  function openEditor() {
    setDrafts(pairs.map(toDraft))
    setEditing(true)
  }

  function editDraft(index: number, key: keyof Draft, value: string) {
    const nextDrafts = drafts.map((draft, draftIndex) =>
      draftIndex === index ? { ...draft, [key]: value.slice(0, 5) } : draft,
    )
    const draft = nextDrafts[index]
    if (!draft) return
    setDrafts(nextDrafts)
    if (!isPairRange(draft.start, draft.end) && (draft.start || draft.end)) return
    const nextPairs = pairs.slice()
    nextPairs[index] = isPairRange(draft.start, draft.end) ? { start: draft.start, end: draft.end } : null
    setPairs(nextPairs)
    savePairs(nextPairs)
  }

  return (
    <div className={styles.when}>
      <span>Время</span>
      <div className={styles.pairs} role="group" aria-label="Сохранённые пары">
        {pairs.map((slot, index) => {
          const selected = Boolean(slot && slot.start === start && slot.end === end)
          return (
            <button
              key={index}
              type="button"
              className={selected ? styles.pairOn : styles.pair}
              aria-pressed={selected}
              onClick={() => applyPair(index)}
            >
              {slot ? `${index + 1} · ${slot.start}–${slot.end}` : `${index + 1} пара`}
            </button>
          )
        })}
      </div>
      <div className={styles.clocks}>
        <TextField
          type="time"
          label="Начало"
          required
          value={start}
          onChange={(event) => onTime(event.target.value.slice(0, 5), end)}
        />
        <TextField
          type="time"
          label="Окончание"
          required
          value={end}
          onChange={(event) => onTime(start, event.target.value.slice(0, 5))}
        />
      </div>
      {invalidLesson ? (
        <p className={uiStyles.error}>Окончание должно быть позже начала</p>
      ) : (
        <p className={uiStyles.hint}>{timeHint(start, end, pairs)}</p>
      )}
      <button type="button" className={styles.linkButton} onClick={() => (editing ? setEditing(false) : openEditor())}>
        {editing ? 'Скрыть пары' : 'Настроить пары'}
      </button>
      {editing ? (
        <div className={styles.slots}>
          <p className={uiStyles.hint}>До пяти пар запоминаются в этом браузере. В занятие попадёт время из полей выше.</p>
          {drafts.map((draft, index) => (
            <div key={index} className={styles.slot}>
              <span className={styles.slotName}>{index + 1} пара</span>
              <input
                type="time"
                aria-label={`Начало ${index + 1} пары`}
                value={draft.start}
                onChange={(event) => editDraft(index, 'start', event.target.value)}
              />
              <span aria-hidden="true">–</span>
              <input
                type="time"
                aria-label={`Окончание ${index + 1} пары`}
                value={draft.end}
                onChange={(event) => editDraft(index, 'end', event.target.value)}
              />
            </div>
          ))}
          {invalidDraft >= 0 ? (
            <p className={uiStyles.error}>У {invalidDraft + 1} пары окончание должно быть позже начала</p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function toDraft(slot: PairSlot | null): Draft {
  return { start: slot?.start ?? '', end: slot?.end ?? '' }
}

function timeHint(start: string, end: string, pairs: Array<PairSlot | null>) {
  if (!start || !end) return 'Выберите пару или укажите своё время. Своё время в пары не записывается.'
  const index = pairs.findIndex((slot) => slot?.start === start && slot?.end === end)
  if (index === -1) return 'Своё время — только для этого занятия.'
  return `${index + 1} пара подставлена. Чтобы изменить расписание пар, откройте настройку.`
}
