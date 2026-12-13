import { describe, expect, it } from 'vitest'

import type { AllTimeMatch } from './all-time-players'

import { matchWinnerRowsOf, matchWinnersOf } from './match-winners'

type Goal = AllTimeMatch['goals'][number]

const goal = (player: string, minute: null | number, options: Partial<Goal> = {}): Goal => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: player.length * 100 + player.charCodeAt(0),
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const theirs = (minute: null | number): Goal => goal('Tegen', minute, { ours: false, personId: null })

/** A played match with these goals and the score they add up to, unless the options differ. */
const played = (goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: '2025-09-12',
  opponent: 'FC Proef',
  round: 'Speelronde 1',
  season: '2025/26',
  status: 'played',
  ...options,
})

const deciders = (matches: AllTimeMatch[]) => matchWinnersOf(matches, 'all').list.map((win) => win.scorer.surname)

describe('matchWinnersOf', () => {
  it('gives a win of 1–0 to the one who scored', () => {
    expect(deciders([played([goal('Eerste', 50)])])).toEqual(['Eerste'])
  })

  it('gives a win of 3–1 to the second goal of ours, in the order of the minutes', () => {
    // Our goals are listed out of order on purpose: the minute decides, not the report.
    const goals = [goal('Derde', 80), goal('Eerste', 10), theirs(30), goal('Tweede', 55)]

    expect(deciders([played(goals)])).toEqual(['Tweede'])
  })

  it('gives a win of 4–0 to the first goal, and not to the last', () => {
    expect(deciders([played([goal('Eerste', 5), goal('Tweede', 40), goal('Derde', 60), goal('Vierde', 88)])])).toEqual([
      'Eerste',
    ])
  })

  it('counts a goal in extra time, and puts added time after the minute it is added to', () => {
    // 1–1 after ninety minutes, 2–1 in extra time: our second goal decides.
    const extraTime = played([goal('Eerder', 20), theirs(60), goal('Later', 105)])
    const added = played([goal('Na', 90, { stoppageMinutes: 3 }), goal('Voor', 90, { stoppageMinutes: 1 }), theirs(20)])

    expect(deciders([extraTime])).toEqual(['Later'])
    expect(deciders([added])).toEqual(['Na'])
  })

  it('leaves out a win in which a goal of ours has no minute, and says so in the count', () => {
    const result = matchWinnersOf([played([goal('Zonder', null), goal('Met', 20)]), played([goal('Dader', 33)])], 'all')

    expect(result.wins).toBe(2)
    expect(result.followed).toBe(1)
    expect(result.players).toBe(1)
    expect(result.list.map((win) => win.scorer.surname)).toEqual(['Dader'])
  })

  it('leaves out a win whose goals are not as many as the score says', () => {
    const missing = played([goal('Een', 20)], { goalsFor: 2 })
    const without = played([], { goalsAgainst: 0, goalsFor: 1 })
    const result = matchWinnersOf([missing, without], 'all')

    expect(result).toMatchObject({ followed: 0, players: 0, wins: 2 })
    expect(result.top).toEqual([])
  })

  it('counts a win that an own goal of the opponent decided in the total, with nobody', () => {
    const own = played([goal('Hij', 12, { ours: true, ownGoal: true, personId: null }), goal('Later', 70)])
    const result = matchWinnersOf([own], 'all')

    // 2–0: the first goal of ours decides, and it is an own goal of the opponent.
    expect(result).toMatchObject({ followed: 1, ownGoals: 1, players: 0, wins: 1 })
    expect(result.top).toEqual([])
    expect(result.list).toEqual([])
  })

  it('does not count a draw that a shoot-out decided, nor a draw or a loss', () => {
    const shootOut = played([goal('Eerste', 20), theirs(60)], { goalsAgainst: 1, goalsFor: 1 })
    const loss = played([theirs(10)])
    const goalless = played([], { goalsAgainst: 0, goalsFor: 0 })

    expect(matchWinnersOf([shootOut, loss, goalless], 'all')).toMatchObject({ followed: 0, wins: 0 })
  })

  it('leaves out a match that is not played yet', () => {
    expect(matchWinnersOf([played([goal('Eerste', 20)], { status: 'scheduled' })], 'all').wins).toBe(0)
  })

  it('counts the matches of the choice only', () => {
    const cup = played([goal('Beker', 20)], { competition: 'KNVB Beker' })
    const league = played([goal('Competitie', 20)])

    expect(matchWinnersOf([cup, league], 'league').list.map((win) => win.scorer.surname)).toEqual(['Competitie'])
    expect(matchWinnersOf([cup, league], 'cup').list.map((win) => win.scorer.surname)).toEqual(['Beker'])
    expect(matchWinnersOf([cup, league], 'all').wins).toBe(2)
  })

  it('ranks the players, shares a place for equal numbers on the surname, and lists their wins newest first', () => {
    const win = (player: string, matchDate: string) => played([goal(player, 30)], { matchDate })
    const result = matchWinnersOf(
      [
        win('Zwart', '2025-01-01'),
        win('Bakker', '2025-02-01'),
        win('Meest', '2024-03-01'),
        win('Meest', '2025-04-01'),
        win('Meest', '2023-05-01'),
      ],
      'all',
    )

    expect(result.top.map((place) => [place.scorer.surname, place.position, place.times])).toEqual([
      ['Meest', 1, 3],
      ['Bakker', 2, 1],
      ['Zwart', 2, 1],
    ])
    expect(result.list.map((item) => [item.scorer.surname, item.match.date])).toEqual([
      ['Meest', '2025-04-01'],
      ['Meest', '2024-03-01'],
      ['Meest', '2023-05-01'],
      ['Bakker', '2025-02-01'],
      ['Zwart', '2025-01-01'],
    ])
  })

  it('shows five places, and keeps everybody who shares the last of them', () => {
    const wins = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff'].map((player) => played([goal(player, 30)]))
    const result = matchWinnersOf([...wins, played([goal('Aa', 30)])], 'all')

    // Aa has two; the other five share the second place, so none is cut.
    expect(result.top.map((place) => place.position)).toEqual([1, 2, 2, 2, 2, 2])
    expect(result.list).toHaveLength(7)
  })

  it('gives every place, past the fifth too, with each player’s wins, newest first', () => {
    const names = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg']
    const matches = names.flatMap((name, index) =>
      Array.from({ length: names.length - index }, (_, win) =>
        played([goal(name, 30)], { matchDate: `20${10 + win}-01-0${index + 1}` }),
      ),
    )
    const result = matchWinnersOf(matches, 'all')

    expect(result.all.map((place) => [place.scorer.surname, place.position, place.times])).toEqual(
      names.map((name, index) => [name, index + 1, names.length - index]),
    )
    expect(result.top).toHaveLength(5)
    expect(result.list).toHaveLength(7 + 6 + 5 + 4 + 3)
    expect(result.winsOf.get(result.all.at(-1)!.id)?.map((win) => win.match.date)).toEqual(['2010-01-07'])
    expect(result.winsOf.get(result.all[5]!.id)?.map((win) => win.match.date)).toEqual(['2011-01-06', '2010-01-06'])
  })
})

