import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { topScorersOf } from './matches'
import { assistMatchesOf, type ScorerMatch, scorerMatchesOf, substituteMatchesOf } from './scorer-matches'

type Goal = PublicMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (round: string, matchDate: string, goals: Goal[], options: Partial<ScorerMatch> = {}): ScorerMatch => ({
  competition: 'Eredivisie',
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate,
  neutral: false,
  opponent: 'Testclub',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round,
  stadium: null,
  status: 'played',
  ...options,
})

const noLinks = new Map<string, string>()

describe('scorerMatchesOf', () => {
  it('keeps whether the match went to extra time (#2644)', () => {
    const matches = [match('Speelronde 1', '2026-08-01', [goal('Proefman')], { extraTime: true })]

    expect(scorerMatchesOf(matches, 'all', noLinks).get('name:Proefman')?.[0]?.extraTime).toBe(true)
  })

  it('lists the matches of a scorer, the newest first, with per goal the minute and the score', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Proefman', { minute: 12 }), goal('Proefman', { minute: 67 })]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman', { minute: 90, stoppageMinutes: 3 }), goal('Nepper')], {
        home: false,
        opponent: 'Voorbeeld Boys',
      }),
    ]
    const result = scorerMatchesOf(matches, 'all', noLinks)

    expect(result.get('name:Proefman')).toEqual([
      {
        date: '2026-08-08',
        dateText: '8 aug 2026',
        extraTime: false,
        // Away, so our goals are those of the second club.
        goals: [{ minute: 90, penalty: false, score: { away: 2, home: 0 }, stoppageMinutes: 3 }],
        goalsAgainst: 0,
        goalsFor: 2,
        home: false,
        href: undefined,
        id: 'Eredivisie|Speelronde 2',
        neutral: false,
        opponent: 'Voorbeeld Boys',
        stadium: null,
      },
      {
        date: '2026-08-01',
        dateText: '1 aug 2026',
        extraTime: false,
        goals: [
          { minute: 12, penalty: false, score: { away: 0, home: 1 } },
          { minute: 67, penalty: false, score: { away: 0, home: 2 } },
        ],
        goalsAgainst: 0,
        goalsFor: 2,
        home: true,
        href: undefined,
        id: 'Eredivisie|Speelronde 1',
        neutral: false,
        opponent: 'Testclub',
        stadium: null,
      },
    ])
    expect(result.get('name:Nepper')).toHaveLength(1)
  })

  it('links a match that has a page, by competition and round', () => {
    const hrefs = new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2026-27/2026-08-01-testclub']])
    const result = scorerMatchesOf([match('Speelronde 1', '2026-08-01', [goal('Proefman')])], 'all', hrefs)

    expect(result.get('name:Proefman')?.[0]?.href).toBe('/wedstrijden/2026-27/2026-08-01-testclub')
  })

  it('leaves out own goals, goals of the opponent, matches not played and other competitions', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Teststraat', { ownGoal: true }), goal('Proefman', { ours: false })]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman')], { status: 'postponed' }),
      match('Eerste ronde', '2026-08-15', [goal('Proefman')], { competition: 'KNVB Beker' }),
    ]
    const result = scorerMatchesOf(matches, 'league', noLinks)

    expect(result.size).toBe(0)
  })

  const goalsFor = (goals: Goal[], options: Partial<ScorerMatch> = {}) =>
    scorerMatchesOf([match('Speelronde 1', '2026-08-01', goals, options)], 'all', noLinks).get('name:Proefman')?.[0]
      ?.goals
  const scoresOf = (goals: Goal[], options: Partial<ScorerMatch> = {}) =>
    goalsFor(goals, options)?.map((line) => line.score && `${line.score.home}-${line.score.away}`)
  const theirs = (options: Partial<Goal> = {}) => goal('Tegenman', { ours: false, ...options })

  it('gives the score after each goal, the home club first, counting the goals of both clubs', () => {
    const goals = [
      goal('Proefman', { minute: 80 }),
      theirs({ minute: 20 }),
      goal('Nepper', { minute: 40 }),
      goal('Proefman', { minute: 10 }),
    ]

    // In the order of the clock, whatever the order they came in.
    expect(goalsFor(goals)?.map((line) => line.minute)).toEqual([10, 80])
    expect(scoresOf(goals)).toEqual(['1-0', '3-1'])
    expect(scoresOf(goals, { home: false })).toEqual(['0-1', '1-3'])
  })

  it('counts an own goal of the opponent for us, and keeps goals in the same minute in their order', () => {
    const own = goal('Tegenman', { minute: 5, ownGoal: true })

    expect(scoresOf([own, goal('Proefman', { minute: 50 })])).toEqual(['2-0'])
    expect(scoresOf([theirs({ minute: 45 }), goal('Proefman', { minute: 45 })])).toEqual(['1-1'])
    expect(scoresOf([goal('Proefman', { minute: 45 }), theirs({ minute: 45 })])).toEqual(['1-0'])
    // 45+2 is before 46.
    expect(scoresOf([theirs({ minute: 46 }), goal('Proefman', { minute: 45, stoppageMinutes: 2 })])).toEqual(['1-0'])
  })

  it('gives no score when a goal of either club has no minute, or the goals do not add up to the result', () => {
    expect(scoresOf([goal('Proefman', { minute: 10 }), theirs({ minute: null })])).toEqual([undefined])
    expect(scoresOf([goal('Proefman', { minute: 10 }), goal('Nepper', { minute: null })])).toEqual([undefined])
    expect(scoresOf([goal('Proefman', { minute: 10 })], { goalsFor: 2 })).toEqual([undefined])
    expect(scoresOf([goal('Proefman', { minute: 10 })], { goalsAgainst: 1 })).toEqual([undefined])
    expect(goalsFor([goal('Proefman', { minute: 10 }), theirs({ minute: null })])).toEqual([
      { minute: 10, penalty: false },
    ])
  })

  it('gives the score without minutes when only this player scored and the opponent did not', () => {
    const unknown = goal('Proefman', { minute: null })

    expect(goalsFor([unknown])).toEqual([{ penalty: false, score: { away: 0, home: 1 } }])
    expect(scoresOf([unknown, unknown])).toEqual(['1-0', '2-0'])
    expect(scoresOf([unknown], { home: false })).toEqual(['0-1'])
    // Another scorer of ours, a goal of theirs or one with a minute: the order is unknown.
    expect(scoresOf([unknown, goal('Nepper', { minute: null })])).toEqual([undefined])
    expect(scoresOf([unknown, goal('Tegenman', { minute: null, ownGoal: true })])).toEqual([undefined])
    expect(scoresOf([unknown, theirs({ minute: null })])).toEqual([undefined])
    expect(scoresOf([unknown, goal('Proefman', { minute: 12 })])).toEqual([undefined, undefined])
    expect(scoresOf([unknown], { goalsFor: 2 })).toEqual([undefined])
  })

  it('keeps each goal of the player, also one we know nothing of, and marks a penalty', () => {
    expect(goalsFor([goal('Proefman', { minute: 12 }), goal('Proefman', { minute: null, penalty: true })])).toEqual([
      { minute: 12, penalty: false },
      { penalty: true },
    ])
    expect(goalsFor([goal('Proefman', { minute: null }), goal('Nepper', { minute: null })])).toEqual([
      { penalty: false },
    ])
  })

  it('keeps each scorer of a match apart, with their goals in the order of the match', () => {
    const goals = [
      goal('Proefman', { minute: 8 }),
      goal('Nepper', { minute: 30 }),
      goal('Proefman', { minute: 80, penalty: true }),
    ]
    const result = scorerMatchesOf([match('Speelronde 1', '2026-08-01', goals)], 'all', noLinks)

    expect([...result.keys()]).toEqual(['name:Proefman', 'name:Nepper'])
    expect(result.get('name:Proefman')?.[0]?.goals).toEqual([
      { minute: 8, penalty: false, score: { away: 0, home: 1 } },
      { minute: 80, penalty: true, score: { away: 0, home: 3 } },
    ])
    expect(result.get('name:Nepper')?.[0]?.goals).toEqual([{ minute: 30, penalty: false, score: { away: 0, home: 2 } }])
  })

  it('keeps two matches on one day apart, in the order they came in', () => {
    const matches = [
      match('Halve finale', '2026-08-01', [goal('Proefman')], { competition: 'KNVB Beker' }),
      match('Speelronde 1', '2026-08-01', [goal('Proefman')]),
    ]

    expect(
      scorerMatchesOf(matches, 'all', noLinks)
        .get('name:Proefman')
        ?.map((line) => line.id),
    ).toEqual(['KNVB Beker|Halve finale', 'Eredivisie|Speelronde 1'])
  })

  it('counts the same goals as the row: none of a match without a score, and none of a shoot-out', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Proefman')]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman')], { goalsAgainst: null, goalsFor: null }),
      // A shoot-out decided this one: its kicks are not goals of the match, only the 1–1 is.
      {
        ...match('Finale', '2026-08-15', [goal('Proefman'), goal('Tegenman', { ours: false })], {
          competition: 'KNVB Beker',
        }),
        penaltiesAgainst: 2,
        penaltiesFor: 4,
      },
    ]
    const lines = scorerMatchesOf(matches, 'all', noLinks).get('name:Proefman')

    expect(lines?.map((line) => line.id)).toEqual(['KNVB Beker|Finale', 'Eredivisie|Speelronde 1'])
    expect(topScorersOf(matches)).toMatchObject([{ goals: 2, player: 'Proefman' }])
  })

  it('writes the day without the weekday and with the year, also of an old season', () => {
    const result = scorerMatchesOf([match('Speelronde 1', '1995-08-19', [goal('Proefman')])], 'all', noLinks)

    expect(result.get('name:Proefman')?.[0]).toMatchObject({ date: '1995-08-19', dateText: '19 aug 1995' })
  })
})

