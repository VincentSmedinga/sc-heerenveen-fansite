import type { Competition } from '@fansite/db/schema'

import { describe, expect, it } from 'vitest'

import type {
  CareerGoal,
  CareerMatch,
  ClubMatch,
  PlayerSeason,
  PlayerSeasonFacts,
  SeasonAppearance,
} from './player-seasons'

import { goalQuartersOf, howHePlayedOf, howPerMatchOf, playerRecordOf, seasonBarsOf } from './player-charts'

const match = (extra: Partial<CareerMatch> = {}): CareerMatch => ({
  competition: 'Eredivisie',
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  id: 1,
  matchDate: '2004-04-10',
  neutral: false,
  opponent: 'Test FC',
  round: '1',
  season: '2003/04',
  ...extra,
})

const goal = (minute: number | undefined, stoppage?: number): CareerGoal => ({
  match: match(),
  minute,
  stoppage,
})

const season = (name: string, extra: Partial<PlayerSeason> = {}): PlayerSeason => ({
  assists: 0,
  cleanSheets: undefined,
  conceded: undefined,
  goalMoments: [],
  goals: 2,
  goalsByCompetition: {},
  lineupMatches: [],
  matchesInSeason: 34,
  minutes: 2500,
  played: 20,
  playedHow: undefined,
  red: 0,
  reportedMatches: 34,
  season: name,
  shirtNumber: undefined,
  source: 'lineups',
  started: 18,
  yellow: 0,
  ...extra,
})

describe('seasonBarsOf', () => {
  it('shows the goals per season for an attacker, the oldest season first, with at least 5 goals', () => {
    const bars = seasonBarsOf([season('2004/05', { goals: 3 }), season('2003/04', { goals: 2 })], 'aanvaller')

    expect(bars?.title).toBe('Doelpunten per seizoen')
    expect(bars?.rows).toEqual([
      { matches: 20, season: '2003/04', value: 2 },
      { matches: 20, season: '2004/05', value: 3 },
    ])
  })

  it('gives the clean sheets the matches played, and none when we do not know them', () => {
    const bars = seasonBarsOf(
      [season('2004/05', { cleanSheets: 9, played: 30 }), season('2003/04', { cleanSheets: 4, played: undefined })],
      'doelman',
    )

    expect(bars?.rows).toEqual([
      { matches: undefined, season: '2003/04', value: 4 },
      { matches: 30, season: '2004/05', value: 9 },
    ])
  })

  it('leaves the matches off the goals of a season with only part of the line-ups', () => {
    const seasons = [season('2003/04', { goals: 6, played: 5, source: 'some-lineups' })]

    expect(seasonBarsOf(seasons, 'aanvaller')?.rows).toEqual([{ season: '2003/04', value: 6 }])
  })

  it('has no card with fewer than 5 goals, and gives a player without a line the goals too', () => {
    expect(seasonBarsOf([season('2003/04', { goals: 4 })], 'middenvelder')).toBeUndefined()
    expect(seasonBarsOf([season('2003/04', { goals: 5 })], undefined)?.title).toBe('Doelpunten per seizoen')
  })

  it('leaves a season without a number out, and keeps a season with 0', () => {
    const bars = seasonBarsOf(
      [season('2005/06', { goals: 5 }), season('2004/05', { goals: undefined }), season('2003/04', { goals: 0 })],
      'aanvaller',
    )

    expect(bars?.rows.map(({ season: name }) => name)).toEqual(['2003/04', '2005/06'])
  })

  it('has no bar for a season in which a goalkeeper did not play, and keeps 0 clean sheets in 5 matches', () => {
    const seasons = [
      season('2005/06', { cleanSheets: 0, played: 0 }),
      season('2004/05', { cleanSheets: 0, played: 5 }),
      season('2003/04', { cleanSheets: 4, played: 20 }),
    ]

    expect(seasonBarsOf(seasons, 'doelman')?.rows.map(({ season: name }) => name)).toEqual(['2003/04', '2004/05'])
    expect(
      seasonBarsOf(
        seasons.filter(({ season: name }) => name !== '2004/05'),
        'doelman',
      ),
    ).toBeUndefined()
  })

  it('shows the matches for a defender and the clean sheets for a goalkeeper, from two seasons on', () => {
    const seasons = [
      season('2004/05', { cleanSheets: 9, played: 30 }),
      season('2003/04', { cleanSheets: undefined, played: 20 }),
    ]

    expect(seasonBarsOf(seasons, 'verdediger')?.title).toBe('Wedstrijden per seizoen')
    expect(seasonBarsOf(seasons, 'verdediger')?.rows).toHaveLength(2)
    expect(seasonBarsOf(seasons, 'doelman')).toBeUndefined()
    expect(seasonBarsOf([...seasons, season('2002/03', { cleanSheets: 4 })], 'doelman')?.title).toBe(
      'De nul per seizoen',
    )
    expect(seasonBarsOf([season('2003/04', { played: 20 })], 'verdediger')).toBeUndefined()
  })
})