describe('matchWinnerRowsOf', () => {
  const rowsOf = (matches: AllTimeMatch[], seasons = new Map<number, string[]>()) =>
    matchWinnerRowsOf(
      matchWinnersOf(matches, 'all'),
      seasons,
      new Map([['2011/12|Eredivisie|Speelronde 30', '/wedstrijden/2011-12/proef']]),
    )

  it('has a row for every player, with the years, the caption and the wins with their competition', () => {
    const winner = goal('Dader', 88)
    const rows = rowsOf(
      [
        played([winner], { matchDate: '2012-04-07', round: 'Speelronde 30', season: '2011/12' }),
        played([theirs(10), goal('Dader', 20), goal('Dader', 90, { penalty: true, stoppageMinutes: 2 })], {
          competition: 'KNVB Beker',
          home: false,
          matchDate: '2009-03-14',
          round: 'Kwartfinale',
          season: '2008/09',
        }),
      ],
      new Map([[winner.personId!, ['2008/09', '2011/12']]]),
    )

    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ goals: 2, position: 1 })
    expect(rows[0]!.players[0]).toMatchObject({
      matchesCaption: 'De zeges die Pier Dader besliste',
      surname: 'Dader',
      years: '2008–2012',
    })
    expect(rows[0]!.players[0].matches).toEqual([
      expect.objectContaining({
        competition: 'Eredivisie',
        date: '2012-04-07',
        dateText: '7 apr 2012',
        goals: [{ minute: 88, penalty: false, score: { away: 0, home: 1 } }],
        href: '/wedstrijden/2011-12/proef',
      }),
      // The penalty that decided the cup match, and a match without a page of its own.
      expect.objectContaining({
        competition: 'KNVB Beker',
        dateText: '14 mrt 2009',
        // Away: the home club, the opponent, comes first in the score.
        goals: [{ minute: 90, penalty: true, score: { away: 2, home: 1 }, stoppageMinutes: 2 }],
        goalsAgainst: 1,
        goalsFor: 2,
        home: false,
        href: undefined,
      }),
    ])
  })

  it.each([
    ['a goal of the opponent has no minute', [goal('Dader', 20), goal('Na', 80), theirs(null)], {}],
    ['the goals of the opponent do not add up', [goal('Dader', 20), goal('Na', 80)], { goalsAgainst: 1 }],
  ])('gives the deciding goal no score when %s', (_, goals, options) => {
    // With a goal against, our second goal decides; without one, our first.
    const [row] = rowsOf([played(goals, options)])

    expect(row!.players[0].matches?.[0]?.goals).toEqual([{ minute: expect.any(Number), penalty: false }])
  })

  it('keeps players who share a place in one row, which the table then splits', () => {
    const rows = rowsOf([played([goal('Bakker', 1)]), played([goal('Zwart', 1)])])

    expect(rows.map((row) => [row.position, row.players.map((player) => player.surname)])).toEqual([
      [1, ['Bakker', 'Zwart']],
    ])
  })
})