describe('the shoot-out under a top scorer', () => {
  it('goes with a match that had one, won or lost, and not with the others', () => {
    const scored = (round: string, matchDate: string, options: Partial<ScorerMatch> = {}) =>
      match(round, matchDate, [goal('Proefman', { minute: 12 })], options)
    const [lines] = scorerMatchesOf(
      [
        scored('Halve finale', '2027-04-01', { penaltiesAgainst: 4, penaltiesFor: 2 }),
        scored('Finale', '2027-05-01', { penaltiesAgainst: 4, penaltiesFor: 5 }),
        scored('Speelronde 1', '2026-08-01'),
      ],
      'all',
      noLinks,
    ).values()

    expect(lines!.map(({ penaltiesAgainst, penaltiesFor }) => [penaltiesFor, penaltiesAgainst])).toEqual([
      [5, 4],
      [2, 4],
      [undefined, undefined],
    ])
    expect(lines![2]).not.toHaveProperty('penaltiesFor')
  })
})

describe('substituteMatchesOf', () => {
  const reported = (round: string, goals: Parameters<typeof substituteMatchesOf>[0][number]['goals']) => ({
    cameOn: { minute: 70, stoppageMinutes: null },
    competition: 'Eredivisie' as const,
    goals,
    round,
  })
  const told = (minute: null | number, options: { ours?: boolean; scored?: boolean } = {}) => ({
    minute,
    ours: true,
    penalty: false,
    scored: true,
    stoppageMinutes: null,
    ...options,
  })
  const result = (round: string, matchDate: string, goalsFor: number, goalsAgainst: number) =>
    match(round, matchDate, [], { goalsAgainst, goalsFor })

  it('keeps whether the match of a substitute went to extra time (#2644)', () => {
    const [line] = substituteMatchesOf(
      [reported('Speelronde 1', [told(105)])],
      [{ ...result('Speelronde 1', '2026-08-01', 1, 0), extraTime: true }],
      noLinks,
    )

    expect(line?.extraTime).toBe(true)
  })

  it('lists only the matches of the report, the newest first, with when he came on and the score after his goal', () => {
    const lines = substituteMatchesOf(
      [
        reported('Speelronde 1', [told(12, { ours: false, scored: false }), told(78)]),
        reported('Speelronde 3', [told(80)]),
      ],
      [
        result('Speelronde 1', '2026-08-01', 1, 1),
        result('Speelronde 2', '2026-08-08', 4, 0),
        result('Speelronde 3', '2026-08-15', 1, 0),
      ],
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/een']]),
    )

    expect(lines.map((line) => line.id)).toEqual(['Eredivisie|Speelronde 3', 'Eredivisie|Speelronde 1'])
    expect(lines[1]).toEqual({
      cameOn: { minute: 70 },
      date: '2026-08-01',
      dateText: '1 aug 2026',
      extraTime: false,
      goals: [{ minute: 78, penalty: false, score: { away: 1, home: 1 } }],
      goalsAgainst: 1,
      goalsFor: 1,
      home: true,
      href: '/wedstrijden/een',
      id: 'Eredivisie|Speelronde 1',
      neutral: false,
      opponent: 'Testclub',
      stadium: null,
    })
  })

  it('leaves the score out when a goal of the match has no minute, and keeps the added time of the substitution', () => {
    const [line] = substituteMatchesOf(
      [
        {
          ...reported('Speelronde 1', [told(60), told(null, { ours: false, scored: false })]),
          cameOn: { minute: 45, stoppageMinutes: 2 },
        },
      ],
      [result('Speelronde 1', '2026-08-01', 1, 1)],
      noLinks,
    )

    expect(line!.goals).toEqual([{ minute: 60, penalty: false }])
    expect(line!.cameOn).toEqual({ minute: 45, stoppageMinutes: 2 })
  })

  it('gives the shoot-out of a match that had one, won or lost', () => {
    const lines = substituteMatchesOf(
      [reported('Finale', [told(60)]), reported('Halve finale', [told(60)])],
      [
        { ...result('Halve finale', '2027-04-01', 1, 1), penaltiesAgainst: 4, penaltiesFor: 2 },
        { ...result('Finale', '2027-05-01', 2, 2), penaltiesAgainst: 4, penaltiesFor: 5 },
      ],
      noLinks,
    )

    expect(lines.map(({ penaltiesAgainst, penaltiesFor }) => [penaltiesFor, penaltiesAgainst])).toEqual([
      [5, 4],
      [2, 4],
    ])
  })

  it('says nothing about coming on when the report has no substitution', () => {
    const [line] = substituteMatchesOf(
      [{ ...reported('Speelronde 1', [told(60)]), cameOn: null }],
      [result('Speelronde 1', '2026-08-01', 1, 0)],
      noLinks,
    )

    expect(line).not.toHaveProperty('cameOn')
  })
})

