import type { Competition } from '@fansite/db/schema'

import { describe, expect, it } from 'vitest'

import type { CareerMatch, PlayerSeasonFacts, SeasonAppearance, TeamAssists } from './player-seasons'

import {
  assistSeasonsOf,
  cardSeasonsOf,
  cleanSheetSeasonsOf,
  hasList,
  listCompetitionOptions,
  listCount,
  playerListLinks,
} from './player-lists'

const match = (id: number, competition: Competition = 'Eredivisie', season = '2023/24'): CareerMatch => ({
  competition,
  goalsAgainst: 0,
  goalsFor: 2,
  home: true,
  id,
  matchDate: `${season.slice(0, 4)}-09-${String(id).padStart(2, '0')}`,
  neutral: false,
  opponent: 'Testclub',
  round: `Speelronde ${id}`,
  season,
})

const appearance = (of: CareerMatch, over: Partial<SeasonAppearance> = {}): SeasonAppearance => ({
  cameOn: false,
  goalsAgainst: 0,
  match: of,
  red: false,
  season: of.season,
  starter: true,
  substituted: false,
  yellow: false,
  ...over,
})

const assist = (of: CareerMatch, minute: null | number = 10) => ({
  competition: of.competition,
  match: of,
  matchId: of.id,
  minute,
  season: of.season,
  stoppage: null,
})

const clubMatch = (of: CareerMatch, counted: boolean) => ({
  competition: of.competition,
  counted,
  extraTime: false,
  id: of.id,
  matchDate: of.matchDate,
  season: of.season,
})

const counts = (season: string, reported: number, played = 2) => ({ played, reported, season })

const team = (over: Partial<TeamAssists> = {}): TeamAssists => ({
  assisted: 7,
  competition: 'Eredivisie',
  goals: 10,
  known: 7,
  season: '2023/24',
  ...over,
})

const facts = (over: Partial<PlayerSeasonFacts>): PlayerSeasonFacts => ({
  appearances: [],
  assists: [],
  goals: [],
  matchCounts: [counts('2023/24', 2)],
  minutes: [],
  players: [{ season: '2023/24', shirtNumber: null }],
  tables: [],
  ...over,
})

const summary = (seasons: readonly { count: number; incomplete: boolean; season: string }[]) =>
  seasons.map(({ count, incomplete, season }) => [season, count, incomplete])

describe('cardSeasonsOf', () => {
  it('shows two yellow cards of one match as one line that counts for two, and keeps a yellow before a red', () => {
    const [season] = cardSeasonsOf(
      facts({
        appearances: [
          appearance(match(1), {
            cards: [
              { kind: 'geel', minute: 20, stoppage: null },
              { kind: 'geel-rood', minute: 80, stoppage: null },
            ],
          }),
          appearance(match(2), {
            cards: [
              { kind: 'rood', minute: null, stoppage: null },
              { kind: 'geel', minute: 5, stoppage: null },
            ],
          }),
        ],
      }),
    )

    expect(season?.count).toBe(4)
    expect(season?.matches.map(({ events }) => events.map(({ kind }) => kind))).toEqual([
      ['geel', 'rood'],
      ['geel-rood'],
    ])
  })

  it('is unknown without a finished report, and says so with only some of them', () => {
    const seasons = cardSeasonsOf(
      facts({
        matchCounts: [counts('2023/24', 1), counts('2022/23', 0), counts('2021/22', 2)],
        players: ['2023/24', '2022/23', '2021/22'].map((season) => ({ season, shirtNumber: null })),
      }),
    )

    // A whole season without a card has no card on the page.
    expect(summary(seasons)).toEqual([
      ['2023/24', 0, true],
      ['2022/23', 0, true],
    ])
  })

  it('looks only at the matches of the chosen competition', () => {
    const cup = match(2, 'KNVB Beker')
    const all = facts({
      clubMatches: [clubMatch(match(1), true), clubMatch(cup, false)],
      matchCounts: [counts('2023/24', 1)],
    })

    expect(summary(cardSeasonsOf(all, 'league'))).toEqual([])
    expect(summary(cardSeasonsOf(all, 'cup'))).toEqual([['2023/24', 0, true]])
  })
})

