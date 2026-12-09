import { describe, expect, it } from 'vitest'

import { isPairRange, normalizePairs } from './pairSlots.ts'

describe('lesson pair slots', () => {
  it('keeps up to five valid ranges', () => {
    expect(
      normalizePairs([
        { start: '08:30', end: '10:05' },
        { start: '10:15', end: '11:50' },
        { start: '12:00', end: '12:00' },
        { start: '18:00', end: '17:00' },
        null,
        { start: '19:00', end: '20:00' },
      ]),
    ).toEqual([
      { start: '08:30', end: '10:05' },
      { start: '10:15', end: '11:50' },
      null,
      null,
      null,
    ])
  })

  it('ignores a broken stored list', () => {
    expect(normalizePairs('not-json')).toEqual([null, null, null, null, null])
    expect(normalizePairs(null)).toEqual([null, null, null, null, null])
  })

  it('accepts only a later end on the same day', () => {
    expect(isPairRange('09:00', '10:30')).toBe(true)
    expect(isPairRange('10:30', '10:30')).toBe(false)
    expect(isPairRange('11:00', '10:30')).toBe(false)
    expect(isPairRange('9:00', '10:30')).toBe(false)
  })
})