describe('the matches of the penalty takers (#2722)', () => {
  const matches = [
    match('Speelronde 1', '2026-08-01', [
      goal('Proefman', { minute: 12 }),
      goal('Proefman', { minute: 67, penalty: true }),
    ]),
    match('Speelronde 2', '2026-08-08', [goal('Proefman', { minute: 30 })]),
    match('Speelronde 3', '2026-08-15', [
      goal('Proefman', { minute: null, penalty: true }),
      goal('Proefman', { minute: null, penalty: true }),
    ]),
  ]

  it('has only the matches with a penalty of the player, and only those goals, without "str."', () => {
    const lines = scorerMatchesOf(matches, 'all', noLinks, { penaltiesOnly: true }).get('name:Proefman')

    expect(lines?.map((line) => [line.date, line.goals.length])).toEqual([
      ['2026-08-15', 2],
      ['2026-08-01', 1],
    ])
    expect(lines?.[1]?.goals).toEqual([{ minute: 67, penalty: false, score: { away: 0, home: 2 } }])
  })
})

describe('assistMatchesOf (#2722)', () => {
  it('passes on how many assists of a match have no known goal, with no goal for them (#2840)', () => {
    const [line] = assistMatchesOf(
      [{ competition: 'Eredivisie', goals: [], round: 'Speelronde 1', unplaced: 2 }],
      [match('Speelronde 1', '2026-08-01', [], { goalsAgainst: 0, goalsFor: 2 })],
      new Map(),
    )

    expect(line).toMatchObject({ goals: [], unplaced: 2 })
  })

  const told = (minute: number, assisted: boolean) => ({
    assisted,
    minute,
    ours: true,
    penalty: false,
    stoppageMinutes: null,
  })

  it('lists the matches of the assists, the newest first, with the minute and the score of each, and no scorer', () => {
    const lines = assistMatchesOf(
      [
        { competition: 'Eredivisie', goals: [told(12, false), told(78, true)], round: 'Speelronde 1' },
        { competition: 'Eredivisie', goals: [told(5, true), told(9, true)], round: 'Speelronde 2' },
      ],
      [
        match('Speelronde 1', '2026-08-01', [], { goalsAgainst: 0, goalsFor: 2 }),
        match('Speelronde 2', '2026-08-08', [], { goalsAgainst: 0, goalsFor: 2 }),
      ],
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/een']]),
    )

    expect(lines.map((line) => [line.date, line.href, line.goals])).toEqual([
      [
        '2026-08-08',
        undefined,
        [
          { minute: 5, penalty: false, score: { away: 0, home: 1 } },
          { minute: 9, penalty: false, score: { away: 0, home: 2 } },
        ],
      ],
      ['2026-08-01', '/wedstrijden/een', [{ minute: 78, penalty: false, score: { away: 0, home: 2 } }]],
    ])
  })
})
