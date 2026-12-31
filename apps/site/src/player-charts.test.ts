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
  cleanSheetMatches: [],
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
  recordedMatches: 34,
  red: 0,
  season: name,
  shirtNumber: undefined,
  source: 'lineups',
  started: 18,
  yellow: 0,
  ...extra,
})

describe('seasonBarsOf', () => {
  it('shows the goals per season for an attacker, the oldest season first', () => {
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

  it('has the card from one goal for us, also for a player without a line, and none without a goal', () => {
    expect(seasonBarsOf([season('2003/04', { goals: 1 })], 'middenvelder')?.title).toBe('Doelpunten per seizoen')
    expect(seasonBarsOf([season('2003/04', { goals: 4 })], 'aanvaller')).toBeDefined()
    expect(seasonBarsOf([season('2003/04', { goals: 1 })], undefined)?.title).toBe('Doelpunten per seizoen')
    expect(seasonBarsOf([season('2003/04', { goals: 0 })], 'middenvelder')).toBeUndefined()
  })

  it('keeps every season, one without a figure without a value and without the matches behind it', () => {
    const bars = seasonBarsOf(
      [season('2005/06', { goals: 5 }), season('2004/05', { goals: undefined }), season('2003/04', { goals: 0 })],
      'aanvaller',
    )

    expect(bars?.rows).toStrictEqual([
      { matches: 20, season: '2003/04', value: 0 },
      { season: '2004/05', value: undefined },
      { matches: 20, season: '2005/06', value: 5 },
    ])
  })

  it('counts a season in which a goalkeeper did not play as 0, also without a line-up, with no matches', () => {
    const bars = seasonBarsOf(
      [
        season('2005/06', { cleanSheets: 0, played: 0 }),
        season('2004/05', { cleanSheets: undefined, played: 0, source: 'wikipedia' }),
        season('2003/04', { cleanSheets: 0, played: 5 }),
      ],
      'doelman',
    )

    expect(bars?.rows).toStrictEqual([
      { matches: 5, season: '2003/04', value: 0 },
      { season: '2004/05', value: 0 },
      { season: '2005/06', value: 0 },
    ])
  })

  it('does not know the figure of a season without a match of his in only part of the line-ups', () => {
    const seasons = [
      season('2004/05', { cleanSheets: 3, played: 10 }),
      season('2003/04', { cleanSheets: 0, played: 0, source: 'some-lineups' }),
    ]

    for (const line of ['doelman', 'verdediger'] as const) {
      expect(seasonBarsOf(seasons, line)?.rows[0]).toStrictEqual({ season: '2003/04', value: undefined })
    }
  })

  it('shows the matches for a defender and the clean sheets for a goalkeeper from one season on', () => {
    const one = [season('2003/04', { cleanSheets: 9, played: 30 })]

    expect(seasonBarsOf(one, 'verdediger')?.title).toBe('Wedstrijden per seizoen')
    expect(seasonBarsOf(one, 'doelman')?.title).toBe('De nul per seizoen')
    expect(seasonBarsOf(one, 'doelman')?.rows).toHaveLength(1)
  })

  describe('the matches of a defender against the season of the club (#2784)', () => {
    const club = { absent: 0, played: 36, recorded: 28, season: '2003/04', toPlay: 0 }
    const rowsOf = (extra: Partial<PlayerSeason>) =>
      seasonBarsOf([season('2003/04', { played: 3, ...extra })], 'verdediger')?.rows

    it('has all the matches the club played behind his, and apart those without a line-up', () => {
      expect(rowsOf({ club: { ...club, absent: 25 } })).toStrictEqual([
        { matches: 36, noLineUp: 8, recorded: 28, season: '2003/04', toPlay: 0, value: 3 },
      ])
    })

    it('does not count a match of his from the table of Wikipedia as one without a line-up', () => {
      const [row] = rowsOf({ club: { ...club, absent: 20, recorded: 20 }, played: 10, source: 'wikipedia' }) ?? []

      expect(row?.noLineUp).toBe(6)
    })

    it('has the matches still to play of the season that is going on', () => {
      const [row] = rowsOf({ club: { ...club, played: 19, recorded: 19, toPlay: 18 }, played: 19 }) ?? []

      expect(row).toMatchObject({ matches: 19, noLineUp: 0, toPlay: 18, value: 19 })
    })

    it('has no matches behind a season of which we miss league matches', () => {
      const missingLeague = { played: 38, unknown: 34 }

      expect(rowsOf({ club: { ...club, missingLeague } })).toStrictEqual([
        { missingLeague, season: '2003/04', value: 3 },
      ])
    })

    it('leaves the goals and the clean sheets as they were', () => {
      const clubbed = [season('2003/04', { cleanSheets: 2, club, goals: 2, played: 3 })]

      for (const line of ['doelman', 'aanvaller'] as const) {
        expect(seasonBarsOf(clubbed, line)?.rows).toStrictEqual([{ matches: 3, season: '2003/04', value: 2 }])
      }
    })
  })

  it('has no card without a single season with a figure', () => {
    const none = [season('2003/04', { cleanSheets: undefined, played: undefined })]

    expect(seasonBarsOf(none, 'verdediger')).toBeUndefined()
    expect(seasonBarsOf(none, 'doelman')).toBeUndefined()
    expect(seasonBarsOf([season('2003/04', { goals: undefined })], 'aanvaller')).toBeUndefined()
  })
})

describe('goalQuartersOf', () => {
  const withGoals = (...goals: CareerGoal[]) => [season('2003/04', { goalMoments: goals })]

  it('counts the goals per quarter of an hour', () => {
    const quarters = goalQuartersOf(
      withGoals(goal(1), goal(15), goal(16), goal(45), goal(46), goal(90), goal(61), goal(75)),
    )

    expect(quarters?.counts).toEqual([2, 1, 1, 1, 2, 1])
  })

  it('counts a goal in added time with the quarter before it, and drops a goal in extra time', () => {
    const quarters = goalQuartersOf(
      withGoals(goal(45, 2), goal(90, 3), goal(10), goal(20), goal(30), goal(105), goal(50), goal(70)),
    )

    expect(quarters?.counts).toEqual([1, 2, 1, 1, 1, 1])
  })

  it('has a card from 8 goals with a minute on, not with 7', () => {
    const seven = [1, 2, 3, 4, 5, 6, 7].map((minute) => goal(minute))

    expect(goalQuartersOf(withGoals(...seven))).toBeUndefined()
    expect(goalQuartersOf(withGoals(...seven, goal(undefined)))).toBeUndefined()
    expect(goalQuartersOf(withGoals(...seven, goal(8)))).toBeDefined()
  })

  it('says how many goals have no minute', () => {
    const goals = [5, 10, 20, 30, 40, 50, 60, 70].map((minute) => goal(minute))

    expect(goalQuartersOf(withGoals(...goals, goal(undefined)))).toMatchObject({ total: 9, unknown: 1 })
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
    ).toEqual({
      benched: 0,
      cameOn: 5,
      counted: 42,
      played: 73,
      playedBeforeBench: true,
      sentOff: 1,
      substituted: 8,
      whole: 28,
    })
  })

  it('adds up the matches on the bench, which count neither for the card nor for its limit', () => {
    const card = howHePlayedOf([
      season('2026/27', { benched: 4, played: 3, playedHow: how(3, 0, 0) }),
      season('2025/26', { benched: 7, played: 2, playedHow: how(0, 0, 2) }),
    ])

    expect(card).toMatchObject({ benched: 11, counted: 5, played: 5, playedBeforeBench: false })
    expect(howHePlayedOf([season('2026/27', { benched: 20, played: 4, playedHow: how(4, 0, 0) })])).toBeUndefined()
  })

  it('counts matches from before 2020/21 only when he played one', () => {
    const since = season('2020/21', { benched: 1, played: 5, playedHow: how(5, 0, 0) })

    expect(howHePlayedOf([since])?.playedBeforeBench).toBe(false)
    expect(howHePlayedOf([since, season('2019/20', { played: 1, playedHow: how(1, 0, 0) })])?.playedBeforeBench).toBe(
      true,
    )
    expect(howHePlayedOf([since, season('2019/20', { played: 0, playedHow: how(0, 0, 0) })])?.playedBeforeBench).toBe(
      false,
    )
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
   * he has a row in. A season whose every match has a record that is `klaar` has its figures
   * from the line-ups; `table` gives a season the figures of Wikipedia.
   */
  type Played = { cameOn?: boolean; minutes: number; red?: boolean; starter?: boolean; substituted?: boolean }
  type Game = {
    competition?: Competition
    counted?: boolean
    extraTime?: boolean
    him?: Played
    season: string
  }

  const factsOf = (games: readonly Game[], tables: readonly string[] = []): PlayerSeasonFacts => {
    const clubMatches: ClubMatch[] = games.map((game, index) => ({
      competition: game.competition ?? 'Eredivisie',
      counted: game.counted ?? true,
      extraTime: game.extraTime ?? false,
      id: index + 1,
      matchDate: `${game.season.slice(0, 4)}-09-${String(index + 1).padStart(2, '0')}`,
      season: game.season,
    }))
    const appearances: SeasonAppearance[] = games.flatMap((game, index) =>
      game.him === undefined || game.counted === false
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
          played: inSeason.length,
          recorded: inSeason.filter(({ counted }) => counted).length,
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

  it('has the bench and not in the squad as not played, and a match without a finished record as no line-up', () => {
    const facts = factsOf([
      { him: whole, season: '2003/04' },
      // On the bench: in the record, but not in the line-up and he didn't come on.
      { him: { minutes: 0, starter: false }, season: '2003/04' },
      { season: '2003/04' },
      { counted: false, him: whole, season: '2003/04' },
    ])

    expect(placesOf(facts)?.[0]).toEqual([{ height: 1, tone: 'whole' }, 'not-played', 'not-played', 'no-line-up'])
  })

  it('has "geen opstellingen" for a season without line-ups between two with, and none before the first', () => {
    const facts = factsOf(
      [
        { counted: false, season: '2001/02' },
        { him: whole, season: '2002/03' },
        { counted: false, season: '2003/04' },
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
        { counted: false, season: '2002/03' },
        { counted: false, season: '2003/04' },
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

describe('a match of howPerMatchOf whose minutes we do not know', () => {
  it('has a bar without a height, and is counted', () => {
    const facts: PlayerSeasonFacts = {
      appearances: [
        {
          cameOn: true,
          goalsAgainst: 0,
          match: {
            competition: 'Eredivisie',
            id: 1,
            matchDate: '2003-09-01',
            neutral: false,
            opponent: 'Testclub',
            round: '1',
            season: '2003/04',
          },
          red: false,
          season: '2003/04',
          starter: false,
          substituted: false,
          yellow: false,
        } as unknown as SeasonAppearance,
      ],
      assists: [],
      clubMatches: [
        {
          competition: 'Eredivisie',
          counted: true,
          extraTime: false,
          id: 1,
          matchDate: '2003-09-01',
          season: '2003/04',
        },
      ],
      goals: [],
      matchCounts: [{ played: 1, recorded: 1, season: '2003/04' }],
      minutes: [{ competition: 'Eredivisie', matchId: 1, minutes: undefined, season: '2003/04' }],
      players: [{ season: '2003/04', shirtNumber: null }],
      tables: [],
    }
    const found = howPerMatchOf(facts, 'all')

    expect(found?.rows.flatMap((row) => ('places' in row ? row.places : []))).toEqual([
      { height: null, tone: 'came-on' },
    ])
    expect(found?.unknownMinutes).toBe(1)
  })
})
