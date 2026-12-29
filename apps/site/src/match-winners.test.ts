import { describe, expect, it } from 'vitest'

import type { AllTimeMatch } from './all-time-players'
import type { CompetitionChoice } from './competition'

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
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: '2025-09-12',
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season: '2025/26',
  stadium: null,
  status: 'played',
  ...options,
})

/** The wins of every player, the newest first. */
const winsIn = (matches: AllTimeMatch[], choice: CompetitionChoice = 'all') =>
  [...matchWinnersOf(matches, choice).winsOf.values()]
    .flat()
    .toSorted((a, b) => b.match.date.localeCompare(a.match.date))

const deciders = (matches: AllTimeMatch[]) => winsIn(matches).map((win) => win.scorer.surname)

describe('matchWinnersOf', () => {
  /** The goals in the order of the record, one minute apart: true is ours, false theirs. */
  const inTurn = (...ours: boolean[]) =>
    ours.map((mine, index) => (mine ? goal(`Onze${index + 1}`, (index + 1) * 10) : theirs((index + 1) * 10)))

  // The rows of the table of the rule (issue 2096).
  it('gives a win of 1–0 to the one who scored', () => {
    expect(deciders([played(inTurn(true))])).toEqual(['Onze1'])
  })

  it('gives a 2–1 after 0–1 and 1–1 to the maker of the 2–1', () => {
    expect(deciders([played(inTurn(false, true, true))])).toEqual(['Onze3'])
  })

  it('gives a 2–1 after 1–0 and 2–0 to nobody: the 2–0 fell when we led', () => {
    const result = matchWinnersOf([played(inTurn(true, true, false))], 'all')

    expect(result).toMatchObject({ close: 1, followed: 1, ownGoals: 0, wins: 1 })
  })

  it('gives a 3–2 to nobody when the opponent scored after our last goal', () => {
    const result = matchWinnersOf([played(inTurn(true, true, false, true, false))], 'all')

    expect(result).toMatchObject({ close: 1, followed: 1, wins: 1 })
  })

  it('gives a win by two goals or more to nobody, and leaves it out of the wins by one goal', () => {
    const three = played(inTurn(true, true, true))
    const two = played(inTurn(false, true, true, true))

    expect(matchWinnersOf([three, two], 'all')).toMatchObject({ close: 0, followed: 0, wins: 2 })
  })

  it('gives our last goal of a 3–2 that fell at a level score to its maker', () => {
    expect(deciders([played(inTurn(false, false, true, true, true))])).toEqual(['Onze5'])
  })

  it('puts the goals in the order of the minute, not of the record', () => {
    const goals = [goal('Winnend', 80), goal('Gelijk', 55), theirs(30)]

    expect(deciders([played(goals)])).toEqual(['Winnend'])
  })

  // The edges.
  it('counts a goal in extra time, and puts added time after the minute it is added to', () => {
    const extraTime = played([goal('Eerder', 20), theirs(60), goal('Later', 105)])
    const added = played([goal('Na', 90, { stoppageMinutes: 3 }), goal('Voor', 90, { stoppageMinutes: 1 }), theirs(20)])

    expect(deciders([extraTime])).toEqual(['Later'])
    expect(deciders([added])).toEqual(['Na'])
  })

  it('keeps the order of the record for goals in the same minute', () => {
    const ours = [goal('Eerder', 20), theirs(70), goal('Winnend', 70)]
    const opponent = [goal('Eerder', 20), goal('Later', 70), theirs(70)]

    expect(deciders([played(ours)])).toEqual(['Winnend'])
    expect(matchWinnersOf([played(opponent)], 'all')).toMatchObject({ followed: 1 })
  })

  it('does not count a draw that a shoot-out decided, nor a draw or a loss', () => {
    const shootOut = played([goal('Eerste', 20), theirs(60)], { goalsAgainst: 1, goalsFor: 1 })
    const loss = played([theirs(10)])
    const goalless = played([], { goalsAgainst: 0, goalsFor: 0 })

    expect(matchWinnersOf([shootOut, loss, goalless], 'all')).toMatchObject({ close: 0, followed: 0, wins: 0 })
  })

  it('counts a win that an own goal of the opponent decided with nobody', () => {
    const own = played([theirs(10), goal('Eerste', 20), goal('Hij', 80, { ownGoal: true, personId: null })])
    const result = matchWinnersOf([own], 'all')

    expect(result).toMatchObject({ close: 1, followed: 1, ownGoals: 1, top: { left: [], shown: [] }, wins: 1 })
  })

  it('does not count an own goal of the opponent that did not decide', () => {
    const own = played([goal('Hij', 10, { ownGoal: true, personId: null }), theirs(20), goal('Winnend', 30)])
    const result = matchWinnersOf([own], 'all')

    expect(result.ownGoals).toBe(0)
    expect(deciders([own])).toEqual(['Winnend'])
  })

  it('follows a 1–0 without a minute', () => {
    const result = matchWinnersOf([played([goal('Zonder', null)])], 'all')

    expect(result).toMatchObject({ close: 1, followed: 1 })
    expect(winsIn([played([goal('Zonder', null)])])).toMatchObject([{ minute: null, scorer: { surname: 'Zonder' } }])
  })

  it.each([
    ['a goal of ours', [goal('Een', null), theirs(30), goal('Twee', 60)]],
    ['a goal of the opponent', [goal('Een', 10), theirs(null), goal('Twee', 60)]],
  ])('cannot follow a 2–1 in which %s has no minute', (_, goals) => {
    expect(matchWinnersOf([played(goals)], 'all')).toMatchObject({ close: 1, followed: 0, wins: 1 })
  })

  it.each([
    ['has a goal of ours too few', [theirs(10), goal('Een', 20)], { goalsFor: 2 }],
    ['has a goal of the opponent too few', [goal('Een', 20), goal('Twee', 30)], { goalsAgainst: 1 }],
    ['has no goals', [], { goalsFor: 1 }],
    ['has a goal of the opponent in a 1–0', [goal('Een', 20), theirs(30)], { goalsAgainst: 0 }],
  ])('cannot follow a win whose record %s', (_, goals, options) => {
    expect(matchWinnersOf([played(goals, options)], 'all')).toMatchObject({ close: 1, followed: 0 })
  })

  it('leaves out a match that is not played yet', () => {
    expect(matchWinnersOf([played([goal('Eerste', 20)], { status: 'scheduled' })], 'all').wins).toBe(0)
  })

  it('counts the matches of the choice only, the wins by one goal too', () => {
    const cup = played([goal('Beker', 20)], { competition: 'KNVB Beker' })
    const league = played([goal('Competitie', 20)])
    const unknown = played([], { competition: 'KNVB Beker', goalsFor: 1 })

    expect(matchWinnersOf([cup, league, unknown], 'league')).toMatchObject({ close: 1, followed: 1, wins: 1 })
    expect(matchWinnersOf([cup, league, unknown], 'cup')).toMatchObject({ close: 2, followed: 1, wins: 2 })
    expect(matchWinnersOf([cup, league, unknown], 'all')).toMatchObject({ close: 3, followed: 2, wins: 3 })
    expect(winsIn([cup, league], 'league').map((win) => win.scorer.surname)).toEqual(['Competitie'])
    expect(winsIn([cup, league], 'cup').map((win) => win.scorer.surname)).toEqual(['Beker'])
  })

  it('ranks the players, shares a place on the surname, and keeps the wins of each player newest first', () => {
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

    expect(result.top.shown.map((place) => [place.scorer.surname, place.position, place.times])).toEqual([
      ['Meest', 1, 3],
      ['Bakker', 2, 1],
      ['Zwart', 2, 1],
    ])
    expect(result.winsOf.get(result.top.shown[0]!.id)?.map((item) => item.match.date)).toEqual([
      '2025-04-01',
      '2024-03-01',
      '2023-05-01',
    ])
  })

  it('leaves five players who share a place to a sentence, too many to name', () => {
    const wins = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff'].map((player) => played([goal(player, 30)]))
    const result = matchWinnersOf([...wins, played([goal('Aa', 30)])], 'all')

    // Aa has two; the other five share the second place.
    expect(result.top.shown.map((place) => place.position)).toEqual([1])
    expect(result.top.left.map((place) => place.position)).toEqual([2, 2, 2, 2, 2])
    expect([...result.winsOf.values()].flat()).toHaveLength(7)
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
    expect(result.top.shown).toHaveLength(5)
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

  it('keeps whether a win came after extra time (#2644)', () => {
    const [row] = rowsOf([played([goal('Dader', 105)], { competition: 'KNVB Beker', extraTime: true })])

    expect(row?.players[0].matches?.[0]?.extraTime).toBe(true)
  })

  it('has a row for every player, with the years, the caption and the wins with their competition', () => {
    const winner = goal('Dader', 88)
    const rows = rowsOf(
      [
        played([winner], { matchDate: '2012-04-07', round: 'Speelronde 30', season: '2011/12' }),
        played([theirs(10), goal('Dader', 90, { penalty: true, stoppageMinutes: 2 }), goal('Na', 20)], {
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
        goals: [{ minute: 88, penalty: false }],
        href: '/wedstrijden/2011-12/proef',
      }),
      // The penalty that decided the cup match, and a match without a page of its own.
      expect.objectContaining({
        competition: 'KNVB Beker',
        dateText: '14 mrt 2009',
        // No score after the minute: it would only repeat the result.
        goals: [{ minute: 90, penalty: true, stoppageMinutes: 2 }],
        goalsAgainst: 1,
        goalsFor: 2,
        home: false,
        href: undefined,
      }),
    ])
  })

  it('leaves the minute out of a 1–0 that we have none of, and keeps "str." of a penalty', () => {
    const [row] = rowsOf([played([goal('Dader', null, { penalty: true })])])

    expect(row!.players[0].matches?.[0]?.goals).toEqual([{ penalty: true }])
  })

  it('says when a winner came on, and nothing for a starter (#2801)', () => {
    const sub = goal('Invaller', 82, { cameOn: { minute: 58, stoppageMinutes: null } })
    const late = goal('Toegift', 90, { cameOn: { minute: 90, stoppageMinutes: 2 } })
    const [first, second] = rowsOf([played([sub]), played([late]), played([goal('Basis', 1)])])
      .flatMap((row) => row.players)
      .filter((player) => player.surname !== 'Basis')
    const starter = rowsOf([played([goal('Basis', 1)])])[0]!.players[0]

    expect(first!.matches?.[0]?.cameOn).toEqual({ minute: 58 })
    expect(second!.matches?.[0]?.cameOn).toEqual({ minute: 90, stoppageMinutes: 2 })
    expect(starter.matches?.[0]).not.toHaveProperty('cameOn')
  })

  it('keeps players who share a place in one row, which the table then splits', () => {
    const rows = rowsOf([played([goal('Bakker', 1)]), played([goal('Zwart', 1)])])

    expect(rows.map((row) => [row.position, row.players.map((player) => player.surname)])).toEqual([
      [1, ['Bakker', 'Zwart']],
    ])
  })
})
