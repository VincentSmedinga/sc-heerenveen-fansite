import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { matchData } from './test-matches'
import { kickoffHourOf, kickoffHoursOf, weekdayOf, weekdaysOf } from './weekdays'

const [first] = matchData.matches
const played = (matchDate: string, goalsFor: number, goalsAgainst: number, values: Partial<PublicMatch> = {}) =>
  ({
    ...first!,
    competition: 'Eredivisie',
    goalsAgainst,
    goalsFor,
    kickoffAt: null,
    matchDate,
    penaltiesAgainst: null,
    penaltiesFor: null,
    status: 'played',
    ...values,
  }) as PublicMatch

describe('weekdaysOf', () => {
  // 24 October 2026 is a Saturday, and 25 October a Sunday.
  const matches = [
    played('2026-10-25', 1, 1),
    played('2026-10-24', 2, 0),
    played('2026-10-17', 0, 1),
    played('2026-10-23', 3, 1),
    played('2026-10-30', 2, 2),
  ]

  it('has a row for each day with a match, in the order of the week, whatever the order of the matches', () => {
    expect(weekdaysOf(matches).rows.map((row) => row.day)).toEqual(['Vrijdag', 'Zaterdag', 'Zondag'])
  })

  it('has no row for a day without a match', () => {
    const days = weekdaysOf(matches).rows.map((row) => row.day)

    for (const day of ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag']) {
      expect(days).not.toContain(day)
    }
  })

  it('counts the played, won, drawn and lost matches and the points of each day', () => {
    expect(weekdaysOf(matches).rows).toEqual([
      { day: 'Vrijdag', drawn: 1, lost: 0, played: 2, points: 4, pointsPerMatch: 2, won: 1 },
      { day: 'Zaterdag', drawn: 0, lost: 1, played: 2, points: 3, pointsPerMatch: 1.5, won: 1 },
      { day: 'Zondag', drawn: 1, lost: 0, played: 1, points: 1, pointsPerMatch: 1, won: 0 },
    ])
  })

  it('counts a win as the season did, two points until 1994/95', () => {
    expect(weekdaysOf(matches, 'all', 2).rows.map((row) => row.points)).toEqual([3, 2, 1])
  })

  it('takes the day from the date, not from the kick-off in UTC', () => {
    // 00:30 on Sunday 25 October in the Netherlands is 23:30 on Saturday in UTC. The date says
    // Sunday, and so does the card. The evening kick-off at 21:00 stays on Saturday.
    const night = played('2026-10-25', 1, 0, { kickoffAt: new Date('2026-10-24T23:30:00Z') })
    const evening = played('2026-10-24', 1, 0, { kickoffAt: new Date('2026-10-24T19:00:00Z') })

    expect(weekdaysOf([night]).rows.map((row) => row.day)).toEqual(['Zondag'])
    expect(weekdaysOf([evening]).rows.map((row) => row.day)).toEqual(['Zaterdag'])
  })

  it('gives the same days in every time zone of the server', () => {
    const before = process.env['TZ']

    try {
      for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'UTC']) {
        process.env['TZ'] = zone

        expect(weekdaysOf([played('2026-10-24', 1, 0)]).rows.map((row) => row.day)).toEqual(['Zaterdag'])
      }
    } finally {
      if (before === undefined) {
        delete process.env['TZ']
      } else {
        process.env['TZ'] = before
      }
    }
  })

  it('counts a match whose date is no day as undated and gives it no row', () => {
    const result = weekdaysOf([played('2026-10-24', 1, 0), played('', 1, 0), played('2026-02-31', 0, 0)])

    expect(result.rows).toEqual([
      { day: 'Zaterdag', drawn: 0, lost: 0, played: 1, points: 3, pointsPerMatch: 3, won: 1 },
    ])
    expect(result.played).toBe(3)
    expect(result.undated).toBe(2)
  })

  it('counts only played matches with a score, of the competition that is chosen', () => {
    const cup = played('2026-10-24', 1, 0, { competition: 'KNVB Beker' })
    const postponed = played('2026-10-24', 1, 0, { status: 'postponed' })
    const noScore = played('2026-10-24', 1, 0, { goalsFor: null })

    expect(weekdaysOf([cup, postponed, noScore], 'all').played).toBe(1)
    expect(weekdaysOf([cup, postponed, noScore], 'league').rows).toEqual([])
    expect(weekdaysOf([cup, played('2026-10-24', 1, 0)], 'cup').rows.map((row) => row.played)).toEqual([1])
  })

  it('counts a cup tie that a shoot-out decided as a win or a loss', () => {
    const tie = played('2026-12-02', 1, 1, { competition: 'KNVB Beker', penaltiesAgainst: 3, penaltiesFor: 4 })

    expect(weekdaysOf([tie], 'cup').rows).toEqual([
      { day: 'Woensdag', drawn: 0, lost: 0, played: 1, points: 3, pointsPerMatch: 3, won: 1 },
    ])
  })

  it('says whether every counted match is a match of the league, which gives the points', () => {
    expect(weekdaysOf(matches).leagueOnly).toBe(true)
    expect(weekdaysOf([...matches, played('2026-10-28', 1, 0, { competition: 'KNVB Beker' })]).leagueOnly).toBe(false)
    expect(
      weekdaysOf([...matches, played('2026-10-28', 1, 0, { competition: 'KNVB Beker' })], 'league').leagueOnly,
    ).toBe(true)
  })
})

