import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { seasonTalliesOf, unknownResultsOf } from './seasonTally'

const match = (season: string, competition: string, goalsFor: number, goalsAgainst: number, extra = {}) =>
  ({ competition, goalsAgainst, goalsFor, season, status: 'played', ...extra }) as unknown as AllMatch

const matches = [
  match('2024/25', 'Eredivisie', 2, 1),
  match('2024/25', 'Eredivisie', 1, 1),
  match('2024/25', 'KNVB Beker', 0, 3),
  match('2024/25', 'Eredivisie', 4, 0, { status: 'scheduled' }),
  match('2023/24', 'KNVB Beker', 1, 1, { penaltiesAgainst: 3, penaltiesFor: 4 }),
]

describe('seasonTalliesOf', () => {
  it('counts the results and goals of every season for all competitions', () => {
    expect(seasonTalliesOf(matches, 'all').get('2024/25')).toEqual({
      drawn: 1,
      goalsAgainst: 5,
      goalsFor: 3,
      lost: 1,
      won: 1,
    })
  })

  it('counts a cup tie that a shoot-out decided as a win, with the goals after extra time', () => {
    expect(seasonTalliesOf(matches, 'all').get('2023/24')).toEqual({
      drawn: 0,
      goalsAgainst: 1,
      goalsFor: 1,
      lost: 0,
      won: 1,
    })
  })

  it('follows the choice, and leaves a season without a match of it out', () => {
    const tallies = seasonTalliesOf(matches, 'league')

    expect(tallies.get('2024/25')).toMatchObject({ lost: 0, won: 1 })
    expect(tallies.has('2023/24')).toBe(false)
  })
})

describe('unknownResultsOf', () => {
  const match = (season: string, competition: AllMatch['competition'], status: AllMatch['status']) =>
    ({ competition, season, status }) as AllMatch
  const matches = [
    match('2006/07', 'UEFA Cup', 'result_unknown'),
    match('2006/07', 'UEFA Cup', 'result_unknown'),
    match('1996/97', 'Intertoto Cup', 'result_unknown'),
    match('2025/26', 'Eredivisie', 'played'),
  ]

  it('counts the matches without a known result per season, within the choice', () => {
    expect([...unknownResultsOf(matches, 'all')]).toEqual([
      ['2006/07', 2],
      ['1996/97', 1],
    ])
    expect(unknownResultsOf(matches, 'league').size).toBe(0)
  })
})
