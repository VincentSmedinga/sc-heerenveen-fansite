import { describe, expect, it } from 'vitest'

import {
  type CareerMatch,
  playerCompetitionOptions,
  type PlayerSeasonFacts,
  playerSeasonsOf,
  type SeasonAppearance,
} from './player-seasons'

const none: PlayerSeasonFacts = {
  appearances: [],
  assists: [],
  goals: [],
  matchCounts: [],
  minutes: [],
  players: [],
  tables: [],
}

/** A made-up appearance in a line-up. */
const appearance = (season: string, extra: Partial<SeasonAppearance> = {}): SeasonAppearance => ({
  cameOn: false,
  goalsAgainst: 1,
  match: matchOf(season),
  red: false,
  season,
  starter: true,
  substituted: false,
  yellow: false,
  ...extra,
})

const matchOf = (season: string, id = 1): CareerMatch => ({
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id,
  matchDate: `${season.slice(0, 4)}-10-10`,
  neutral: false,
  opponent: 'Testclub',
  round: '1',
  season,
})

const goal = (season: string, competition: 'Eredivisie' | 'KNVB Beker' = 'Eredivisie') => ({
  competition,
  match: matchOf(season),
  minute: 25,
  season,
  stoppage: null,
})

describe('the seasons of a player', () => {
  it('has the newest season first and the shirt number of the season', () => {
    const seasons = playerSeasonsOf({
      ...none,
      players: [
        { season: '2003/04', shirtNumber: 9 },
        { season: '2004/05', shirtNumber: null },
      ],
    })

    expect(seasons.map(({ season, shirtNumber }) => [season, shirtNumber])).toEqual([
      ['2004/05', undefined],
      ['2003/04', 9],
    ])
  })

  it('says of a season whether a nought of it is sure (#2911)', () => {
    const flagsOf = (counts: Partial<PlayerSeasonFacts['matchCounts'][number]>) => {
      const [season] = playerSeasonsOf({
        ...none,
        matchCounts: [{ played: 3, recorded: 3, season: '2003/04', ...counts }],
        players: [{ season: '2003/04', shirtNumber: 9 }],
      })

      return [season?.recordsPartly ?? false, season?.scorersPartly ?? false]
    }

    expect(flagsOf({})).toEqual([false, false])
    expect(flagsOf({ recorded: 2 })).toEqual([true, false])
    expect(flagsOf({ unknownScorers: 1 })).toEqual([false, true])
    expect(flagsOf({ unknownResults: 1 })).toEqual([true, true])
    expect(flagsOf({ season: '2004/05' })).toEqual([true, true])
  })

  it('takes a season with every line-up from the line-ups', () => {
    const [season] = playerSeasonsOf({
      ...none,
      appearances: [
        appearance('2003/04', { yellow: true }),
        appearance('2003/04', { cameOn: true, red: true, starter: false, yellow: true }),
        appearance('2003/04'),
      ],
      assists: [{ season: '2003/04' }],
      goals: [goal('2003/04'), goal('2003/04', 'KNVB Beker')],
      matchCounts: [{ played: 3, recorded: 3, season: '2003/04' }],
      minutes: [],
      players: [{ season: '2003/04', shirtNumber: 9 }],
      tables: [{ appearances: 99, assists: 99, season: '2003/04' }],
    })

    expect(season).toMatchObject({
      assists: 1,
      goals: 2,
      goalsByCompetition: { Eredivisie: 1, 'KNVB Beker': 1 },
      played: 3,
      red: 1,
      source: 'lineups',
      started: 2,
      yellow: 2,
    })
  })

  it('takes a season without every line-up from the table of Wikipedia, and has no starts or cards then', () => {
    const [season] = playerSeasonsOf({
      ...none,
      appearances: [appearance('2026/27')],
      goals: [goal('2026/27')],
      matchCounts: [{ played: 12, recorded: 1, season: '2026/27' }],
      minutes: [],
      players: [{ season: '2026/27', shirtNumber: 35 }],
      tables: [{ appearances: 11, assists: 3, season: '2026/27' }],
    })

    expect(season).toMatchObject({ assists: 3, goals: 1, played: 11, source: 'wikipedia' })
    expect(season?.started).toBeUndefined()
    expect(season?.yellow).toBeUndefined()
    expect(season?.red).toBeUndefined()
  })

  it('counts the line-ups there are when a season has a few and no table, and says how many', () => {
    const [season] = playerSeasonsOf({
      ...none,
      appearances: [appearance('2007/08'), appearance('2007/08', { cameOn: true, starter: false })],
      matchCounts: [{ played: 41, recorded: 8, season: '2007/08' }],
      minutes: [],
      players: [{ season: '2007/08', shirtNumber: null }],
    })

    expect(season).toMatchObject({
      matchesInSeason: 41,
      played: 2,
      recordedMatches: 8,
      source: 'some-lineups',
      started: 1,
    })
  })

  it('has dashes for a season without anything, and no nought for goals we cannot know', () => {
    const [season] = playerSeasonsOf({
      ...none,
      matchCounts: [{ played: 30, recorded: 0, season: '1990/91' }],
      minutes: [],
      players: [{ season: '1990/91', shirtNumber: null }],
    })

    expect(season).toMatchObject({ source: 'none' })
    expect(season?.goals).toBeUndefined()
    expect(season?.played).toBeUndefined()
    expect(season?.assists).toBeUndefined()
    expect(season?.cleanSheets).toBeUndefined()
  })

  it('counts a clean sheet and the goals against only for matches he played from start to end', () => {
    const [season] = playerSeasonsOf({
      ...none,
      appearances: [
        appearance('2003/04', { goalsAgainst: 0, match: matchOf('2003/04', 7) }),
        appearance('2003/04', { goalsAgainst: 2 }),
        // Substituted, on the bench and sent off: none of these three counts.
        appearance('2003/04', { goalsAgainst: 0, substituted: true }),
        appearance('2003/04', { cameOn: true, goalsAgainst: 0, starter: false }),
        appearance('2003/04', { goalsAgainst: 0, red: true }),
      ],
      matchCounts: [{ played: 5, recorded: 5, season: '2003/04' }],
      minutes: [],
      players: [{ season: '2003/04', shirtNumber: 1 }],
    })

    expect(season).toMatchObject({ cleanSheets: 1, conceded: 2, played: 5 })
    expect(season?.cleanSheetMatches.map(({ id }) => id)).toEqual([7])
  })

  it('counts a substitute who came on as played, and one who stayed on the bench as not', () => {
    const [season] = playerSeasonsOf({
      ...none,
      appearances: [
        appearance('2003/04', { match: matchOf('2003/04', 1), starter: false }),
        appearance('2003/04', { cameOn: true, match: matchOf('2003/04', 2), starter: false }),
        appearance('2003/04', { match: matchOf('2003/04', 3) }),
      ],
      matchCounts: [{ played: 3, recorded: 3, season: '2003/04' }],
      minutes: [],
      players: [{ season: '2003/04', shirtNumber: 1 }],
    })

    expect(season).toMatchObject({ played: 2, started: 1 })
    // The career never starts or ends on a match he only sat on the bench in.
    expect(season?.lineupMatches.map(({ id }) => id)).toEqual([2, 3])
  })

  it('counts the matches he stayed on the bench from 2020/21 on, in the competitions asked', () => {
    const bench = (season: string, id: number, competition: CareerMatch['competition'] = 'Eredivisie') =>
      appearance(season, { match: { ...matchOf(season, id), competition }, starter: false })
    const facts: PlayerSeasonFacts = {
      ...none,
      appearances: [
        bench('2019/20', 1),
        bench('2020/21', 2),
        bench('2020/21', 3, 'KNVB Beker'),
        appearance('2020/21', { cameOn: true, match: matchOf('2020/21', 4), starter: false }),
        appearance('2020/21', { match: matchOf('2020/21', 5) }),
      ],
      matchCounts: [
        { played: 1, recorded: 1, season: '2019/20' },
        { played: 4, recorded: 4, season: '2020/21' },
      ],
      players: [
        { season: '2019/20', shirtNumber: 1 },
        { season: '2020/21', shirtNumber: 1 },
      ],
    }
    const benched = (only?: CareerMatch['competition'][]) =>
      playerSeasonsOf(facts, only).map((season) => [season.season, season.benched])

    expect(benched()).toEqual([
      ['2020/21', 2],
      ['2019/20', undefined],
    ])
    expect(benched(['Eredivisie'])).toEqual([
      ['2020/21', 1],
      ['2019/20', undefined],
    ])
  })

  it('counts only the Eredivisie when asked, and leaves what a table of Wikipedia fills out', () => {
    const cup = (id: number) => ({ ...matchOf('2003/04', id), competition: 'KNVB Beker' as const })
    const facts: PlayerSeasonFacts = {
      ...none,
      appearances: [appearance('2003/04'), appearance('2003/04', { match: cup(2) })],
      assists: [
        { competition: 'Eredivisie', season: '2003/04' },
        { competition: 'KNVB Beker', season: '2003/04' },
      ],
      goals: [goal('2003/04'), goal('2003/04', 'KNVB Beker')],
      matchCounts: [
        { played: 2, recorded: 2, season: '2003/04' },
        { played: 34, recorded: 0, season: '2004/05' },
      ],
      minutes: [],
      players: [
        { season: '2003/04', shirtNumber: 9 },
        { season: '2004/05', shirtNumber: 9 },
      ],
      tables: [{ appearances: 30, assists: 6, season: '2004/05' }],
    }
    const [wikipedia, lineups] = playerSeasonsOf(facts, ['Eredivisie'])

    expect(lineups).toMatchObject({ assists: 1, goals: 1, played: 1, started: 1 })
    expect(wikipedia).toMatchObject({ assists: undefined, goals: 0, played: undefined, source: 'wikipedia' })
    expect(playerSeasonsOf(facts)[0]).toMatchObject({ assists: 6, played: 30 })
    expect(playerCompetitionOptions(facts)).toEqual(['all', 'league', 'cup'])
    expect(playerCompetitionOptions({ ...facts, appearances: [], goals: [goal('2003/04')] })).toEqual([])
  })
})

