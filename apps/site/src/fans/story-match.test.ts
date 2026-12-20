import { describe, expect, it } from 'vitest'

import { storyMatchDay, storyMatchMoment } from './story-match'

const match = { competition: 'Eredivisie' as const, matchDate: '2026-12-19' }
const now = new Date('2026-12-19T19:00:00Z')

describe('storyMatchMoment (issue 2230)', () => {
  it.each(['played', 'result_unknown'] as const)('has the year and no weekday for a %s match', (status) => {
    expect(storyMatchMoment({ ...match, status }, now)).toBe('19 december 2026 · Eredivisie')
  })

  it('keeps the weekday and leaves this year out for a match that is not played yet', () => {
    expect(storyMatchMoment({ ...match, status: 'scheduled' }, now)).toBe('Zaterdag 19 december · Eredivisie')
  })

  it('adds the year for a match not played yet in another year, counted in Dutch time', () => {
    const newYear = new Date('2026-12-31T23:30:00Z')

    expect(storyMatchMoment({ ...match, status: 'scheduled' }, newYear)).toBe('Zaterdag 19 december 2026 · Eredivisie')
  })
})

describe('storyMatchDay (issue 2232)', () => {
  it('is the day alone, with a weekday only for a match that is not played yet', () => {
    expect(storyMatchDay({ ...match, status: 'played' }, now)).toBe('19 december 2026')
    expect(storyMatchDay({ ...match, status: 'scheduled' }, now)).toBe('zaterdag 19 december')
  })
})
