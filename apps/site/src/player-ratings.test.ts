import { describe, expect, it } from 'vitest'

import {
  gradeText,
  oneSeasonRatingPerPlayer,
  playerRatingListOf,
  playerRatingsOf,
  type RatingRow,
} from './player-ratings'

let nextMatch = 1

/** A made-up average of the player in a match of a season. */
const row = (season: string, matchDate: string, average: number, ratingCount: number, extra: Partial<RatingRow> = {}) =>
  ({
    average,
    clubSlug: 'oefenstad',
    competition: 'Eredivisie',
    goalsAgainst: 1,
    goalsFor: 3,
    home: true,
    matchDate,
    matchId: nextMatch++,
    opponent: 'Oefenstad',
    ratingCount,
    round: `Speelronde ${nextMatch}`,
    season,
    source: 'fans',
    ...extra,
  }) satisfies RatingRow

describe('the ratings of a player', () => {
  it('writes a grade with a decimal comma', () => {
    expect(gradeText(7.25)).toBe('7,3')
    expect(gradeText(6)).toBe('6,0')
  })

  it('works the season rating out from every rating, not from the averages of the matches', () => {
    const ratings = playerRatingsOf(
      [
        row('2026/27', '2026-08-01', 9, 5),
        row('2026/27', '2026-08-08', 6, 5),
        row('2026/27', '2026-08-15', 6, 5),
        // Too few ratings for a match of the count, but the ratings count.
        row('2026/27', '2026-08-22', 3, 3),
      ],
      [],
      new Set(),
    )

    // (45 + 30 + 30 + 9) / 18 = 6,33 and not the average of 9, 6, 6 and 3.
    expect(ratings?.seasons).toEqual([{ average: '6,3', count: 18, matches: 3, season: '2026/27' }])
  })

  it('leaves out a season with fewer than three matches of five ratings, old or new', () => {
    const ratings = playerRatingsOf(
      [
        row('2003/04', '2003-09-01', 7, 20, { source: 'oude-fansite' }),
        row('2003/04', '2003-09-08', 7, 20, { source: 'oude-fansite' }),
        row('2003/04', '2003-09-15', 7, 4, { source: 'oude-fansite' }),
        row('2004/05', '2004-09-01', 7, 20, { source: 'oude-fansite' }),
        row('2004/05', '2004-09-08', 7, 20, { source: 'oude-fansite' }),
        row('2004/05', '2004-09-15', 7, 20, { source: 'oude-fansite' }),
      ],
      [],
      new Set(),
    )

    expect(ratings?.seasons.map(({ season }) => season)).toEqual(['2004/05'])
  })

  it('shows nothing for a player without enough ratings', () => {
    expect(playerRatingsOf([], [], new Set())).toBeUndefined()
    expect(playerRatingsOf([row('2026/27', '2026-08-01', 7, 9)], [], new Set())).toBeUndefined()
  })

  it('has old and new seasons with the newest first, the source line only for the old numbers', () => {
    const matches = (season: string, year: number, source: RatingRow['source']) =>
      ['01', '08', '15'].map((day) => row(season, `${year}-09-${day}`, 7, 10, { source }))
    const both = playerRatingsOf(
      [...matches('2005/06', 2005, 'oude-fansite'), ...matches('2026/27', 2026, 'fans')],
      [],
      new Set(),
    )
    const current = playerRatingsOf(matches('2026/27', 2026, 'fans'), [], new Set())

    expect(both?.seasons.map(({ season }) => season)).toEqual(['2026/27', '2005/06'])
    expect(both?.oldSource).toBe(true)
    expect(current?.oldSource).toBe(false)
  })

  it('has a season with only a season rating, with no matches and no count', () => {
    const ratings = playerRatingsOf(
      [],
      [
        { average: 6.8, season: '2000/01' },
        { average: 7.1, season: '1999/00' },
      ],
      new Set(),
    )

    expect(ratings?.seasons).toEqual([
      { average: '6,8', count: undefined, matches: undefined, season: '2000/01' },
      { average: '7,1', count: undefined, matches: undefined, season: '1999/00' },
    ])
    expect(ratings?.seasonOnly).toBe(true)
    expect(ratings?.oldSource).toBe(true)
  })

  it('lists the last five matches with five ratings, the newest first, and marks the Útblinker', () => {
    const rows = [
      row('2026/27', '2026-08-01', 6, 8),
      row('2026/27', '2026-08-08', 7, 8),
      row('2026/27', '2026-08-15', 7.8, 8, { goalsAgainst: 2, goalsFor: 2, home: false, opponent: 'Ajax' }),
      row('2026/27', '2026-08-22', 5, 3),
      row('2026/27', '2026-08-29', 6.5, 8),
      row('2026/27', '2026-09-05', 6.5, 8),
      row('2026/27', '2026-09-12', 6.5, 8),
    ]
    const ratings = playerRatingsOf(rows, [], new Set([rows[2]!.matchId]))

    expect(ratings?.last.map(({ average }) => average)).toEqual(['6,5', '6,5', '6,5', '7,8', '7,0'])
    expect(ratings?.last.map(({ winner }) => winner)).toEqual([false, false, false, true, false])
    expect(ratings?.last[3]?.match).toMatchObject({ goalsAgainst: 2, goalsFor: 2, home: false, opponent: 'Ajax' })
    expect(ratings?.last[0]?.match).toMatchObject({ goalsAgainst: 1, goalsFor: 3, home: true, opponent: 'Oefenstad' })
  })

  it('has the five best matches: two decimals, then more ratings, then the newest (#2728)', () => {
    const rows = [
      row('2002/03', '2002-09-01', 7.44, 8),
      row('2002/03', '2002-09-08', 8.86, 8),
      row('2002/03', '2002-09-15', 8.91, 8),
      // The same average: more ratings first, then the newest.
      row('2002/03', '2002-09-22', 8.2, 20),
      row('2002/03', '2002-09-29', 8.2, 9),
      row('2003/04', '2003-09-06', 8.2, 9),
      // Too few ratings to count.
      row('2003/04', '2003-09-13', 9.9, 4),
    ]
    const ratings = playerRatingsOf(rows, [], new Set([rows[2]!.matchId]))

    expect(ratings?.best.map(({ day }) => day)).toEqual([
      '2002-09-15',
      '2002-09-08',
      '2002-09-22',
      '2003-09-06',
      '2002-09-29',
    ])
    expect(ratings?.best.map(({ winner }) => winner)).toEqual([true, false, false, false, false])
  })

  it('has all of the best matches when there are fewer than five', () => {
    const rows = [1, 2, 3].map((day) => row('2002/03', `2002-09-0${day}`, 6 + day, 8))

    expect(playerRatingsOf(rows, [], new Set())?.best.map(({ average }) => average)).toEqual(['9,0', '8,0', '7,0'])
  })
})

