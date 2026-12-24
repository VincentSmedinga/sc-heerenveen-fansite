import type { Competition } from '@fansite/db/schema'

import { describe, expect, it } from 'vitest'

import type { CareerMatch, PlayerSeasonFacts } from './player-seasons'

import { goalCompetitionOptions, goalSeasonsOf, hasGoalsPage } from './player-goal-list'

const match = (id: number, over: Partial<CareerMatch> = {}): CareerMatch => ({
  competition: 'Eredivisie',
  goalsAgainst: 0,
  goalsFor: 2,
  home: true,
  id,
  matchDate: `2023-09-${String(id).padStart(2, '0')}`,
  neutral: false,
  opponent: 'Testclub',
  round: `Speelronde ${id}`,
  season: '2023/24',
  ...over,
})

const goal = (of: CareerMatch, minute: null | number, penalty = false, stoppage: null | number = null) => ({
  competition: of.competition,
  match: of,
  minute,
  ...(penalty ? { penalty } : {}),
  season: of.season,
  stoppage,
})

const facts = (over: Partial<PlayerSeasonFacts>): PlayerSeasonFacts => ({
  appearances: [],
  assists: [],
  goals: [],
  matchCounts: [],
  minutes: [],
  players: [
    { season: '2023/24', shirtNumber: null },
    { season: '2022/23', shirtNumber: null },
  ],
  tables: [],
  ...over,
})

const complete = (season: string) => ({ lineups: 0, played: 34, reported: 0, season })
const gappy = (season: string, gapCompetitions: Competition[]) => ({
  ...complete(season),
  gapCompetitions,
  unknownScorers: 2,
})

describe('goalSeasonsOf', () => {
  it('puts the newest season and match first, and the goals of a match by the clock', () => {
    const first = match(1)
    const second = match(2)
    const [season, ...rest] = goalSeasonsOf(
      facts({
        goals: [goal(first, null), goal(second, 67, true), goal(second, 45, false, 2), goal(second, 45)],
        matchCounts: [complete('2023/24')],
      }),
    )

    expect(rest).toEqual([])
    expect(season?.count).toBe(4)
    expect(season?.matches.map(({ match: { id } }) => id)).toEqual([2, 1])
    expect(season?.matches[0]?.events).toEqual([
      { minute: 45, penalty: false, stoppage: undefined },
      { minute: 45, penalty: false, stoppage: 2 },
      { minute: 67, penalty: true, stoppage: undefined },
    ])
  })

  it('keeps a season with a gap and no goal of his, and not a whole season without one', () => {
    const seasons = goalSeasonsOf(facts({ matchCounts: [complete('2023/24'), gappy('2022/23', ['Eredivisie'])] }))

    expect(seasons).toEqual([{ count: 0, incomplete: true, matches: [], season: '2022/23' }])
  })

  it('counts only the gaps and goals of the chosen competition', () => {
    const cup = match(3, { competition: 'KNVB Beker' })
    const all = facts({
      goals: [goal(match(1), 5), goal(cup, 9)],
      matchCounts: [gappy('2023/24', ['KNVB Beker']), gappy('2022/23', ['KNVB Beker'])],
    })

    expect(goalSeasonsOf(all, 'league').map(({ count, incomplete }) => [count, incomplete])).toEqual([[1, false]])
    expect(goalSeasonsOf(all, 'cup').map(({ count, incomplete }) => [count, incomplete])).toEqual([
      [1, true],
      [0, true],
    ])
  })

  it('leaves out a goal in a season he has no row in', () => {
    const old = match(4, { season: '1999/00' })
    const all = facts({ goals: [goal(old, 5)] })

    expect(goalSeasonsOf(all)).toEqual([])
    expect(hasGoalsPage(all)).toBe(false)
  })
})

describe('goalCompetitionOptions', () => {
  it('offers only the competitions he scored in, and nothing when there is nothing to choose', () => {
    const cup = match(3, { competition: 'KNVB Beker' })

    expect(goalCompetitionOptions(facts({ goals: [goal(match(1), 5), goal(cup, 9)] }))).toEqual([
      'all',
      'league',
      'cup',
    ])
    expect(goalCompetitionOptions(facts({ goals: [goal(match(1), 5)] }))).toEqual([])
  })
})