describe('weekdayOf', () => {
  it('gives the name of the day of a date, and nothing for a date that is no day', () => {
    expect(weekdayOf('2026-10-24')).toBe('Zaterdag')
    expect(weekdayOf('2026-02-31')).toBeUndefined()
    expect(weekdayOf('')).toBeUndefined()
  })
})

describe('kickoffHourOf', () => {
  const hour = (kickoffAt: string) => kickoffHourOf({ kickoffAt: new Date(kickoffAt) })

  it('gives the hour in Dutch time, in summer and in winter', () => {
    // Summer time is two hours ahead of UTC, winter time one hour.
    expect(hour('2026-08-15T12:00:00Z')).toBe(14)
    expect(hour('2026-12-12T13:00:00Z')).toBe(14)
  })

  it('counts 14:00, 14:30 and 14:59 in the hour 14', () => {
    for (const minutes of ['00', '30', '59']) {
      expect(hour(`2026-08-15T12:${minutes}:00Z`)).toBe(14)
      expect(hour(`2026-12-12T13:${minutes}:00Z`)).toBe(14)
    }

    expect(hour('2026-12-12T14:00:00Z')).toBe(15)
  })

  it('gives the same hour in every time zone of the server, and nothing without a kick-off', () => {
    const before = process.env['TZ']

    try {
      for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'UTC']) {
        process.env['TZ'] = zone

        expect(hour('2026-08-15T12:00:00Z')).toBe(14)
      }
    } finally {
      if (before === undefined) {
        delete process.env['TZ']
      } else {
        process.env['TZ'] = before
      }
    }

    expect(kickoffHourOf({ kickoffAt: null })).toBeUndefined()
  })
})

describe('kickoffHoursOf', () => {
  // In winter time: 20:00, 12:15, 14:30, 14:00 and one match without a kick-off.
  const matches = [
    played('2026-12-05', 1, 1, { kickoffAt: new Date('2026-12-05T19:00:00Z') }),
    played('2026-12-06', 2, 0, { kickoffAt: new Date('2026-12-06T11:15:00Z') }),
    played('2026-12-12', 0, 1, { kickoffAt: new Date('2026-12-12T13:30:00Z') }),
    played('2026-12-13', 3, 1, { kickoffAt: new Date('2026-12-13T13:00:00Z') }),
    played('2026-12-19', 3, 0),
  ]

  it('has a row for each hour with a match, from early to late, and none without a kick-off', () => {
    expect(kickoffHoursOf(matches)).toEqual([
      { drawn: 0, hour: 12, lost: 0, played: 1, points: 3, pointsPerMatch: 3, won: 1 },
      { drawn: 0, hour: 14, lost: 1, played: 2, points: 3, pointsPerMatch: 1.5, won: 1 },
      { drawn: 1, hour: 20, lost: 0, played: 1, points: 1, pointsPerMatch: 1, won: 0 },
    ])
  })

  it('counts only played matches with a score, of the competition that is chosen', () => {
    const cup = played('2026-12-16', 1, 0, {
      competition: 'KNVB Beker',
      kickoffAt: new Date('2026-12-16T17:45:00Z'),
    })
    const postponed = played('2026-12-16', 1, 0, {
      kickoffAt: new Date('2026-12-16T17:45:00Z'),
      status: 'postponed',
    })

    expect(kickoffHoursOf([cup, postponed], 'all').map((row) => row.played)).toEqual([1])
    expect(kickoffHoursOf([cup, postponed], 'league')).toEqual([])
    expect(kickoffHoursOf([cup], 'cup').map((row) => row.hour)).toEqual([18])
  })

  it('counts a win as the season did, two points until 1994/95', () => {
    expect(kickoffHoursOf(matches, 'all', 2).map((row) => row.points)).toEqual([2, 2, 1])
  })
})