describe('cleanSheetSeasonsOf', () => {
  it('counts only a match played from start to end without a goal against', () => {
    const [season] = cleanSheetSeasonsOf(
      facts({
        appearances: [
          appearance(match(1)),
          appearance(match(2), { substituted: true }),
          appearance(match(3), { red: true }),
          appearance(match(4), { starter: false }),
          appearance(match(5), { goalsAgainst: 1 }),
        ],
        matchCounts: [counts('2023/24', 5, 5)],
      }),
    )

    expect(season?.count).toBe(1)
    expect(season?.matches.map(({ match: { id } }) => id)).toEqual([1])
  })
})

describe('assistSeasonsOf', () => {
  const both = [clubMatch(match(1), true), clubMatch(match(2), true)]

  it('is whole with the reports and at least 70% of the goals assisted', () => {
    const at = (assisted: number) =>
      summary(
        assistSeasonsOf(facts({ assists: [assist(match(1))], clubMatches: both, teamAssists: [team({ assisted })] })),
      )

    expect(at(7)).toEqual([['2023/24', 1, false]])
    expect(at(6)).toEqual([['2023/24', 1, true]])
  })

  it('is not whole when the reports do not cover the season', () => {
    const seasons = assistSeasonsOf(
      facts({
        assists: [assist(match(1))],
        matchCounts: [counts('2023/24', 1, 4)],
        teamAssists: [team({ assisted: 10 })],
      }),
    )

    expect(summary(seasons)).toEqual([['2023/24', 1, true]])
  })

  it('is unknown when we know no assist of anyone', () => {
    const seasons = assistSeasonsOf(
      facts({ clubMatches: both, teamAssists: [team({ assisted: 0, goals: 0, known: 0 })] }),
    )

    expect(summary(seasons)).toEqual([['2023/24', 0, true]])
  })

  it('follows the chosen competition', () => {
    const cup = match(2, 'KNVB Beker')
    const all = facts({
      assists: [assist(match(1)), assist(cup)],
      clubMatches: [clubMatch(match(1), true), clubMatch(cup, true)],
      teamAssists: [team(), team({ assisted: 0, competition: 'KNVB Beker', goals: 3, known: 1 })],
    })

    expect(summary(assistSeasonsOf(all, 'league'))).toEqual([['2023/24', 1, false]])
    expect(summary(assistSeasonsOf(all, 'cup'))).toEqual([['2023/24', 1, true]])
    expect(listCompetitionOptions(all, 'assists')).toEqual(['all', 'league', 'cup'])
    expect(listCount(all, 'assists', 'cup')).toBe(1)
    // A choice the list does not offer shows everything.
    expect(listCount(all, 'assists', 'europe')).toBe(2)
  })
})

describe('which lists a player has', () => {
  const all = facts({
    appearances: [appearance(match(1), { cards: [{ kind: 'geel', minute: 1, stoppage: null }] })],
  })

  it('has a list only with a case of it, and clean sheets only for a keeper or a defender', () => {
    expect(hasList(all, 'doelman', 'cards')).toBe(true)
    expect(hasList(all, 'doelman', 'cleanSheets')).toBe(true)
    expect(hasList(all, 'verdediger', 'cleanSheets')).toBe(true)
    expect(hasList(all, 'aanvaller', 'cleanSheets')).toBe(false)
    expect(hasList(all, undefined, 'cleanSheets')).toBe(false)
    expect(hasList(all, 'doelman', 'assists')).toBe(false)
    expect(hasList(all, 'doelman', 'goals')).toBe(false)
  })

  it('links to each list in the order of the switch, with the choice of competition', () => {
    expect(playerListLinks(all, 'doelman', 'jan', 'cup')).toEqual([
      { href: '/spelers/jan/kaarten?competitie=beker', label: 'Alle kaarten' },
      { href: '/spelers/jan/de-nul?competitie=beker', label: 'Alle keren de nul' },
    ])
  })
})
