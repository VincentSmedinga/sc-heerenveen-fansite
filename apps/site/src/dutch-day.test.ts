import { describe, expect, it } from 'vitest'

import { dutchDay } from './dutch-day'

describe('dutchDay', () => {
  it('is the day in Dutch time: just after midnight there is a new day', () => {
    expect(dutchDay(new Date('2026-11-01T22:59:00Z'))).toBe('2026-11-01')
    expect(dutchDay(new Date('2026-11-01T23:01:00Z'))).toBe('2026-11-02')
  })
})
