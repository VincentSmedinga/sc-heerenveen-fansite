import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { goalsInAMatchOf, goalsScaleOf } from './goals-in-a-match'
import { cleanSheetsOf } from './matches'
import { matchData } from './test-matches'

const [first] = matchData.matches
const played = (goalsFor: number, goalsAgainst: number, values: Partial<PublicMatch> = {}) =>
  ({
    ...first!,
    competition: 'Eredivisie',
    goals: [],
    goalsAgainst,
    goalsFor,
    penaltiesAgainst: null,
    penaltiesFor: null,
    status: 'played',
    ...values,
  }) as PublicMatch

describe('goalsInAMatchOf', () => {
  it('counts the matches by the goals we scored and the goals we conceded, 4 or more in the last place', () => {
    const matches = [played(0, 0), played(1, 0), played(1, 2), played(2, 2), played(3, 1), played(4, 0), played(7, 5)]

    expect(goalsInAMatchOf(matches)).toEqual({
      clean: 3,
      conceded: [3, 1, 2, 0, 1],
      played: 7,
      scored: [1, 2, 1, 1, 2],
    })
  })

  it('puts 3 and 4 goals on the edge of the last place: 3 is a place of its own, 4 and more are together', () => {
    const { scored } = goalsInAMatchOf([played(3, 0), played(4, 0), played(5, 0), played(11, 0)])

    expect(scored).toEqual([0, 0, 0, 1, 3])
  })

  it('counts a match after extra time on its score, and a shoot-out never', () => {
    const afterExtraTime = played(2, 1, { extraTime: true })
    const shootOut = played(1, 1, { extraTime: true, penaltiesAgainst: 5, penaltiesFor: 4 })

    expect(goalsInAMatchOf([afterExtraTime, shootOut])).toEqual({
      clean: 0,
      conceded: [0, 2, 0, 0, 0],
      played: 2,
      scored: [0, 1, 1, 0, 0],
    })
  })

  it('leaves out a match that is to come or postponed, and a played match without a result', () => {
    const matches = [
      played(1, 0),
      played(0, 0, { goalsAgainst: null, goalsFor: null }),
      played(2, 2, { status: 'scheduled' }),
      played(2, 2, { status: 'postponed' }),
    ]

    expect(goalsInAMatchOf(matches)).toMatchObject({ played: 1, scored: [0, 1, 0, 0, 0] })
  })

  it('counts a match whose minutes of the goals we do not know', () => {
    const matches = [played(2, 1, { goals: [] })]

    expect(goalsInAMatchOf(matches).played).toBe(1)
  })

  it('counts the cup with the choice Alles and only the league with the choice Competitie', () => {
    const matches = [played(1, 0), played(3, 0, { competition: 'KNVB Beker' })]

    expect(goalsInAMatchOf(matches, 'all')).toMatchObject({ played: 2, scored: [0, 1, 0, 1, 0] })
    expect(goalsInAMatchOf(matches, 'league')).toMatchObject({ played: 1, scored: [0, 1, 0, 0, 0] })
    expect(goalsInAMatchOf(matches, 'cup')).toMatchObject({ played: 1, scored: [0, 0, 0, 1, 0] })
  })

  it('has as many matches that we conceded nothing in as De nul gehouden, for every choice', () => {
    const matches = [
      played(0, 0),
      played(2, 0),
      played(1, 3),
      played(1, 0, { competition: 'KNVB Beker' }),
      played(1, 1, { competition: 'KNVB Beker', extraTime: true, penaltiesAgainst: 4, penaltiesFor: 5 }),
      played(0, 2, { status: 'postponed' }),
    ]

    for (const choice of ['all', 'league', 'cup'] as const) {
      expect(goalsInAMatchOf(matches, choice).clean).toBe(cleanSheetsOf(matches, choice).matches.length)
      expect(goalsInAMatchOf(matches, choice).played).toBe(cleanSheetsOf(matches, choice).played)
    }
  })

  it('counts the same number of matches in both series and gives nothing for no match', () => {
    const { conceded, played: count, scored } = goalsInAMatchOf([played(2, 1), played(0, 5)])

    expect(scored.reduce((sum, value) => sum + value, 0)).toBe(count)
    expect(conceded.reduce((sum, value) => sum + value, 0)).toBe(count)
    expect(goalsInAMatchOf([])).toEqual({ clean: 0, conceded: [0, 0, 0, 0, 0], played: 0, scored: [0, 0, 0, 0, 0] })
  })
})

describe('goalsScaleOf', () => {
  it('keeps a highest value that divides into equal round steps: 12 is 12', () => {
    expect(goalsScaleOf(12)).toEqual({ max: 12, ticks: [0, 4, 8, 12] })
  })

  it('rounds 389 up to 400, with lines at 0, 200 and 400', () => {
    expect(goalsScaleOf(389)).toEqual({ max: 400, ticks: [0, 200, 400] })
  })

  it('follows the data early in a season: a highest value of 2 is a scale of 2', () => {
    expect(goalsScaleOf(2)).toEqual({ max: 2, ticks: [0, 1, 2] })
  })

  it('never goes below the highest value, and always has equal steps from 0 to the top', () => {
    for (let highest = 1; highest <= 1200; highest += 1) {
      const { max, ticks } = goalsScaleOf(highest)
      const step = ticks[1]!

      expect(max).toBeGreaterThanOrEqual(highest)
      expect(ticks.at(0)).toBe(0)
      expect(ticks.at(-1)).toBe(max)
      expect(ticks.every((tick, index) => tick === index * step)).toBe(true)
      expect(String(step)).toMatch(/^(?:\d|25)0*$/)
    }
  })

  it('does not round up further than it must', () => {
    expect(goalsScaleOf(9).max).toBe(9)
    expect(goalsScaleOf(10).max).toBe(10)
    expect(goalsScaleOf(11).max).toBe(12)
    expect(goalsScaleOf(281).max).toBe(300)
    expect(goalsScaleOf(352).max).toBe(400)
    expect(goalsScaleOf(401)).toEqual({ max: 500, ticks: [0, 250, 500] })
  })
})
