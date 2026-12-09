import type { PairSlot } from '@/entities/group/index.ts'

export type { PairSlot }

export const PAIR_LIMIT = 5

export function isClock(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function isPairRange(start: string, end: string) {
  return isClock(start) && isClock(end) && start < end
}

export function emptyPairs(): Array<PairSlot | null> {
  return Array.from({ length: PAIR_LIMIT }, () => null)
}

export function normalizePairs(value: unknown): Array<PairSlot | null> {
  const pairs = emptyPairs()
  if (!Array.isArray(value)) return pairs
  for (let index = 0; index < PAIR_LIMIT; index += 1) {
    pairs[index] = asSlot(value[index])
  }
  return pairs
}

export function samePairs(left: Array<PairSlot | null>, right: Array<PairSlot | null>) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function asSlot(value: unknown): PairSlot | null {
  if (!value || typeof value !== 'object') return null
  const start = 'start' in value && typeof value.start === 'string' ? value.start : ''
  const end = 'end' in value && typeof value.end === 'string' ? value.end : ''
  if (!isPairRange(start, end)) return null
  return { start, end }
}