describe('the shirt number he changed during a season', () => {
  const of = (previousShirtNumber: null | number, shirtNumber: null | number) =>
    playerSeasonsOf({ ...none, players: [{ previousShirtNumber, season: '2026/27', shirtNumber }] })[0]

  it('keeps the number he wore before, when it differs from the number now', () => {
    expect(of(22, 1)).toMatchObject({ previousShirtNumber: 22, shirtNumber: 1 })
    expect(of(8, 8)?.previousShirtNumber).toBeUndefined()
    expect(of(null, 8)?.previousShirtNumber).toBeUndefined()
  })
})

describe('the minutes of a season', () => {
  const minutes = (season: string, count: number, competition: 'Eredivisie' | 'KNVB Beker' = 'Eredivisie') => ({
    competition,
    matchId: count,
    minutes: count,
    season,
  })
  const facts: PlayerSeasonFacts = {
    ...none,
    matchCounts: [
      // Every match of one season counts; the other season misses one.
      { played: 2, recorded: 2, season: '2003/04' },
      { played: 2, recorded: 1, season: '2004/05' },
    ],
    minutes: [minutes('2003/04', 90), minutes('2003/04', 25, 'KNVB Beker'), minutes('2004/05', 90)],
    players: [
      { season: '2003/04', shirtNumber: 9 },
      { season: '2004/05', shirtNumber: 9 },
    ],
  }

  it('adds them up when every played match has our line-up, and has none when one is missing', () => {
    const [missing, complete] = playerSeasonsOf(facts)

    expect(complete?.minutes).toBe(115)
    expect(missing?.minutes).toBeUndefined()
  })

  it('counts the competition that is asked, and still wants every line-up of the season', () => {
    const [missing, complete] = playerSeasonsOf(facts, ['Eredivisie'])

    expect(complete?.minutes).toBe(90)
    expect(missing?.minutes).toBeUndefined()
  })

  it('adds up the matches it knows and counts the matches whose minutes nobody knows', () => {
    const [, complete] = playerSeasonsOf({
      ...facts,
      minutes: [
        minutes('2003/04', 90),
        { competition: 'Eredivisie', matchId: 7, minutes: undefined, season: '2003/04' },
      ],
    })

    expect(complete).toMatchObject({ minutes: 90, unknownMinutes: 1 })
  })

  it('has none for a season without a played match', () => {
    const [season] = playerSeasonsOf({ ...none, players: [{ season: '2026/27', shirtNumber: 1 }] })

    expect(season?.minutes).toBeUndefined()
  })
})

