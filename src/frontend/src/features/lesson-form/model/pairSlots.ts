export const PAIR_LIMIT = 5

const storageKey = 'burndo-lesson-pairs'

export type PairSlot = {
  start: string
  end: string
}

export function isClock(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function isPairRange(start: string, end: string) {
  return isClock(start) && isClock(end) && start < end
}

export function readPairs(raw: string | null): Array<PairSlot | null> {
  const pairs = emptyPairs()
  if (!raw) return pairs
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return pairs
    for (let index = 0; index < PAIR_LIMIT; index += 1) {
      pairs[index] = asSlot(parsed[index])
    }
    return pairs
  } catch {
    return emptyPairs()
  }
}

export function loadPairs(): Array<PairSlot | null> {
  try {
    return readPairs(globalThis.localStorage?.getItem(storageKey) ?? null)
  } catch {
    return emptyPairs()
  }
}

export function savePairs(pairs: Array<PairSlot | null>) {
  try {
    globalThis.localStorage?.setItem(storageKey, JSON.stringify(pairs.slice(0, PAIR_LIMIT)))
  } catch {
    return
  }
}

function emptyPairs(): Array<PairSlot | null> {
  return Array.from({ length: PAIR_LIMIT }, () => null)
}

function asSlot(value: unknown): PairSlot | null {
  if (!value || typeof value !== 'object') return null
  const start = 'start' in value && typeof value.start === 'string' ? value.start : ''
  const end = 'end' in value && typeof value.end === 'string' ? value.end : ''
  if (!isPairRange(start, end)) return null
  return { start, end }
}
