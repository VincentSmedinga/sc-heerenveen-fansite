import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { textSortName } from './player-name'
import { comparedRefereesOf, refereesOf } from './referees'

const match = (referee: null | string, goalsFor: number, goalsAgainst: number, extra = {}) =>
  ({
    competition: 'Eredivisie',
    goalsAgainst,
    goalsFor,
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee,
    refereeCountry: null,
    refereeFamilyName: referee === null ? null : textSortName(referee),
    refereeGivenName: null,
    status: 'played',
    ...extra,
  }) as unknown as PublicMatch

const times = (count: number, referee: string, goalsFor = 1, goalsAgainst = 0) =>
  Array.from({ length: count }, () => match(referee, goalsFor, goalsAgainst))

const matches = [
  match('Bas Nijhuis', 2, 1),
  match('Bas Nijhuis', 1, 1),
  match('Danny Makkelie', 0, 1),
  match('Danny Makkelie', 3, 0),
  match('Pol van Boekel', 1, 0),
  match(null, 1, 0),
  match('Bas Nijhuis', 4, 0, { status: 'scheduled' }),
  match('Ruud Bossen', 2, 0, { competition: 'KNVB Beker' }),
]

describe('refereesOf', () => {
  it('counts the matches, wins, draws and losses under each referee, the most points per match first', () => {
    expect(refereesOf(matches, 'all').rows).toEqual([
      { drawn: 0, lost: 0, name: 'Pol van Boekel', played: 1, sortName: 'Boekel', won: 1 },
      { drawn: 0, lost: 0, name: 'Ruud Bossen', played: 1, sortName: 'Bossen', won: 1 },
      { drawn: 1, lost: 0, name: 'Bas Nijhuis', played: 2, sortName: 'Nijhuis', won: 1 },
      { drawn: 0, lost: 1, name: 'Danny Makkelie', played: 2, sortName: 'Makkelie', won: 1 },
    ])
  })

  it('puts the most matches first when the points per match are equal, then the last name', () => {
    const { rows } = refereesOf(
      [match('A Zwart', 1, 0), match('B Aap', 1, 0), match('C Aap', 1, 0), match('C Aap', 1, 0)],
      'all',
    )

    expect(rows.map(({ name }) => name)).toEqual(['C Aap', 'B Aap', 'A Zwart'])
  })

  it('orders on the points of the season: two for a win can turn the order round', () => {
    // Two wins and three defeats are 1,20 per match with three points for a win and 0,80 with
    // two, and five draws are 1,00 either way.
    const both = [...times(2, 'A Wint'), ...times(3, 'A Wint', 0, 1), ...times(5, 'B Gelijk', 1, 1)]
    const names = (pointsPerWin?: 2 | 3) =>
      refereesOf(both, 'all', pointsPerWin === undefined ? {} : { pointsPerWin }).rows.map(({ name }) => name)

    expect(names()).toEqual(['A Wint', 'B Gelijk'])
    expect(names(2)).toEqual(['B Gelijk', 'A Wint'])
    expect(refereesOf(both, 'all', { pointsPerWin: 2, top: 1 }).rows.map(({ name }) => name)).toEqual(['B Gelijk'])
  })

  it('counts a shoot-out as the table does, a win or a loss for the one who took it', () => {
    const { rows } = refereesOf([match('A Een', 1, 1, { penaltiesAgainst: 3, penaltiesFor: 4 })], 'all')

    expect(rows).toEqual([{ drawn: 0, lost: 0, name: 'A Een', played: 1, sortName: 'Een', won: 1 }])
  })

  it('says how many played matches have a referee, and leaves the matches still to play out', () => {
    expect(refereesOf(matches, 'all')).toMatchObject({ known: 6, played: 7, referees: 4 })
  })

  it('follows the choice of competition', () => {
    expect(refereesOf(matches, 'league')).toMatchObject({ known: 5, played: 6, referees: 3 })
  })

  it('shows two spellings of a name as two referees', () => {
    const { rows } = refereesOf([match('B. Nijhuis', 1, 0), match('Bas Nijhuis', 1, 0)], 'all')

    expect(rows.map(({ name }) => name)).toEqual(['B. Nijhuis', 'Bas Nijhuis'])
  })

  it('keeps every name that shares the last place of the top, on points per match and matches', () => {
    const many = [
      ...times(7, 'A Eerste'),
      ...times(6, 'B Tweede'),
      ...times(6, 'C Derde'),
      ...times(5, 'D Vierde'),
      ...times(5, 'E Vijfde', 0, 1),
    ]
    const { referees, rows } = refereesOf(many, 'all', { top: 2 })

    expect(rows.map(({ name }) => name)).toEqual(['A Eerste', 'C Derde', 'B Tweede'])
    expect(referees).toBe(5)
  })

  it('counts for a top only the referees with at least 5 matches, in the total too', () => {
    // One and four wins beat five losses on points, but are too few matches.
    const few = [...times(1, 'Een Keer'), ...times(4, 'Vier Keer'), ...times(5, 'Vijf Keer', 0, 1)]
    const top = refereesOf(few, 'all', { top: 5 })

    expect(top.rows.map(({ name }) => name)).toEqual(['Vijf Keer'])
    expect(top).toMatchObject({ known: 10, played: 10, referees: 1 })
    // A season shows everyone.
    expect(refereesOf(few, 'all')).toMatchObject({ referees: 3 })
    expect(refereesOf(few, 'all').rows).toHaveLength(3)
  })

  it('counts the 5 matches in the chosen competition', () => {
    const mixed = [...times(4, 'Vier Competitie'), match('Vier Competitie', 1, 0, { competition: 'KNVB Beker' })]

    expect(refereesOf(mixed, 'all', { top: 5 }).referees).toBe(1)
    expect(refereesOf(mixed, 'league', { top: 5 })).toMatchObject({ known: 4, referees: 0, rows: [] })
  })

  it('has no rows when no match has a referee', () => {
    expect(refereesOf([match(null, 1, 0)], 'all')).toMatchObject({ known: 0, played: 1, referees: 0, rows: [] })
  })
})

describe('comparedRefereesOf', () => {
  const inSeason = (season: string, count: number, referee: string) =>
    times(count, referee).map((item) => ({ ...item, season }))

  it('has every referee with at least 5 matches, and leaves out one with 4', () => {
    const { known, referees, rows } = comparedRefereesOf(
      [...inSeason('2001/02', 5, 'A Vijf'), ...inSeason('2001/02', 4, 'B Vier'), ...inSeason('2001/02', 6, 'C Zes')],
      'all',
    )

    expect(rows.map(({ name }) => name)).toEqual(['C Zes', 'A Vijf'])
    expect(referees).toBe(2)
    expect(known).toBe(15)
  })

  it('says that a season gave two points only when a referee it compares has a match in it', () => {
    const points = (matches: ReturnType<typeof inSeason>) => comparedRefereesOf(matches, 'all').points

    expect(points([...inSeason('2001/02', 5, 'A Vijf'), ...inSeason('1994/95', 1, 'B Een')])).toEqual({
      includesTwoPointSeasons: false,
      perWin: 3,
    })
    expect(points([...inSeason('2001/02', 4, 'A Vijf'), ...inSeason('1994/95', 1, 'A Vijf')])).toEqual({
      includesTwoPointSeasons: true,
      perWin: 3,
    })
  })
})
