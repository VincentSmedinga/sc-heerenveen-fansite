import { describe, expect, it } from 'vitest'

import {
  ageOnDay,
  type AllTimeMatch,
  allTimeScorersOf,
  clubTopScorersOf,
  countRows,
  lineupLine,
  multipleGoalsOf,
  penaltiesOf,
  playerFeatsOf,
  playerRecordsOf,
  playerSquadsOf,
  squadSeasonsOf,
  yearsAtClub,
} from './all-time-players'

type Goal = AllTimeMatch['goals'][number]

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

const person = (id: number, family: string, options: Partial<Goal> = {}) =>
  goal(family, { personFamilyName: family, personGivenName: 'Pier', personId: id, ...options })

/** A played match of ours in a season, with these goals and the result they add up to. */
const inSeason = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season,
  stadium: null,
  status: 'played',
  ...options,
})

const noSeasons = new Map<number, string[]>()

describe('yearsAtClub', () => {
  it('runs from the start of the first season to the end of the last', () => {
    expect(yearsAtClub(['2013/14', '2012/13'])).toBe('2012–2014')
  })

  it('counts a single season as the two years it spans', () => {
    expect(yearsAtClub(['1999/00'])).toBe('1999–2000')
  })

  it('stays a bar for a player we know no seasons of', () => {
    expect(yearsAtClub(undefined)).toBe('–')
    expect(yearsAtClub([])).toBe('–')
  })
})

