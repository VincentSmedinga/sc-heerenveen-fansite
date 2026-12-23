import { describe, expect, it } from 'vitest'

import { matchMeta } from './match-format'

const now = new Date('2026-12-01T12:00:00Z')

const match: Parameters<typeof matchMeta>[0] = {
  competition: 'KNVB Beker',
  dateText: null,
  kickoffAt: new Date('2027-01-09T20:00:00Z'),
  matchDate: '2027-01-09',
  round: 'Kwartfinale',
  status: 'scheduled',
}

describe('the line above the result of a match', () => {
  it('has the day, then the competition and the round with a small letter', () => {
    expect(matchMeta({ ...match, status: 'played' }, now, true)).toEqual({
      date: 'za 9 jan 2027',
      dateTime: '2027-01-09',
      rest: ' · KNVB Beker, kwartfinale',
    })
  })

  it('ends with the kick-off for a match that is not played', () => {
    expect(matchMeta(match, now, false)).toEqual({
      date: 'za 9 jan 2027',
      dateTime: '2027-01-09T20:00:00.000Z',
      rest: ' · KNVB Beker, kwartfinale · 21:00',
    })
  })

  it('has no time without a known kick-off, and no comma without a round', () => {
    const meta = matchMeta({ ...match, dateText: '9-11 januari 2027', kickoffAt: null, round: '' }, now, false)

    expect(meta.date).toBe('weekend 9–11 januari')
    expect(meta.rest).toBe(' · KNVB Beker')
  })
})
