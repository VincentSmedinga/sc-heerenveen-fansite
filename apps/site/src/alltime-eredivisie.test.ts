import { describe, expect, it } from 'vitest'

import { allTimeTableOf, clubNameNowOf, type StandingFigures } from './alltime-eredivisie'

/** A row of a final table, with three points for a win unless the season gave two. */
function row(season: string, club: string, won: number, drawn: number, over: Partial<StandingFigures> = {}) {
  const perWin = season <= '1994/95' ? 2 : 3

  return {
    club,
    competition: 'Eredivisie',
    drawn,
    goalsAgainst: 20,
    goalsFor: 30,
    lost: 34 - won - drawn,
    played: 34,
    points: won * perWin + drawn - (over.pointsDeducted ?? 0),
    pointsDeducted: 0,
    season,
    won,
    ...over,
  } satisfies StandingFigures
}

const same = (name: string) => name
const tableOf = (rows: StandingFigures[]) => allTimeTableOf(rows, same, '2026/27')

describe('the table of all our Eredivisie seasons', () => {
  it('adds up the points of the final standings: two for a win up to 1994/95, and after a deduction', () => {
    const table = tableOf([
      row('1994/95', 'sc Heerenveen', 10, 4),
      row('1995/96', 'sc Heerenveen', 10, 4, { pointsDeducted: 6 }),
    ])

    expect(table.clubs).toEqual([
      {
        club: 'sc Heerenveen',
        drawn: 8,
        goalsAgainst: 40,
        goalsFor: 60,
        lost: 40,
        ours: true,
        place: 1,
        played: 68,
        // 10 × 2 + 4 in 1994/95 and 10 × 3 + 4 − 6 in 1995/96.
        points: 52,
        pointsDeducted: 6,
        seasons: 2,
        won: 20,
      },
    ])
    expect(table.seasons).toEqual(['1994/95', '1995/96'])
  })

  it('does not count the season going on or a season in the Eerste divisie', () => {
    const table = tableOf([
      row('1991/92', 'Testclub', 30, 0, { competition: 'Eerste divisie' }),
      row('2025/26', 'Testclub', 10, 0),
      row('2026/27', 'Testclub', 20, 0),
    ])

    expect(table.seasons).toEqual(['2025/26'])
    expect(table.clubs).toMatchObject([{ club: 'Testclub', points: 30, seasons: 1 }])
  })

  it('orders by points, goal difference and goals scored, and lets clubs level on all three share a place', () => {
    const table = tableOf([
      row('2025/26', 'Zeta', 10, 0, { goalsAgainst: 20, goalsFor: 30 }),
      row('2025/26', 'Alfa', 10, 0, { goalsAgainst: 20, goalsFor: 30 }),
      row('2025/26', 'Meer doelpunten', 10, 0, { goalsAgainst: 40, goalsFor: 50 }),
      row('2025/26', 'Beter saldo', 10, 0, { goalsAgainst: 10, goalsFor: 30 }),
      row('2025/26', 'Meer punten', 11, 0, { goalsAgainst: 90, goalsFor: 10 }),
      row('2025/26', 'Laatste', 1, 0),
    ])

    expect(table.clubs.map(({ club, place }) => [place, club])).toEqual([
      [1, 'Meer punten'],
      [2, 'Beter saldo'],
      [3, 'Meer doelpunten'],
      [4, 'Alfa'],
      [4, 'Zeta'],
      [6, 'Laatste'],
    ])
  })

  it('has no clubs and no seasons without a final table', () => {
    expect(tableOf([])).toEqual({ clubs: [], seasons: [] })
  })
})

describe('the name a club of a table has now', () => {
  const spellings = [
    { club: 'NAC Breda', spelling: 'NAC Breda' },
    { club: 'FC Dordrecht', spelling: 'FC Dordrecht' },
    // Until the import merges them, the database has a club of its own for the old name.
    { club: "Dordrecht '90", spelling: "Dordrecht '90" },
    { club: 'MVV', spelling: 'MVV' },
    { club: 'NAC Breda', spelling: 'NAC' },
  ]
  const book = { nameOn: (name: string) => (name === 'MVV' ? 'MVV Maastricht' : name) }
  const nameOf = clubNameNowOf(spellings, book, '2026-12-13')

  it('puts two names of one club in one row', () => {
    const table = allTimeTableOf([row('2024/25', 'NAC', 10, 0), row('2025/26', 'NAC Breda', 10, 0)], nameOf, '2026/27')

    expect(table.clubs).toMatchObject([{ club: 'NAC Breda', points: 60, seasons: 2 }])
  })

  it("counts Dordrecht '90 as FC Dordrecht, also before the clubs are merged", () => {
    expect(nameOf("Dordrecht '90")).toBe('FC Dordrecht')
    expect(nameOf('FC Dordrecht')).toBe('FC Dordrecht')
  })

  it('takes the name of now from the list of names of a club', () => {
    expect(nameOf('MVV')).toBe('MVV Maastricht')
  })

  it('keeps a spelling that no club has', () => {
    expect(nameOf('sc Heerenveen')).toBe('sc Heerenveen')
  })
})
