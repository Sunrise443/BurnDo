import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import styles from './ui.module.css'

const hours = Array.from({ length: 24 }, (_, hour) => pad(hour))
const minutes = Array.from({ length: 60 }, (_, minute) => pad(minute))

export function TimeField({
  label,
  value,
  onChange,
  required = false,
  compact = false,
  hideLabel = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  compact?: boolean
  hideLabel?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const [alignEnd, setAlignEnd] = useState(false)
  const [listMax, setListMax] = useState(184)
  const [pendingMinute, setPendingMinute] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const hourListRef = useRef<HTMLDivElement>(null)
  const minuteListRef = useRef<HTMLDivElement>(null)
  const labelId = useId()
  const parsed = parseClock(value)
  const activeMinute = parsed?.minute ?? pendingMinute

  useEffect(() => {
    if (!open) return
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) return
    reveal(hourListRef.current, '09')
    reveal(minuteListRef.current, '00')
  }, [open])

  function close() {
    setPendingMinute(null)
    setOpen(false)
  }

  function openPicker() {
    const trigger = rootRef.current?.querySelector('button')
    const rect = trigger?.getBoundingClientRect()
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      const openAbove = spaceBelow < 300 && spaceAbove > spaceBelow
      const available = (openAbove ? spaceAbove : spaceBelow) - 16
      setAbove(openAbove)
      setAlignEnd(rect.left + 230 > window.innerWidth - 8)
      setListMax(Math.max(112, Math.min(184, available - 92)))
    }
    setPendingMinute(null)
    setOpen(true)
  }

  function chooseHour(hour: string) {
    const minute = parsed?.minute ?? pendingMinute ?? '00'
    onChange(`${hour}:${minute}`)
    if (pendingMinute) close()
    else setPendingMinute(null)
  }

  function chooseMinute(minute: string) {
    if (!parsed) {
      setPendingMinute(minute)
      return
    }
    onChange(`${parsed.hour}:${minute}`)
    close()
  }

  const panelClass = [styles.timePicker, above ? styles.popAbove : '', alignEnd ? styles.popEnd : '']
    .filter(Boolean)
    .join(' ')
  const readout = parsed ? `${parsed.hour}:${parsed.minute}` : pendingMinute ? `––:${pendingMinute}` : '––:––'

  return (
    <div className={styles.menu} ref={rootRef}>
      {hideLabel ? null : (
        <span className={styles.menuLabel} id={labelId}>
          {label}
        </span>
      )}
      <div className={styles.pickerControl}>
        <button
          type="button"
          className={compact ? `${styles.pickerTrigger} ${styles.pickerTriggerCompact}` : styles.pickerTrigger}
          aria-labelledby={hideLabel ? undefined : labelId}
          aria-label={hideLabel ? label : undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? close() : openPicker())}
        >
          <span className={parsed ? styles.timeValue : `${styles.placeholder} ${styles.timeValue}`}>
            {parsed ? `${parsed.hour}:${parsed.minute}` : 'Выберите время'}
          </span>
          <span className={styles.chevron} aria-hidden="true">
            <ChevronDown size={16} strokeWidth={1.75} />
          </span>
        </button>
        <input className={styles.proxy} tabIndex={-1} required={required} value={value} onChange={() => undefined} />
        {open ? (
          <div className={panelClass} role="dialog" aria-label={label}>
            <div className={styles.timeReadout}>
              <strong className={parsed || pendingMinute ? undefined : styles.placeholder}>{readout}</strong>
            </div>
            <div className={styles.timeColumns}>
              <div className={styles.timeColumn}>
                <span className={styles.timeCaption} id={`${labelId}-hours`}>
                  Часы
                </span>
                <div
                  className={styles.timeList}
                  role="listbox"
                  aria-labelledby={`${labelId}-hours`}
                  ref={hourListRef}
                  style={{ maxHeight: listMax }}
                >
                  {hours.map((hour) => (
                    <button
                      key={hour}
                      type="button"
                      role="option"
                      data-value={hour}
                      aria-selected={parsed?.hour === hour}
                      className={parsed?.hour === hour ? `${styles.dayButton} ${styles.daySelected}` : styles.dayButton}
                      onClick={() => chooseHour(hour)}
                    >
                      {hour}
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.timeColumn}>
                <span className={styles.timeCaption} id={`${labelId}-minutes`}>
                  Минуты
                </span>
                <div
                  className={styles.timeList}
                  role="listbox"
                  aria-labelledby={`${labelId}-minutes`}
                  ref={minuteListRef}
                  style={{ maxHeight: listMax }}
                >
                  {minutes.map((minute) => (
                    <button
                      key={minute}
                      type="button"
                      role="option"
                      data-value={minute}
                      aria-selected={activeMinute === minute}
                      className={activeMinute === minute ? `${styles.dayButton} ${styles.daySelected}` : styles.dayButton}
                      onClick={() => chooseMinute(minute)}
                    >
                      {minute}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function parseClock(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour > 23 || minute > 59) return null
  return { hour: pad(hour), minute: pad(minute) }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function reveal(list: HTMLDivElement | null, preferred: string) {
  if (!list) return
  const selected = list.querySelector<HTMLElement>('[aria-selected="true"]')
  const target = selected ?? list.querySelector<HTMLElement>(`[data-value="${preferred}"]`)
  if (!target) return
  const delta = target.getBoundingClientRect().top - list.getBoundingClientRect().top
  const alignTop = !selected && preferred === '00'
  list.scrollTop += delta - (alignTop ? 0 : (list.clientHeight - target.clientHeight) / 2)
}
