import { describe, expect, it } from 'vitest'

import { formatTime } from './time'

describe('formatTime', () => {
  it('writes the time by the Dutch clock in winter time, an hour ahead of UTC', () => {
    expect(formatTime(new Date('2026-11-21T19:00:00Z'))).toBe('20:00')
  })

  it('writes the time by the Dutch clock in summer time, two hours ahead of UTC', () => {
    expect(formatTime(new Date('2026-07-05T18:00:00Z'))).toBe('20:00')
  })

  it('writes midnight as 00:00, not as 24:00', () => {
    expect(formatTime(new Date('2026-11-20T23:00:00Z'))).toBe('00:00')
  })

  it('writes a time before ten with two digits for the hour', () => {
    expect(formatTime(new Date('2026-12-13T06:05:00Z'))).toBe('07:05')
  })

  it('takes a moment in milliseconds too', () => {
    expect(formatTime(Date.parse('2026-11-21T15:45:00Z'))).toBe('16:45')
  })
})
