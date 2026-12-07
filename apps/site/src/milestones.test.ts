import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import {
  type LeagueTotals,
  leagueTotalsOf,
  milestoneName,
  milestoneShortName,
  milestonesOf,
  nextMilestoneName,
} from './milestones'
import { earlierResults } from './test-results'

const [base] = earlierResults as [AllMatch]

/** The date of the nth match of a season: a day each, so the days are in the order of play. */
const dayOf = (n: number) =>
  `2000-${String(1 + Math.floor((n - 1) / 28)).padStart(2, '0')}-${String(((n - 1) % 28) + 1).padStart(2, '0')}`

/** `count` matches of the Eredivisie in a season, each a win by one goal unless `own` says. */
const league = (season: string, count: number, own: (n: number) => Partial<AllMatch> = () => ({})): AllMatch[] =>
  Array.from({ length: count }, (_, index) => ({
    ...base,
    competition: 'Eredivisie' as const,
    goalsAgainst: 0,
    goalsFor: 1,
    matchDate: dayOf(index + 1),
    opponent: `Tegenstander ${index + 1}`,
    season,
    status: 'played' as const,
    ...own(index + 1),
  }))

const totals = (season: string, played: number, won = 0, goalsFor = 0): LeagueTotals => ({
  goalsFor,
  played,
  season,
  won,
})

const rowOf = (result: ReturnType<typeof milestonesOf>, kind: string, number: number) =>
  result.rows.find((row) => row.kind === kind && row.number === number)

describe('milestonesOf', () => {
  it('names the match in the middle of a season in which the total reaches the number', () => {
    const result = milestonesOf([totals('1999/00', 200), totals('2000/01', 100)], league('2000/01', 100))

    // 200 matches before, so the 250th is the 50th of the season.
    expect(rowOf(result, 'matches', 250)).toMatchObject({ match: { opponent: 'Tegenstander 50' }, season: '2000/01' })
  })

  it('names the last match of a season when the total reaches the number exactly there', () => {
    const result = milestonesOf([totals('1999/00', 200), totals('2000/01', 50)], league('2000/01', 50))

    expect(rowOf(result, 'matches', 250)).toMatchObject({ match: { opponent: 'Tegenstander 50' }, season: '2000/01' })
  })

  it('names the first match of a season when the number is the first match of it', () => {
    const result = milestonesOf([totals('1999/00', 249), totals('2000/01', 30)], league('2000/01', 30))

    expect(rowOf(result, 'matches', 250)).toMatchObject({ match: { opponent: 'Tegenstander 1' } })
  })

  it('puts the matches in order of their day, whatever the order they come in', () => {
    const matches = league('2000/01', 30).toReversed()

    expect(rowOf(milestonesOf([totals('1999/00', 240), totals('2000/01', 30)], matches), 'matches', 250)).toMatchObject(
      {
        match: { opponent: 'Tegenstander 10' },
      },
    )
  })

  it('names only the season when the season has fewer matches with a result than the standings count', () => {
    // 2007/08 has a standing and no matches of the Eredivisie.
    const result = milestonesOf([totals('2006/07', 200), totals('2007/08', 100)], league('2006/07', 200))

    expect(rowOf(result, 'matches', 250)).toEqual({ kind: 'matches', match: undefined, number: 250, season: '2007/08' })
  })

  it('does not count a match that has no result or is of another competition', () => {
    const matches = [
      ...league('2000/01', 30),
      ...league('2000/01', 5, () => ({ competition: 'KNVB Beker' as const })),
      ...league('2000/01', 2, () => ({ goalsAgainst: null, goalsFor: null, status: 'scheduled' as const })),
    ]

    expect(rowOf(milestonesOf([totals('1999/00', 240), totals('2000/01', 30)], matches), 'matches', 250)).toMatchObject(
      {
        match: { opponent: 'Tegenstander 10' },
      },
    )
  })

  it('counts a win only when we scored more, and gives the match of the win', () => {
    // The 2nd match is a draw, so the wins of the season are the matches 1, 3, 4 and so on,
    // and with 97 before, the 100th win is the 3rd win of the season: the 4th match.
    const matches = league('2000/01', 10, (n) => (n === 2 ? { goalsAgainst: 1 } : {}))
    const result = milestonesOf([totals('1999/00', 100, 97), totals('2000/01', 10, 9)], matches)

    expect(rowOf(result, 'wins', 100)).toMatchObject({ match: { opponent: 'Tegenstander 4' }, season: '2000/01' })
  })

  it('names the match in which the goals reach the number, not a goal of it', () => {
    const matches = league('2000/01', 5, (n) => ({ goalsFor: n })) // 1, 2, 3, 4, 5
    const result = milestonesOf([totals('1999/00', 100, 0, 494), totals('2000/01', 5, 0, 15)], matches)

    // 494 + 1 + 2 + 3 = 500 in the 3rd match.
    expect(rowOf(result, 'goals', 500)).toMatchObject({ match: { opponent: 'Tegenstander 3' } })
  })

  it('has no row for a number that has not been reached', () => {
    const result = milestonesOf([totals('2000/01', 100, 50, 200)], league('2000/01', 100))

    expect(result.rows).toEqual([])
  })

  it('has the rows in the order of the card: matches, then wins, then goals', () => {
    const result = milestonesOf([totals('2000/01', 1200, 500, 2100)], [])

    expect(result.rows.map(({ kind, number }) => `${kind} ${number}`)).toEqual([
      'matches 250',
      'matches 500',
      'matches 750',
      'matches 1000',
      'wins 100',
      'wins 200',
      'wins 300',
      'wins 400',
      'goals 500',
      'goals 1000',
      'goals 1500',
      'goals 2000',
    ])
  })

  it('counts the seasons in the order they were played, whatever the order they come in', () => {
    const result = milestonesOf([totals('2000/01', 100), totals('1999/00', 200)], league('2000/01', 100))

    expect(rowOf(result, 'matches', 250)).toMatchObject({ match: { opponent: 'Tegenstander 50' } })
  })

  describe('the milestone that is next', () => {
    it('is the one with the fewest to go, of the three kinds', () => {
      expect(milestonesOf([totals('2000/01', 1161, 456, 1890)], []).next).toEqual({
        kind: 'wins',
        number: 500,
        remaining: 44,
      })
    })

    it('says one to go when it is one away', () => {
      expect(milestonesOf([totals('2000/01', 249, 10, 20)], []).next).toEqual({
        kind: 'matches',
        number: 250,
        remaining: 1,
      })
    })

    it('goes on to the next number when the total is exactly on one', () => {
      expect(milestonesOf([totals('2000/01', 250, 10, 20)], []).next).toMatchObject({ number: 100, remaining: 90 })
    })

    it('is none without a season', () => {
      expect(milestonesOf([], []).next).toBeUndefined()
    })
  })
})