describe('how he played his matches (#1880)', () => {
  const players = [{ season: '2003/04', shirtNumber: 9 }]
  const lineups = (appearances: SeasonAppearance[], recorded = appearances.length) =>
    playerSeasonsOf({
      ...none,
      appearances,
      matchCounts: [{ played: recorded, recorded, season: '2003/04' }],
      players,
    })[0]

  it('counts each match he was on the pitch in once, in one part', () => {
    const season = lineups([
      // The whole match.
      appearance('2003/04'),
      // Substituted.
      appearance('2003/04', { substituted: true }),
      // Came on, and was substituted later: came on.
      appearance('2003/04', { cameOn: true, starter: false, substituted: true }),
      // Sent off.
      appearance('2003/04', { red: true }),
      // Came on and sent off: came on.
      appearance('2003/04', { cameOn: true, red: true, starter: false }),
      // On the bench and never came on: no match for him.
      appearance('2003/04', { starter: false }),
      // The whole match, with extra time and penalties.
      appearance('2003/04', { match: { ...matchOf('2003/04', 2), penaltiesAgainst: 3, penaltiesFor: 4 } }),
    ])

    expect(season?.playedHow).toEqual({ cameOn: 2, sentOff: 1, substituted: 1, whole: 2 })
    expect(season?.played).toBe(6)
  })

  it('has no parts for a season with the figures of Wikipedia or without a line-up', () => {
    const [wikipedia, without] = playerSeasonsOf({
      ...none,
      appearances: [appearance('2004/05')],
      matchCounts: [
        { played: 34, recorded: 1, season: '2004/05' },
        { played: 34, recorded: 0, season: '2003/04' },
      ],
      players: [
        { season: '2004/05', shirtNumber: 9 },
        { season: '2003/04', shirtNumber: 9 },
      ],
      tables: [{ appearances: 30, assists: 2, season: '2004/05' }],
    })

    expect(wikipedia?.source).toBe('wikipedia')
    expect(wikipedia?.playedHow).toBeUndefined()
    expect(without?.playedHow).toBeUndefined()
  })
})

describe('the assists of a season under the limit (#2609)', () => {
  const at = (assisted: number) =>
    playerSeasonsOf({
      ...none,
      appearances: [appearance('2003/04')],
      matchCounts: [{ played: 1, recorded: 1, season: '2003/04' }],
      players: [{ season: '2003/04', shirtNumber: 1 }],
      teamAssists: [{ assisted, competition: 'Eredivisie', goals: 10, known: assisted, season: '2003/04' }],
    })[0]

  it('marks a season under 70 per cent, and not one at exactly 70', () => {
    expect(at(6)?.assistsPartly).toBe(true)
    expect(at(7)).not.toHaveProperty('assistsPartly')
  })
})