describe('goalQuartersOf', () => {
  const withGoals = (...goals: CareerGoal[]) => [season('2003/04', { goalMoments: goals })]

  it('counts the goals per quarter of an hour', () => {
    const quarters = goalQuartersOf(withGoals(goal(1), goal(15), goal(16), goal(45), goal(46), goal(90)))

    expect(quarters?.counts).toEqual([2, 1, 1, 1, 0, 1])
  })

  it('counts a goal in added time with the quarter before it, and drops a goal in extra time', () => {
    const quarters = goalQuartersOf(withGoals(goal(45, 2), goal(90, 3), goal(10), goal(20), goal(30), goal(105)))

    expect(quarters?.counts).toEqual([1, 2, 1, 0, 0, 1])
  })

  it('says how many goals have no minute, and needs 5 goals with a minute', () => {
    const quarters = goalQuartersOf(withGoals(goal(5), goal(10), goal(20), goal(30), goal(40), goal(undefined)))

    expect(quarters).toMatchObject({ total: 6, unknown: 1 })
    expect(
      goalQuartersOf(withGoals(goal(5), goal(10), goal(20), goal(30), goal(undefined), goal(undefined))),
    ).toBeUndefined()
  })
})

describe('playerRecordOf', () => {
  it('counts the matches in the line-ups, and a win on penalties as a win', () => {
    const lineupMatches = [
      match({ goalsFor: 2 }),
      match({ goalsAgainst: 1, goalsFor: 1 }),
      match({ goalsAgainst: 3, goalsFor: 0 }),
      match({ goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 3, penaltiesFor: 4 }),
    ]

    expect(playerRecordOf([season('2003/04', { lineupMatches })], false)).toEqual({
      draws: 1,
      losses: 1,
      title: 'Uitslagen met hem in het veld',
      wins: 2,
    })
  })

  it('says "in het doel" for a goalkeeper, and has no card without line-ups', () => {
    expect(playerRecordOf([season('2003/04', { lineupMatches: [match()] })], true)?.title).toBe(
      'Uitslagen met hem in het doel',
    )
    expect(playerRecordOf([season('2003/04')], false)).toBeUndefined()
  })
})

describe('howHePlayedOf', () => {
  const how = (whole: number, substituted: number, cameOn: number, sentOff = 0) => ({
    cameOn,
    sentOff,
    substituted,
    whole,
  })

  it('adds up the parts of the seasons with a line-up, and counts all his matches for the line under it', () => {
    expect(
      howHePlayedOf([
        season('2004/05', { played: 30, playedHow: how(20, 6, 3, 1) }),
        season('2003/04', { played: 12, playedHow: how(8, 2, 2), source: 'some-lineups' }),
        season('2002/03', { played: 31, playedHow: undefined, source: 'wikipedia' }),
        season('2001/02', { played: undefined, playedHow: undefined, source: 'none' }),
      ]),
    ).toEqual({ cameOn: 5, counted: 42, played: 73, sentOff: 1, substituted: 8, whole: 28 })
  })

  it('has no card with fewer than 5 matches with a line-up', () => {
    expect(howHePlayedOf([season('2003/04', { played: 4, playedHow: how(2, 1, 1) })])).toBeUndefined()
    expect(howHePlayedOf([season('2003/04', { played: 5, playedHow: how(2, 1, 1, 1) })])?.counted).toBe(5)
    expect(howHePlayedOf([season('2003/04', { played: 30, source: 'wikipedia' })])).toBeUndefined()
  })
})