describe('leagueTotalsOf', () => {
  it('leaves a season in the Eerste divisie out of the totals and names it apart', () => {
    const rows = [
      { ...totals('1991/92', 34, 20, 70), competition: 'Eerste divisie' as const },
      { ...totals('1992/93', 34, 20, 70), competition: 'Eerste divisie' as const },
      { ...totals('1993/94', 34, 10, 40), competition: 'Eredivisie' as const },
    ]

    expect(leagueTotalsOf(rows)).toEqual({
      firstDivision: ['1991/92', '1992/93'],
      totals: [totals('1993/94', 34, 10, 40)],
    })
  })
})

describe('the words', () => {
  it('writes the numbers with the point of thousands and each kind with its words', () => {
    expect(milestoneName('matches', 1000)).toBe('1.000e Eredivisie-wedstrijd')
    expect(milestoneName('wins', 100)).toBe('100e overwinning in de Eredivisie')
    expect(milestoneName('goals', 1500)).toBe('1.500e doelpunt in de Eredivisie')
    expect(milestoneShortName('matches', 1000)).toBe('1.000e wedstrijd')
    expect(milestoneShortName('wins', 500)).toBe('500e overwinning')
    expect(milestoneShortName('goals', 1500)).toBe('1.500e doelpunt')
    expect(nextMilestoneName('wins', 500)).toBe('de 500e overwinning')
    expect(nextMilestoneName('matches', 1250)).toBe('de 1.250e wedstrijd')
    expect(nextMilestoneName('goals', 2000)).toBe('het 2.000e doelpunt')
  })
})
