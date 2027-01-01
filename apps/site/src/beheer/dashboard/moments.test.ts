import { describe, expect, it } from 'vitest'

import { dayWord, fromMoment, kickoffMoment, oldestMoment, sinceMoment } from './moments'

const now = new Date('2027-01-01T11:00:00Z')

describe('the moments of the dashboard', () => {
  it('names the days around today, and other days by their date', () => {
    expect(dayWord('2027-01-01', now)).toBe('vandaag')
    expect(dayWord('2026-12-31', now)).toBe('gisteren')
    expect(dayWord('2027-01-02', now)).toBe('morgen')
    expect(dayWord('2027-03-04', now)).toBe('4 maart')
    expect(dayWord('2026-12-30', now)).toBe('30 december 2026')
  })

  it('takes the day and the time by the Dutch clock', () => {
    // 23:30 UTC on the 31st is 00:30 on the 1st in the Netherlands.
    expect(sinceMoment(new Date('2026-12-31T23:30:00Z'), now)).toBe('sinds vandaag 00:30')
    expect(fromMoment(new Date('2026-12-31T12:00:00Z'), now)).toBe('van gisteren')
  })

  it('counts the age of the oldest in calendar days', () => {
    expect(oldestMoment(new Date('2027-01-01T08:00:00Z'), now)).toBe('oudste van vandaag')
    expect(oldestMoment(new Date('2026-12-31T08:00:00Z'), now)).toBe('oudste 1 dag')
    expect(oldestMoment(new Date('2026-12-30T08:00:00Z'), now)).toBe('oudste 2 dagen')
  })

  it('gives the kick-off, the day alone without one, and nothing without either', () => {
    expect(kickoffMoment('2027-01-02', new Date('2027-01-02T15:45:00Z'), now)).toBe('morgen 16:45')
    expect(kickoffMoment('2027-01-02', null, now)).toBe('morgen')
    expect(kickoffMoment(null, null, now)).toBeUndefined()
  })
})