describe('oneSeasonRatingPerPlayer (#2430)', () => {
  const stored = (id: number, name: string, playerId: null | number, season = '1999/00') => ({
    id,
    name,
    playerId,
    playerName: playerId === null ? null : 'Jan Testman',
    season,
  })

  it('shows of two ratings of one player and season the one under his name, else the oldest', () => {
    const rows = [
      stored(1, 'Johan Testman', 7),
      stored(2, 'Jan Testman', 7),
      stored(3, 'Johan Testman', 8, '2000/01'),
      stored(4, 'J. Testman', 8, '2000/01'),
      stored(5, 'Onbekend Een', null),
      stored(6, 'Onbekend Twee', null),
    ]

    expect(
      oneSeasonRatingPerPlayer(rows)
        .map((row) => row.id)
        .toSorted((a, b) => a - b),
    ).toEqual([2, 3, 5, 6])
  })
})

describe('every rating of a player (#2647)', () => {
  it('has each match that counts, per season, the newest first', () => {
    const rows = [
      row('2025/26', '2025-09-01', 6, 5),
      row('2025/26', '2025-10-01', 7, 8),
      row('2026/27', '2026-08-01', 8, 5),
      // Too few ratings: not on the page.
      row('2026/27', '2026-08-08', 9, 4),
    ]
    const list = playerRatingListOf(rows, new Set([rows[1]!.matchId]))

    expect(
      list?.seasons.map(({ matches, season }) => [
        season,
        matches.map(({ average, match, winner }) => [match.matchDate, average, winner]),
      ]),
    ).toEqual([
      ['2026/27', [['2026-08-01', '8,0', false]]],
      [
        '2025/26',
        [
          ['2025-10-01', '7,0', true],
          ['2025-09-01', '6,0', false],
        ],
      ],
    ])
  })

  it('has nothing when no match counts', () => {
    expect(playerRatingListOf([row('2026/27', '2026-08-01', 8, 4)], new Set())).toBeUndefined()
  })

  it('keeps every rating of a season, also of a match with too few to be shown', () => {
    const rows = [row('2026/27', '2026-08-01', 8, 10), row('2026/27', '2026-08-02', 5, 2)]

    expect(playerRatingListOf(rows, new Set())?.seasons[0]?.ratings).toEqual([
      { average: 8, competition: 'Eredivisie', ratingCount: 10 },
      { average: 5, competition: 'Eredivisie', ratingCount: 2 },
    ])
  })

  it('counts on the card the matches that the page lists', () => {
    const rows = ['01', '02', '03', '04', '05', '06', '07'].map((day) => row('2026/27', `2026-08-${day}`, 7, 6))

    expect(playerRatingsOf(rows, [], new Set())).toMatchObject({ total: 7 })
    expect(playerRatingsOf(rows, [], new Set())?.last).toHaveLength(5)
  })
})
