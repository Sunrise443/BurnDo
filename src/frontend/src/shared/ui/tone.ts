import { dayKey } from '@/shared/lib/index.ts'

export function accentTone(key: string | number): string {
  const text = String(key)
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return String((hash >>> 0) % 8)
}

export type DeadlineState = 'late' | 'today' | 'soon' | 'later'

export function deadlineState(iso: string, timeZone: string): DeadlineState {
  const due = dayKey(iso, timeZone)
  const today = dayKey(new Date().toISOString(), timeZone)
  if (due < today) return 'late'
  if (due === today) return 'today'
  const days = Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  return days <= 3 ? 'soon' : 'later'
}

export function deadlineStateLabel(state: DeadlineState): string {
  if (state === 'late') return 'Просрочено'
  if (state === 'today') return 'Сегодня'
  if (state === 'soon') return 'Скоро'
  return 'Впереди'
}