describe('allTimeScorersOf', () => {
  it('counts a person who scored in two seasons once, with the years from the squad', () => {
    const { top } = allTimeScorersOf(
      [
        inSeason('2010/11', [person(1, 'Dijk'), person(1, 'Dijk')]),
        inSeason('2011/12', [person(1, 'Dijk', { player: 'P. Dijk' }), person(2, 'Berg')]),
      ],
      'all',
      new Map([[1, ['2010/11', '2011/12', '2012/13']]]),
    )

    expect(top.map(({ goals, players, position }) => [position, goals, players[0].id, players[0].years])).toEqual([
      [1, 3, 'person:1', '2010–2013'],
      [2, 1, 'person:2', '–'],
    ])
  })

  it('has every place in the whole list, and the first ten of them for the card', () => {
    const goals = Array.from({ length: 30 }, (_, index) =>
      Array.from({ length: 31 - index }, () => goal(`Speler ${String(index).padStart(2, '0')}`)),
    ).flat()
    const { all, top, total } = allTimeScorersOf([inSeason('2010/11', goals)], 'all', noSeasons)

    expect(total).toBe(30)
    expect(top.map((place) => place.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(all.map((place) => place.position)).toEqual(Array.from({ length: 30 }, (_, index) => index + 1))
    expect(all.slice(0, 10)).toEqual(top)
  })

  it('gives players who share a place one place, and the place of the tenth belongs to all who share it', () => {
    const counts = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 3, 1]
    const goals = counts.flatMap((count, index) => Array.from({ length: count }, () => goal(`Speler ${index + 10}`)))
    const { all, top } = allTimeScorersOf([inSeason('2010/11', goals)], 'all', noSeasons)

    expect(top.at(-1)?.players).toHaveLength(2)
    expect(top.at(-1)).toMatchObject({ goals: 3, position: 10 })
    expect(all.slice(top.length)).toEqual([expect.objectContaining({ goals: 1, position: 12 })])
  })

  it('says from which season it counts: the first season with a match, whatever the order', () => {
    expect(
      allTimeScorersOf(
        [inSeason('2012/13', [goal('A')]), inSeason('2010/11', []), inSeason('2011/12', [goal('B')])],
        'all',
        noSeasons,
      ).since,
    ).toBe('2010/11')
    expect(allTimeScorersOf([], 'all', noSeasons).since).toBeUndefined()
  })

  it('follows the choice: the Eredivisie alone leaves out a goal in the cup', () => {
    const matches = [
      inSeason('2010/11', [goal('Liga')]),
      inSeason('2010/11', [goal('Beker'), goal('Beker')], { competition: 'KNVB Beker' }),
    ]
    const names = (choice: 'all' | 'league') =>
      allTimeScorersOf(matches, choice, noSeasons).top.flatMap((place) => place.players.map((player) => player.player))

    expect(names('all')).toEqual(['Beker', 'Liga'])
    expect(names('league')).toEqual(['Liga'])
  })
})

describe('multipleGoalsOf', () => {
  const pair = (name: string) => [goal(name), goal(name)]

  it('lists every time with two goals or more, the most first and then the newest, a penalty included', () => {
    const { list } = multipleGoalsOf(
      [
        inSeason('2010/11', [goal('Drie'), goal('Drie'), goal('Drie', { penalty: true }), goal('Een')]),
        inSeason('2009/10', pair('Oud')),
        inSeason('2012/13', pair('Nieuw'), { home: false, opponent: 'HZVV' }),
      ],
      'all',
    )

    expect(list.map((item) => [item.scorer.player, item.goals, item.match.date])).toEqual([
      ['Drie', 3, '2010-09-12'],
      ['Nieuw', 2, '2012-09-12'],
      ['Oud', 2, '2009-09-12'],
    ])
    expect(list[1]?.match).toMatchObject({ goalsAgainst: 0, goalsFor: 2, home: false, opponent: 'HZVV' })
  })

  it('does not count own goals of ours, or the goals of the opponent', () => {
    const own = [goal('Eigen', { ours: false, ownGoal: true }), goal('Eigen', { ours: false, ownGoal: true })]
    const them = [goal('Zij', { ours: false }), goal('Zij', { ours: false })]

    expect(multipleGoalsOf([inSeason('2010/11', [...own, ...them])], 'all').list).toEqual([])
  })

  it('counts how often each player did it, level players on one place', () => {
    const { all } = multipleGoalsOf(
      [inSeason('2010/11', pair('Alfa')), inSeason('2011/12', pair('Alfa')), inSeason('2012/13', pair('Beta'))],
      'all',
    )

    expect(all.map(({ position, scorer, times }) => [position, scorer.player, times])).toEqual([
      [1, 'Alfa', 2],
      [2, 'Beta', 1],
    ])
  })

  it('keeps whether the match went to extra time (#2644)', () => {
    const [item] = multipleGoalsOf([inSeason('2010/11', pair('Alfa'), { extraTime: true })], 'all').list

    expect(item?.match.extraTime).toBe(true)
  })

  it('counts a match whose goals we do not know for nothing', () => {
    expect(multipleGoalsOf([inSeason('2010/11', [], { goalsAgainst: 0, goalsFor: 3 })], 'all').list).toEqual([])
  })

  it('follows the choice of competition', () => {
    const matches = [inSeason('2010/11', pair('Beker'), { competition: 'KNVB Beker' })]

    expect(multipleGoalsOf(matches, 'cup').list).toHaveLength(1)
    expect(multipleGoalsOf(matches, 'league').list).toEqual([])
  })
})

describe('penaltiesOf', () => {
  it('counts the penalties of sc Heerenveen per player, and the total', () => {
    const { top, total } = penaltiesOf(
      [
        inSeason('2010/11', [goal('Alfa', { penalty: true }), goal('Alfa', { penalty: true }), goal('Beta')]),
        inSeason('2011/12', [
          goal('Beta', { penalty: true }),
          goal('Tegen', { ours: false, penalty: true }),
          goal('Eigen', { ours: false, ownGoal: true }),
        ]),
      ],
      'all',
    )

    expect(total).toBe(3)
    expect(top.shown.map(({ position, scorer, times }) => [position, scorer.player, times])).toEqual([
      [1, 'Alfa', 2],
      [2, 'Beta', 1],
    ])
  })

  it('has nothing when no match has a penalty', () => {
    expect(penaltiesOf([inSeason('2010/11', [goal('Alfa')])], 'all')).toEqual({
      all: [],
      top: { left: [], shown: [] },
      total: 0,
    })
  })
})

describe('countRows', () => {
  it('puts players with the same count in one row, with the place they share', () => {
    const { top } = penaltiesOf(
      [inSeason('2010/11', [goal('Alfa', { penalty: true }), goal('Beta', { penalty: true })])],
      'all',
    )

    expect(
      countRows(top.shown).map(({ goals, players, position }) => [position, goals, players.map((p) => p.player)]),
    ).toEqual([[1, 1, ['Alfa', 'Beta']]])
  })
})

describe('lineupLine', () => {
  it('says the stretches whose line-ups we have and that some cover a part of the matches', () => {
    expect(lineupLine(['1990/91', '1991/92', '2005/06', '2026/27'], '2026/27')).toBe(
      'Opstellingen kennen we van 1990/91 tot en met 1991/92, in 2005/06 en vanaf 2026/27. Van sommige seizoenen kennen we maar een deel van de wedstrijden.',
    )
  })

  it('says "in" for one season and "vanaf" for a stretch that is still open', () => {
    expect(lineupLine(['2004/05', '2025/26', '2026/27'], '2026/27')).toContain('in 2004/05 en vanaf 2025/26')
  })

  it('says so when no season has line-ups', () => {
    expect(lineupLine([], '2026/27')).toBe('Opstellingen kennen we nog van geen enkel seizoen.')
  })
})

describe('clubTopScorersOf', () => {
  it('has the first place of each season, the newest season first', () => {
    const rows = clubTopScorersOf(
      [
        inSeason('2001/02', [person(1, 'Een'), person(1, 'Een'), person(2, 'Twee')]),
        inSeason('2002/03', [person(2, 'Twee'), person(3, 'Drie'), person(3, 'Drie'), person(3, 'Drie')]),
      ],
      'all',
    )

    expect(rows.map((row) => [row.season, row.goals, row.players.map((player) => player.player)])).toEqual([
      ['2002/03', 3, ['Pier Drie']],
      ['2001/02', 2, ['Pier Een']],
    ])
  })

  it('counts a person who scored in two competitions as one, like the card of a season', () => {
    const [row] = clubTopScorersOf(
      [
        inSeason('2001/02', [person(1, 'Een')]),
        inSeason('2001/02', [person(1, 'Een')], { competition: 'KNVB Beker' }),
        inSeason('2001/02', [person(2, 'Twee')]),
      ],
      'all',
    )

    expect(row?.goals).toBe(2)
    expect(row?.players).toHaveLength(1)
  })

  it('puts everybody who shares the first place in the row, from A to Z', () => {
    const [row] = clubTopScorersOf(
      [
        inSeason('2001/02', [
          person(2, 'Zeta'),
          person(2, 'Zeta'),
          person(1, 'Alfa'),
          person(1, 'Alfa'),
          person(3, 'Laag'),
        ]),
      ],
      'all',
    )

    expect(row?.players.map((player) => player.surname)).toEqual(['Alfa', 'Zeta'])
  })

  it('follows the choice of competition and leaves out a season without a match in it', () => {
    const matches = [
      inSeason('2001/02', [person(1, 'Een')]),
      inSeason('2002/03', [person(2, 'Twee')], { competition: 'KNVB Beker' }),
    ]

    expect(clubTopScorersOf(matches, 'cup').map((row) => row.season)).toEqual(['2002/03'])
    expect(clubTopScorersOf(matches, 'league').map((row) => row.season)).toEqual(['2001/02'])
  })

  it('marks a season with a match without scorers as incomplete', () => {
    const rows = clubTopScorersOf(
      [
        inSeason('2001/02', [person(1, 'Een')]),
        inSeason('2001/02', [], { goalsFor: 2 }),
        inSeason('2002/03', [person(1, 'Een')]),
      ],
      'all',
    )

    expect(rows.map((row) => [row.season, row.incomplete])).toEqual([
      ['2002/03', false],
      ['2001/02', true],
    ])
  })

  it('has no rows when no scorer is known', () => {
    expect(clubTopScorersOf([inSeason('2001/02', [], { goalsFor: 2 })], 'all')).toEqual([])
  })
})

describe('ageOnDay', () => {
  it('counts whole years and the days since the last birthday', () => {
    expect(ageOnDay('2000-03-04', '2017-03-04')).toEqual({ days: 0, years: 17 })
    expect(ageOnDay('2000-03-04', '2017-03-03')).toEqual({ days: 364, years: 16 })
    expect(ageOnDay('2000-03-04', '2017-06-12')).toEqual({ days: 100, years: 17 })
  })

  it('gives a birthday of 29 February its day on 1 March in a year without one', () => {
    expect(ageOnDay('2000-02-29', '2001-03-01')).toEqual({ days: 0, years: 1 })
    expect(ageOnDay('2000-02-29', '2001-02-28')).toEqual({ days: 365, years: 0 })
  })

  it('has no age before the birth', () => {
    expect(ageOnDay('2000-03-04', '1999-01-01')).toBeUndefined()
  })
})

describe('playerRecordsOf', () => {
  const born = new Map([
    [1, '1990-06-01'],
    [2, '1980-01-01'],
  ])

  it('has nothing without goals', () => {
    expect(playerRecordsOf([], 'all', born)).toEqual({})
    expect(playerRecordsOf([inSeason('2001/02', [], { goalsFor: 2 })], 'all', born)).toEqual({})
  })

  it('has no most goals in a season for the matches of one season, and keeps the other records', () => {
    const matches = [inSeason('2001/02', [person(1, 'Aap', { minute: 4 }), person(1, 'Aap')])]

    expect(playerRecordsOf(matches, 'all', born).mostInSeason?.value).toBe(2)

    const records = playerRecordsOf(matches, 'all', born, 'season')

    expect(records.mostInSeason).toBeUndefined()
    expect(records.fastest?.value).toBe(4)
  })

  it('takes the most in a season from the same count as Clubtopscorer per seizoen, and shares it', () => {
    const records = playerRecordsOf(
      [
        inSeason('2001/02', [person(1, 'Aap'), person(1, 'Aap'), person(2, 'Beer')]),
        inSeason('2002/03', [person(2, 'Beer', { minute: 5 }), person(2, 'Beer', { minute: 6 })], {
          matchDate: '2002-09-12',
        }),
        inSeason('2003/04', [person(3, 'Kat', { ours: true, ownGoal: true }), goal('Hond', { ours: false })]),
      ],
      'all',
      born,
    )

    expect(records.mostInSeason?.value).toBe(2)
    expect(records.mostInSeason?.entries.map(({ id, season }) => [id, season])).toEqual([
      ['person:1', '2001/02'],
      ['person:2', '2002/03'],
    ])
  })

  it('finds the youngest and the oldest scorer by the day of the match, and leaves out players without a full birth date', () => {
    const records = playerRecordsOf(
      [
        inSeason('2008/09', [person(1, 'Aap'), person(3, 'Kat')], { matchDate: '2008-09-12' }),
        inSeason('2010/11', [person(2, 'Beer')], { matchDate: '2010-09-12' }),
        inSeason('2012/13', [person(1, 'Aap')], { matchDate: '2012-09-12' }),
      ],
      'all',
      born,
    )

    expect(records.youngest?.entries.map(({ id }) => id)).toEqual(['person:1'])
    expect(records.youngest?.entries[0]?.age).toEqual({ days: 103, years: 18 })
    expect(records.oldest?.entries.map(({ id }) => id)).toEqual(['person:2'])
    expect(records.oldest?.entries[0]?.age).toEqual({ days: 254, years: 30 })
  })

  it('finds the fastest goal from the goals that have a minute, and shares it', () => {
    const records = playerRecordsOf(
      [
        inSeason('2001/02', [
          person(1, 'Aap', { minute: 3 }),
          person(2, 'Beer', { minute: 0 }),
          person(2, 'Beer', { minute: null }),
        ]),
        inSeason('2002/03', [person(2, 'Beer', { minute: 3 }), person(3, 'Kat', { minute: 95 })]),
      ],
      'all',
      born,
    )

    expect(records.fastest?.value).toBe(3)
    expect(records.fastest?.entries.map(({ id }) => id)).toEqual(['person:1', 'person:2'])
  })

  it('follows the choice of competition', () => {
    const records = playerRecordsOf(
      [
        inSeason('2001/02', [person(1, 'Aap'), person(1, 'Aap')], { competition: 'KNVB Beker' }),
        inSeason('2002/03', [person(2, 'Beer')]),
      ],
      'league',
      born,
    )

    expect(records.mostInSeason?.entries.map(({ id }) => id)).toEqual(['person:2'])
  })
})

describe('squadSeasonsOf', () => {
  const person = (givenName: string, familyName: string, slug: null | string = null) => ({
    familyName,
    familyNamePrefix: null,
    givenName,
    slug,
  })
  const people = new Map([
    [1, person('Johan', 'Hansma', 'johan-hansma')],
    [2, person('Hans', 'Vonk')],
    [3, person('Jan', 'Bekkema')],
    [4, person('Jeffrey', 'Talan')],
  ])

  it('counts the seasons of a person once, also for a person who left and came back', () => {
    const { rows } = squadSeasonsOf(
      new Map([
        [1, ['1993/94', '1994/95', '1994/95', '2003/04']],
        [2, ['2000/01']],
      ]),
      people,
    )

    expect(rows.map(({ goals, players, position }) => [position, goals, players[0].id, players[0].years])).toEqual([
      [1, 3, 'person:1', '1993–2004'],
      [2, 1, 'person:2', '2000–2001'],
    ])
    expect(rows[0]?.players[0]).toMatchObject({ givenName: 'Johan', href: '/spelers/johan-hansma', surname: 'Hansma' })
  })

  it('puts players with the same number of seasons in one place, by name, and keeps the first five places', () => {
    const { rows } = squadSeasonsOf(
      new Map([
        [1, ['2000/01']],
        [2, ['2000/01']],
        [3, ['2000/01', '2001/02']],
        [4, ['2000/01', '2001/02']],
      ]),
      people,
    )

    expect(rows.map(({ players, position }) => [position, players.map((player) => player.surname)])).toEqual([
      [1, ['Bekkema', 'Talan']],
      [3, ['Hansma', 'Vonk']],
    ])
  })

  it('leaves a group of four on the edge out, with the seasons each of them has', () => {
    const many = new Map([1, 2, 3, 4, 5, 6].map((id) => [id, person('Speler', `Nummer${id}`)]))
    const found = squadSeasonsOf(
      new Map([1, 2, 3, 4, 5, 6].map((id) => [id, id <= 2 ? ['2000/01', '2001/02'] : ['2000/01']])),
      many,
    )

    expect(found.rows.map(({ position }) => position)).toEqual([1])
    expect(found.left).toEqual({ count: 4, seasons: 1 })
  })

  it('leaves out a person without a name, and gives nothing when nobody was in a squad', () => {
    expect(squadSeasonsOf(new Map([[9, ['2000/01']]]), people).rows).toEqual([])
    expect(squadSeasonsOf(new Map(), people).rows).toEqual([])
  })
})

describe('playerSquadsOf', () => {
  it('counts the people with a row in a squad, the seasons with a squad and the countries they come from', () => {
    const history = playerSquadsOf(
      new Map([
        [1, ['1990/91', '1991/92']],
        [2, ['1991/92']],
        [3, ['2000/01']],
      ]),
      new Map([
        [1, { country: 'NL' }],
        [2, { country: 'NL' }],
        [3, { country: 'DK' }],
        // Somebody with a country who was never in a squad is not counted.
        [9, { country: 'BR' }],
      ]),
    )

    expect(history).toEqual({ countries: 2, longest: 2, players: 3, seasons: 3, since: '1990/91' })
  })

  it('counts the seasons of the longest stay, not a stretch, and a season once', () => {
    expect(
      playerSquadsOf(
        new Map([
          [1, ['1993/94', '1994/95', '1994/95', '2003/04', '2004/05']],
          [2, ['2000/01', '2001/02']],
        ]),
        new Map(),
      ).longest,
    ).toBe(4)
  })

  it('leaves out an unknown country, and has nothing to count without a squad', () => {
    expect(playerSquadsOf(new Map([[1, ['2000/01']]]), new Map([[1, { country: null }]])).countries).toBe(0)
    expect(playerSquadsOf(new Map([[1, ['2000/01']]]), new Map([[1, { country: '' }]])).countries).toBe(0)
    expect(playerSquadsOf(new Map(), new Map())).toEqual({
      countries: 0,
      longest: 0,
      players: 0,
      seasons: 0,
      since: undefined,
    })
  })
})

describe('clubTopScorersOf of a season with few known scorers (#2610)', () => {
  const season = (known: number, total: number) => [
    inSeason(
      '2007/08',
      Array.from({ length: known }, () => person(1, 'Een')),
    ),
    inSeason('2007/08', [], { goalsFor: total - known }),
  ]

  it('names a top scorer at exactly 70% of the goals', () => {
    expect(clubTopScorersOf(season(7, 10), 'all')[0]).not.toHaveProperty('unknown')
  })

  it('says of how many goals we know the maker, just under 70%, and keeps what it counts', () => {
    expect(clubTopScorersOf(season(69, 100), 'all')[0]).toMatchObject({
      goals: 69,
      unknown: 'We kennen de maker van 69 van de 100 doelpunten.',
    })
    expect(playerRecordsOf(season(6, 10), 'all', new Map()).mostInSeason?.value).toBe(6)
  })

  it('leaves the own goals of the opponent out of both numbers', () => {
    const matches = [inSeason('2007/08', [person(1, 'Een'), goal('Tegen', { ownGoal: true })], { goalsFor: 3 })]

    expect(clubTopScorersOf(matches, 'all')[0]!.unknown).toBe('We kennen de maker van 1 van de 2 doelpunten.')
  })

  it('judges the whole season, and says so when the choice has every scorer', () => {
    const matches = [
      inSeason('2007/08', [person(1, 'Een')], { competition: 'KNVB Beker' }),
      inSeason('2007/08', [], { goalsFor: 9 }),
    ]

    expect(clubTopScorersOf(matches, 'cup')[0]!.unknown).toBe(
      'We kennen de maker van 1 van de 10 doelpunten, alle competities samen.',
    )
  })
})

describe('playerFeatsOf', () => {
  const at = (player: string, minute: null | number, stoppageMinutes: null | number = null) =>
    goal(player, { minute, stoppageMinutes })

  it('counts the most goals in a match and in a calendar year, over two seasons, without own goals', () => {
    const feats = playerFeatsOf(
      [
        inSeason('2010/11', [at('Alfa', 1), at('Alfa', 2), goal('Alfa', { ownGoal: true })], {
          matchDate: '2011-03-01',
        }),
        inSeason('2011/12', [at('Alfa', 3)], { matchDate: '2011-09-01' }),
        inSeason('2011/12', [at('Beta', 4), at('Beta', 5)], { matchDate: '2012-01-01' }),
      ],
      'all',
    )

    expect(feats.mostInYear).toMatchObject({ entries: [{ year: '2011' }], value: 3 })
    expect(feats.mostInMatch?.value).toBe(2)
    expect(feats.mostInMatch?.entries.map(({ match }) => match?.date)).toEqual(['2011-03-01', '2012-01-01'])
  })

  it('takes the minutes from the first to the third goal, with stoppage time added', () => {
    const feats = playerFeatsOf([inSeason('2010/11', [at('Alfa', 90, 4), at('Alfa', 80), at('Alfa', 85)])], 'all')

    expect(feats.hattrick?.value).toBe(14)
  })

  it('does not add the stoppage time of an earlier half to the start of a hat-trick', () => {
    const feats = playerFeatsOf([inSeason('2010/11', [at('Alfa', 45, 3), at('Alfa', 46), at('Alfa', 50)])], 'all')

    expect(feats.hattrick?.value).toBe(5)
  })

  it('names no hat-trick when a minute of the player in the match is unknown', () => {
    const feats = playerFeatsOf(
      [inSeason('2010/11', [at('Alfa', 1), at('Alfa', 2), at('Alfa', 3), at('Alfa', null)])],
      'all',
    )

    expect(feats.hattrick).toBeUndefined()
    expect(feats).toMatchObject({ goals: 4, timed: 3 })
  })

  it('takes the latest goal by minute and then stoppage time, in extra time too', () => {
    const feats = playerFeatsOf(
      [inSeason('2010/11', [at('Alfa', 90, 7), at('Beta', 91), at('Gamma', 120), at('Delta', 120, 1)])],
      'all',
    )

    expect(feats.latest).toMatchObject({ entries: [{ stoppage: 1 }], value: 120 })
    expect(feats.latest?.entries).toHaveLength(1)
  })

  it('has every player who shares a record, and nothing without a goal of ours', () => {
    const names = ['Alfa', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta']
    const shared = playerFeatsOf(
      [
        inSeason(
          '2010/11',
          names.map((name) => at(name, 8)),
        ),
      ],
      'all',
    )

    expect(shared.latest?.entries).toHaveLength(7)
    expect(playerFeatsOf([inSeason('2010/11', [goal('Zij', { ours: false })])], 'all')).toEqual({ goals: 0, timed: 0 })
  })
})