describe('howPerMatchOf', () => {
  /**
   * A made-up player: the club's matches, his appearances with their minutes, and the seasons
   * he has a row in. A season whose every match has a report that is `klaar` has its figures
   * from the line-ups; `table` gives a season the figures of Wikipedia.
   */
  type Played = { cameOn?: boolean; minutes: number; red?: boolean; starter?: boolean; substituted?: boolean }
  type Game = {
    competition?: Competition
    extraTime?: boolean
    finished?: boolean
    him?: Played
    season: string
  }

  const factsOf = (games: readonly Game[], tables: readonly string[] = []): PlayerSeasonFacts => {
    const clubMatches: ClubMatch[] = games.map((game, index) => ({
      competition: game.competition ?? 'Eredivisie',
      extraTime: game.extraTime ?? false,
      finished: game.finished ?? true,
      id: index + 1,
      matchDate: `${game.season.slice(0, 4)}-09-${String(index + 1).padStart(2, '0')}`,
      season: game.season,
    }))
    const appearances: SeasonAppearance[] = games.flatMap((game, index) =>
      game.him === undefined || game.finished === false
        ? []
        : [
            {
              cameOn: game.him.cameOn ?? false,
              goalsAgainst: 0,
              match: match({ competition: game.competition ?? 'Eredivisie', id: index + 1, season: game.season }),
              red: game.him.red ?? false,
              season: game.season,
              starter: game.him.starter ?? !(game.him.cameOn ?? false),
              substituted: game.him.substituted ?? false,
              yellow: false,
            },
          ],
    )
    const seasons = [...new Set([...games.map((game) => game.season), ...tables])]

    return {
      appearances,
      assists: [],
      clubMatches,
      goals: [],
      matchCounts: seasons.map((name) => {
        const inSeason = clubMatches.filter((game) => game.season === name)

        return {
          lineups: 0,
          played: inSeason.length,
          reported: inSeason.filter(({ finished }) => finished).length,
          season: name,
        }
      }),
      minutes: games.flatMap((game, index) =>
        game.him === undefined
          ? []
          : [
              {
                competition: game.competition ?? 'Eredivisie',
                matchId: index + 1,
                minutes: game.him.minutes,
                season: game.season,
              },
            ],
      ),
      players: seasons.map((name) => ({ season: name, shirtNumber: null })),
      tables: tables.map((name) => ({ appearances: 20, assists: 0, season: name })),
    }
  }
  const whole: Played = { minutes: 90 }
  const placesOf = (facts: PlayerSeasonFacts, choice: Parameters<typeof howPerMatchOf>[1] = 'all') =>
    howPerMatchOf(facts, choice)?.rows.map((row) => ('places' in row ? row.places : row.text))

  it('gives each match a bar as high as his minutes, in the tone of how he played it', () => {
    const facts = factsOf([
      { him: whole, season: '2003/04' },
      { him: { minutes: 60, substituted: true }, season: '2003/04' },
      { him: { cameOn: true, minutes: 20 }, season: '2003/04' },
      // A substitute who was sent off counts as Ingevallen, with his minutes up to the card.
      { him: { cameOn: true, minutes: 15, red: true }, season: '2003/04' },
      { him: { minutes: 30, red: true }, season: '2003/04' },
    ])

    expect(placesOf(facts)).toEqual([
      [
        { height: 1, tone: 'whole' },
        { height: 60 / 90, tone: 'substituted' },
        { height: 20 / 90, tone: 'came-on' },
        { height: 15 / 90, tone: 'came-on' },
        { height: 30 / 90, tone: 'sent-off' },
      ],
    ])
  })

  it('counts the minutes of a match with extra time against 120, and the whole match as a full bar', () => {
    const facts = factsOf([
      { competition: 'KNVB Beker', extraTime: true, him: { minutes: 100, substituted: true }, season: '2003/04' },
      { competition: 'KNVB Beker', extraTime: true, him: { minutes: 120 }, season: '2003/04' },
    ])

    expect(placesOf(facts)?.[0]).toEqual([
      { height: 100 / 120, tone: 'substituted' },
      { height: 1, tone: 'whole' },
    ])
  })

  it('has the bench and not in the squad as not played, and a match without a finished report as no line-up', () => {
    const facts = factsOf([
      { him: whole, season: '2003/04' },
      // On the bench: in the report, but not in the line-up and he didn't come on.
      { him: { minutes: 0, starter: false }, season: '2003/04' },
      { season: '2003/04' },
      { finished: false, him: whole, season: '2003/04' },
    ])

    expect(placesOf(facts)?.[0]).toEqual([{ height: 1, tone: 'whole' }, 'not-played', 'not-played', 'no-line-up'])
  })

  it('has "geen opstellingen" for a season without line-ups between two with, and none before the first', () => {
    const facts = factsOf(
      [
        { finished: false, season: '2001/02' },
        { him: whole, season: '2002/03' },
        { finished: false, season: '2003/04' },
        { him: whole, season: '2004/05' },
      ],
      ['2001/02', '2003/04'],
    )

    expect(howPerMatchOf(facts, 'all')?.rows.map(({ label }) => label)).toEqual(['2002/03', '2003/04', '2004/05'])
    expect(placesOf(facts)?.[1]).toBe('geen opstellingen')
  })

  it('leaves out a season without a match of the club in the choice, and has no rows without one with places', () => {
    const facts = factsOf([
      { competition: 'KNVB Beker', him: whole, season: '2003/04' },
      { him: whole, season: '2003/04' },
      { him: whole, season: '2004/05' },
    ])

    expect(howPerMatchOf(facts, 'cup')?.rows).toEqual([{ label: '2003/04', places: [{ height: 1, tone: 'whole' }] }])
    expect(howPerMatchOf(facts, 'league')?.rows.map(({ label }) => label)).toEqual(['2003/04', '2004/05'])
    expect(howPerMatchOf(facts, 'europe')).toBeUndefined()
  })

  it('has at least 34 places for all matches and the league, at least 12 for the cup, and his longest season', () => {
    const cup = factsOf([{ competition: 'KNVB Beker', him: whole, season: '2003/04' }])
    const long = factsOf(Array.from({ length: 40 }, () => ({ him: whole, season: '2003/04' })))

    expect(howPerMatchOf(cup, 'all')?.places).toBe(34)
    expect(howPerMatchOf(cup, 'cup')?.places).toBe(12)
    expect(howPerMatchOf(long, 'league')?.places).toBe(40)
  })

  it('has a row per season, with "geen opstellingen" for one without line-ups after one with places', () => {
    const facts = factsOf(
      [
        { him: whole, season: '2002/03' },
        { him: { cameOn: true, minutes: 20 }, season: '2002/03' },
        { finished: false, season: '2002/03' },
        { finished: false, season: '2003/04' },
        { him: { minutes: 60, substituted: true }, season: '2004/05' },
      ],
      ['2003/04'],
    )

    expect(
      howPerMatchOf(facts, 'all')?.rows.map((row) => [row.label, 'places' in row ? row.places.length : row.text]),
    ).toEqual([
      ['2002/03', 3],
      ['2003/04', 'geen opstellingen'],
      ['2004/05', 1],
    ])
  })
})
