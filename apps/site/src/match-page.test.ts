import type { RecordGoal } from '@fansite/db/match-records'

import { describe, expect, it } from 'vitest'

import { buildMatchPage, type MatchPageData, type MatchPagePlayer, ourClub } from './match-page'
import { matchPageDataOf } from './record-view'
import { recordedMatch } from './test-records'

// The made-up match of test-records.ts: a home win of 2–1 over Testdorp FC with a goal, an own
// goal and a penalty, a missed penalty, a yellow and a red card and a substitution of both
// teams.
const data = () => matchPageDataOf(recordedMatch(), [], true)
const built = () => buildMatchPage(data())

const player = (id: number, ours: boolean, shirtNumber: null | number, starter = true): MatchPagePlayer => ({
  captain: false,
  id,
  name: { givenName: `Speler ${id}`, surname: '' },
  ours,
  shirtNumber,
  starter,
})

/** A match of extra time with a shoot-out, with two players for each team. */
const cup = (): MatchPageData => ({
  afterNinety: { against: 1, for: 1 },
  cards: [],
  complete: true,
  extraTime: true,
  facts: [],
  formationOursDerived: false,
  formations: { opponent: '4-4-2', ours: '4-3-3' },
  goals: [],
  goalsAgainst: 1,
  goalsFor: 1,
  home: false,
  incidents: [],
  kicks: [
    { ours: false, playerId: 12, result: 'gestopt', round: 1 },
    { ours: true, playerId: 1, result: 'raak', round: 1 },
    { ours: true, playerId: null, result: 'naast', round: 2 },
  ],
  opponent: 'Cupdorp',
  opponentComplete: true,
  penalties: { against: 3, for: 4 },
  placesUnknown: false,
  players: [player(1, true, 1), player(2, true, 2), player(3, true, 12, false), player(12, false, 1)],
  substitutions: [{ inId: 3, minute: 100, outId: 2, stoppageMinutes: null }],
})

describe('the events', () => {
  const { events } = built()

  it('puts the goals, the substitutions, the cards and the missed penalties in the order of the clock', () => {
    expect(events.map((event) => [event.minute, event.stoppageMinutes ?? null, event.kind])).toEqual([
      [12, null, 'goal'],
      [30, null, 'yellow-card'],
      [40, null, 'goal'],
      [45, 2, 'substitution'],
      [55, null, 'penalty-missed'],
      [60, null, 'substitution'],
      [78, null, 'goal'],
      [90, 3, 'red-card'],
    ])
  })

  it('gives the assist with a goal, and the penalty', () => {
    expect(events[0]).toMatchObject({ assist: { givenName: 'Thijs', surname: 'Idzenga' }, kind: 'goal', ours: true })
    expect(events[2]).toMatchObject({ kind: 'goal', ours: false, penalty: true, team: 'Testdorp FC' })
    expect(events[2]).not.toHaveProperty('assist')
  })

  it('gives an own goal the team of the player who scored it, and not the team that gets it', () => {
    expect(events[6]).toMatchObject({ kind: 'goal', ours: false, ownGoal: true, team: 'Testdorp FC' })
  })

  it('names the team of every event, with sc Heerenveen for ours', () => {
    expect(events[0]?.team).toBe(ourClub)
    expect(events[7]).toMatchObject({ ours: false, team: 'Testdorp FC' })
  })

  it('names who comes on and who goes off in a substitution', () => {
    expect(events[5]).toMatchObject({
      kind: 'substitution',
      playerIn: { givenName: 'Gerrit Nepper', surname: '' },
      playerOut: { givenName: 'Thijs', surname: 'Idzenga' },
    })
  })

  it('puts the added time of the first half before the next minute', () => {
    const changed = data()

    changed.cards = [{ ...changed.cards[0]!, minute: 46 }]

    const order = buildMatchPage(changed).events.map(
      (event) =>
        `${event.minute}${event.stoppageMinutes === undefined || event.stoppageMinutes === null ? '' : `+${event.stoppageMinutes}`}`,
    )

    expect(order.indexOf('45+2')).toBeLessThan(order.indexOf('46'))
  })
})

/** A goal for the page, with the player's id; `ours` is who gains from it. */
const goal = (
  minute: null | number,
  playerId: number,
  ours: boolean,
  extra: { ownGoal?: boolean; penalty?: boolean; stoppageMinutes?: number } = {},
) => ({
  assistId: null,
  minute,
  ours,
  ownGoal: extra.ownGoal ?? false,
  penalty: extra.penalty ?? false,
  playerId,
  stoppageMinutes: extra.stoppageMinutes ?? null,
})

/** The score of each goal in the timeline of a page, home club first. */
const scoresOfPage = (page: ReturnType<typeof buildMatchPage>) =>
  page.events.flatMap((event) =>
    event.kind === 'goal' ? [event.score === undefined ? null : `${event.score.home}–${event.score.away}`] : [],
  )

/** The score of each goal in the timeline, as the line writes it with its tone. */
const scoresOf = (overrides: Partial<MatchPageData>) =>
  scoresOfPage(buildMatchPage({ ...cup(), penalties: null, ...overrides }))

describe('the score after a goal', () => {
  const players = [player(1, true, 1), player(12, false, 1)]
  const result = { afterNinety: null, extraTime: false, players }

  it('writes the home club first in a home match, and counts for us', () => {
    const goals = [goal(10, 12, false), goal(30, 1, true), goal(70, 1, true)]

    expect(scoresOf({ ...result, goals, goalsAgainst: 1, goalsFor: 2, home: true })).toEqual(['0–1', '1–1', '2–1'])
  })

  it('writes the opponent first in an away match, so the home club is always first', () => {
    const goals = [goal(10, 12, false), goal(30, 1, true), goal(70, 1, true)]
    const page = buildMatchPage({
      ...cup(),
      ...result,
      goals,
      goalsAgainst: 1,
      goalsFor: 2,
      home: false,
      penalties: null,
    })
    const [first, , last] = page.events.flatMap((event) => (event.kind === 'goal' ? [event.score] : []))

    expect(first).toMatchObject({ away: 0, awayName: ourClub, home: 1, homeName: 'Cupdorp', ourSide: 'away' })
    expect(last).toMatchObject({ away: 2, home: 1 })
  })

  it('counts an own goal for the other club, from either side', () => {
    const goals = [goal(20, 1, false, { ownGoal: true }), goal(50, 12, true, { ownGoal: true })]

    expect(scoresOf({ ...result, goals, goalsAgainst: 1, goalsFor: 1, home: true })).toEqual(['0–1', '1–1'])
  })

  it('counts a penalty in the match like any goal', () => {
    const goals = [goal(33, 1, true, { penalty: true })]

    expect(scoresOf({ ...result, goals, goalsAgainst: 0, goalsFor: 1, home: true })).toEqual(['1–0'])
  })

  it('goes on over the halves and the extra time, and leaves out the shoot-out', () => {
    const goals = [goal(44, 1, true), goal(46, 12, false), goal(105, 1, true)]

    expect(scoresOf({ ...result, extraTime: true, goals, goalsAgainst: 1, goalsFor: 2, home: true })).toEqual([
      '1–0',
      '1–1',
      '2–1',
    ])
  })

  it('counts the goals in the order of the clock and keeps the order of two goals in one minute', () => {
    const goals = [goal(70, 1, true), goal(10, 12, false), goal(70, 12, false)]

    expect(scoresOf({ ...result, goals, goalsAgainst: 2, goalsFor: 1, home: true })).toEqual(['0–1', '1–1', '1–2'])
  })

  it('shows no score at all when a goal has no minute', () => {
    const goals = [goal(10, 12, false), goal(null, 1, true)]

    expect(scoresOf({ ...result, goals, goalsAgainst: 1, goalsFor: 1, home: true })).toEqual([null, null])
  })

  it('shows no score at all when the goals do not add up to the result', () => {
    const goals = [goal(10, 12, false), goal(30, 1, true)]

    expect(scoresOf({ ...result, goals, goalsAgainst: 1, goalsFor: 2, home: true })).toEqual([null, null])
  })

  it('names the clubs and the side of sc Heerenveen, for the colour and the spoken text', () => {
    const goals = [goal(10, 12, false)]
    const [event] = buildMatchPage({ ...cup(), ...result, goals, goalsAgainst: 1, goalsFor: 0, home: true }).events

    expect(event).toMatchObject({ score: { awayName: 'Cupdorp', homeName: ourClub, ourSide: 'home' } })
  })
})

describe('the header', () => {
  it('lists the goals under the club that gets them, in the order of the clock, with an own goal under the other club', () => {
    const { scorersAgainst, scorersFor } = built()

    // The own goal of the opponent's player Dirk Proefland counts for us: it is under
    // sc Heerenveen.
    expect(scorersFor.map((scorer) => [scorer.player, scorer.minute, scorer.ownGoal, scorer.penalty])).toEqual([
      ['Rick Demo', 12, false, false],
      ['Dirk Proefland', 78, true, false],
    ])
    expect(scorersAgainst.map((scorer) => [scorer.player, scorer.minute, scorer.penalty])).toEqual([
      ['Frank Dummydijk', 40, true],
    ])
  })

  it('gives the score bar the goals with the team that gets them', () => {
    expect(built().scoreBar).toEqual([
      { minute: 12, ours: true, stoppageMinutes: null },
      { minute: 40, ours: false, stoppageMinutes: null },
      { minute: 78, ours: true, stoppageMinutes: null },
    ])
  })
})

describe('the pitch', () => {
  const { pitch } = built()

  it('has the eleven starters of each team in the order of the record, and not the bench', () => {
    expect(pitch.ours.players.map((one) => one.shirtNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(pitch.opponent?.players.map((one) => one.shirtNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(pitch.ours).toMatchObject({ formation: '4-3-3', name: ourClub })
    expect(pitch.opponent).toMatchObject({ formation: '4-4-2', name: 'Testdorp FC' })
  })

  it('gives the opponent the colour of his club, and none without one', () => {
    expect(buildMatchPage({ ...data(), opponentColour: '#e30613' }).pitch.opponent?.colour).toBe('#e30613')
    expect(buildMatchPage({ ...data(), opponentColour: null }).pitch.opponent?.colour).toBeUndefined()
  })

  it('keeps the order of the players it was given, also when it is not the order of the shirt numbers', () => {
    const reversed = data()

    reversed.players = [...reversed.players].toReversed()

    expect(buildMatchPage(reversed).pitch.ours.players.map((one) => one.shirtNumber)).toEqual([
      11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ])
  })

  it('puts every player without a shirt number on the pitch, and a number twice only once', () => {
    const changed = data()

    changed.players = changed.players.map((one, index) =>
      one.ours && index < 3
        ? { ...one, shirtNumber: null }
        : one.ours && index === 3
          ? { ...one, shirtNumber: 11 }
          : one,
    )

    const { pitch: other } = buildMatchPage(changed)

    expect(other.ours.players.map((one) => one.shirtNumber)).toEqual([null, null, null, 11, 5, 6, 7, 8, 9, 10])
  })

  it('marks the captain, the goals, the card and the minute of a player who went off, with the minutes he played', () => {
    const [keeper, , , four, , , , , nine, ten] = pitch.ours.players

    expect(keeper).toMatchObject({ captain: false, minutesPlayed: 90 })
    expect(pitch.ours.players.filter((one) => one.captain === true).map((one) => one.shirtNumber)).toEqual([10])
    expect(four?.card).toEqual({ kind: 'yellow-card', minute: 30, stoppageMinutes: undefined })
    expect(nine?.goals).toEqual([{ minute: 12, ownGoal: false, stoppageMinutes: undefined }])
    // Number 10 went off in the 60th minute and played 60.
    expect(ten).toMatchObject({ minutesPlayed: 60, substitutedOffAt: 60 })
  })

  it('gives a player who was sent off the minutes up to his card, and no minute of a substitution', () => {
    const five = pitch.opponent?.players.find((one) => one.shirtNumber === 5)

    expect(five).toMatchObject({ card: { kind: 'red-card', minute: 90 }, minutesPlayed: 90 })
    expect(five?.substitutedOffAt).toBeUndefined()
  })

  it('gives the goal of an own goal to the player who scored it, in the line-up of his own team', () => {
    const three = pitch.opponent?.players.find((one) => one.shirtNumber === 3)

    expect(three?.goals).toEqual([{ minute: 78, ownGoal: true, stoppageMinutes: undefined }])
  })

  it('gives each starter and substitute all his cards in the order of the clock, and a penalty as one', () => {
    const changed = data()
    const four = changed.players.find((one) => one.ours && one.shirtNumber === 4)!
    const on = changed.players.find((one) => one.ours && one.shirtNumber === 12)!

    changed.cards = [
      { kind: 'geel-rood', minute: 80, playerId: four.id, stoppageMinutes: null },
      { kind: 'geel', minute: 20, playerId: four.id, stoppageMinutes: null },
      { kind: 'geel', minute: 70, playerId: on.id, stoppageMinutes: null },
    ]
    changed.goals = [
      { assistId: null, minute: 75, ours: true, ownGoal: false, penalty: true, playerId: on.id, stoppageMinutes: null },
    ]

    const result = buildMatchPage(changed)
    const starter = result.pitch.ours.players.find((one) => one.shirtNumber === 4)

    expect(starter?.cards?.map((card) => [card.kind, card.minute])).toEqual([
      ['yellow-card', 20],
      ['yellow-red-card', 80],
    ])
    // The pitch still draws the heaviest.
    expect(starter?.card?.kind).toBe('yellow-red-card')
    expect(result.substitutes.ours[0]?.cards?.map((card) => card.minute)).toEqual([70])
    expect(result.substitutes.ours[0]?.goals).toEqual([
      { minute: 75, ownGoal: false, penalty: true, stoppageMinutes: undefined },
    ])
  })

  it('has no opponent on the pitch when his side of the record is not complete', () => {
    const open = { ...data(), opponentComplete: false }
    const result = buildMatchPage(open)

    expect(result.pitch.opponent).toBeUndefined()
    expect(result.substitutes.opponent).toBeUndefined()
    // The events of the opponent stay in the course of the match.
    expect(result.events.some((event) => !event.ours)).toBe(true)
  })

  it('runs the minutes to 120 in extra time', () => {
    const result = buildMatchPage(cup())

    expect(result.pitch.ours.players[0]?.minutesPlayed).toBe(120)
    // Number 2 went off in the 100th minute.
    expect(result.pitch.ours.players[1]).toMatchObject({ minutesPlayed: 100, substitutedOffAt: 100 })
  })
})

describe('the substitutes', () => {
  it('lists those who came on, with the minute, who they replaced and the minutes they played', () => {
    const { substitutes } = built()

    expect(substitutes.ours).toEqual([
      {
        cards: [],
        goals: [],
        minute: 60,
        minutesFrom: 60,
        minutesPlayed: 30,
        name: { givenName: 'Gerrit Nepper', surname: '' },
        playerOut: { givenName: 'Thijs', surname: 'Idzenga' },
        shirtNumber: 12,
        stoppageMinutes: undefined,
      },
    ])
    expect(substitutes.opponent).toEqual([
      expect.objectContaining({ minute: 45, minutesPlayed: 45, shirtNumber: 12, stoppageMinutes: 2 }),
    ])
  })

  it('does not list a player of the bench who did not play', () => {
    expect(built().substitutes.ours.map((one) => one.shirtNumber)).not.toContain(13)
  })

  it('gives a substitute the goals he scored after he came on, and the minutes to 120 in extra time', () => {
    const changed = cup()

    changed.goals = [
      { assistId: null, minute: 105, ours: true, ownGoal: false, penalty: false, playerId: 3, stoppageMinutes: null },
    ]

    const [substitute] = buildMatchPage(changed).substitutes.ours

    expect(substitute).toMatchObject({ minute: 100, minutesPlayed: 20 })
    expect(substitute?.goals).toEqual([{ minute: 105, ownGoal: false, stoppageMinutes: undefined }])
  })

  it('keeps minute 46 but counts a substitution there at half time', () => {
    const changed = data()

    changed.substitutions = [{ inId: 12, minute: 46, outId: 11, stoppageMinutes: null }]

    const { pitch, substitutes } = buildMatchPage(changed)

    expect(substitutes.ours[0]).toMatchObject({ minute: 46, minutesFrom: 45, minutesPlayed: 45 })
    expect(pitch.ours.players.find((one) => one.substitutedOffAt !== undefined)).toMatchObject({
      minutesPlayed: 45,
      substitutedOffAt: 46,
    })
  })

  it('counts at least a minute for a substitute who came on at the end', () => {
    const changed = data()

    changed.substitutions = [{ inId: 12, minute: 90, outId: 11, stoppageMinutes: 2 }]

    expect(buildMatchPage(changed).substitutes.ours[0]?.minutesPlayed).toBe(1)
  })
})

describe('the bench that did not come on', () => {
  /** A match with a bench for each team: some came on, some did not. */
  const withBench = (): MatchPageData => ({
    ...cup(),
    players: [
      player(1, true, 1),
      player(2, true, 2),
      player(3, true, 12, false),
      player(4, true, 20, false),
      player(5, true, null, false),
      player(6, true, 15, false),
      player(7, true, null, false),
      player(12, false, 1),
      player(13, false, 16, false),
    ],
  })

  it('lists a player of the bench who did not come on, and not one who did', () => {
    const { bench } = buildMatchPage(withBench())

    expect(bench.ours.map((one) => one.name.givenName)).toEqual(['Speler 6', 'Speler 4', 'Speler 5', 'Speler 7'])
    expect(bench.ours.map((one) => one.name.givenName)).not.toContain('Speler 3')
  })

  it('puts the bench on shirt number, and a player without a number last, in the order of the record', () => {
    const { bench } = buildMatchPage(withBench())

    expect(bench.ours.map((one) => one.shirtNumber)).toEqual([15, 20, null, null])
    expect(bench.ours.slice(2).map((one) => one.name.givenName)).toEqual(['Speler 5', 'Speler 7'])
  })

  it('gives only the name and the shirt number of a player', () => {
    expect(buildMatchPage(withBench()).bench.opponent).toEqual([
      { name: { givenName: 'Speler 13', surname: '' }, shirtNumber: 16 },
    ])
  })

  it('gives a team without a bench nothing', () => {
    const { bench } = buildMatchPage(cup())

    expect(bench.ours).toEqual([])
    expect(bench.opponent).toEqual([])
  })

  it('does not list a starter, also not one who went off', () => {
    expect(buildMatchPage(cup()).bench.ours).toEqual([])
  })

  it('leaves out the bench of an opponent whose side of the record is not complete', () => {
    const changed = withBench()

    changed.opponentComplete = false

    expect(buildMatchPage(changed).bench.opponent).toBeUndefined()
    expect(buildMatchPage(changed).bench.ours).toHaveLength(4)
  })

  it('has a bench in the made-up match of the tests: number 13 of ours', () => {
    expect(built().bench.ours.map((one) => one.shirtNumber)).toEqual([13])
    expect(built().bench.opponent).toEqual([])
  })
})

describe('the shoot-out', () => {
  it('has no rounds for a match without kicks', () => {
    expect(built().series).toEqual([])
  })

  it('groups the kicks into the rounds from the first, with the kick of each team and its player', () => {
    const { series } = buildMatchPage(cup())

    expect(series).toEqual([
      {
        ours: { player: { givenName: 'Speler 1', surname: '' }, result: 'scored' },
        theirs: { player: { givenName: 'Speler 12', surname: '' }, result: 'saved' },
      },
      { ours: { result: 'missed' } },
    ])
  })
})

describe('a highlighted event', () => {
  it('marks the line of the event, whatever its kind, and no other', () => {
    const changed = data()

    changed.goals = [{ ...changed.goals[0]!, highlighted: true }, ...changed.goals.slice(1)]
    changed.cards = [{ ...changed.cards[0]!, highlighted: true }]
    changed.incidents = [{ ...changed.incidents[0]!, highlighted: true }]
    changed.substitutions = [{ ...changed.substitutions[0]!, highlighted: true }, ...changed.substitutions.slice(1)]

    const { events } = buildMatchPage(changed)

    expect(events.filter((event) => event.highlighted === true).map((event) => event.kind)).toEqual([
      'goal',
      'yellow-card',
      'penalty-missed',
      'substitution',
    ])
    expect(events.filter((event) => event.highlighted !== true)).toHaveLength(3)
  })
})

describe('the score bar and the result', () => {
  it('agree when the goals of the record add up to the result', () => {
    expect(built().scoreBarAgrees).toBe(true)
  })

  it('do not agree for a match without a record whose goals are not all known (#2744)', () => {
    const changed = data()

    changed.withoutRecord = true
    changed.goals = []

    expect(buildMatchPage(changed).scoreBarAgrees).toBe(false)
  })

  it('agree for a goalless match without a record', () => {
    const changed = data()

    changed.withoutRecord = true
    changed.goals = []
    changed.goalsAgainst = 0
    changed.goalsFor = 0

    expect(buildMatchPage(changed).scoreBarAgrees).toBe(true)
  })

  it('do not agree when the record has fewer goals than the result, such as a record still being filled in', () => {
    const changed = data()

    changed.complete = false
    changed.goals = changed.goals.slice(0, 1)

    expect(buildMatchPage(changed).scoreBarAgrees).toBe(false)
  })
})

describe('a goal and a yellow card without a minute', () => {
  /** The match with the first goal (12', ours) and the yellow card (30') without a minute. */
  const unknown = () => {
    const changed = data()

    changed.goals = changed.goals.map((goal, index) => (index === 0 ? { ...goal, minute: null } : goal))
    changed.cards = changed.cards.map((card) =>
      card.kind === 'geel' ? { ...card, minute: null, stoppageMinutes: null } : card,
    )

    return buildMatchPage(changed)
  }

  it('stand in the course of the match after the events with a minute, in the order they were given', () => {
    const { events } = unknown()

    expect(events.map((event) => [event.minute, event.kind])).toEqual([
      [40, 'goal'],
      [45, 'substitution'],
      [55, 'penalty-missed'],
      [60, 'substitution'],
      [78, 'goal'],
      [90, 'red-card'],
      [null, 'goal'],
      [null, 'yellow-card'],
    ])
  })

  it('stay in the list of scorers, after the goals with a minute', () => {
    const { scorersFor } = unknown()

    expect(scorersFor.map((scorer) => [scorer.player, scorer.minute])).toEqual([
      ['Dirk Proefland', 78],
      ['Rick Demo', null],
    ])
  })

  it('are not on the score bar, which then does not agree with the result and is not shown', () => {
    const page = unknown()

    expect(page.scoreBar.map((goal) => goal.minute)).toEqual([40, 78])
    expect(page.scoreBarAgrees).toBe(false)
  })

  it('are marks on the player with no minute, and the minutes he played stay as they were', () => {
    const before = built().pitch.ours.players
    const after = unknown().pitch.ours.players
    const demo = after.find((one) => one.name.surname === 'Demo' || one.name.givenName === 'Rick Demo')

    expect(after.map((one) => one.minutesPlayed)).toEqual(before.map((one) => one.minutesPlayed))
    expect(demo?.goals).toEqual([{ minute: null, ownGoal: false }])
  })

  it('keep the red card of a player with its minute, and the minutes he played', () => {
    const page = unknown()
    const theirs = page.pitch.opponent?.players ?? []

    expect(theirs.find((one) => one.card?.kind === 'red-card')?.card?.minute).toBe(90)
  })
})

describe('a red card and a substitution without a minute', () => {
  const unknown = () => {
    const changed = data()

    changed.cards = changed.cards.map((card) =>
      card.kind === 'rood' ? { ...card, minute: null, stoppageMinutes: null } : card,
    )
    changed.substitutions = changed.substitutions.map((substitution, index) =>
      index === 0 ? { ...substitution, minute: null, stoppageMinutes: null } : substitution,
    )

    return buildMatchPage(changed)
  }

  it('stand in the course of the match without a minute', () => {
    const untimed = unknown().events.filter((event) => event.minute === null)

    expect(untimed.map((event) => event.kind).toSorted()).toEqual(['red-card', 'substitution'])
  })

  it('give the substitute and the player sent off no minutes, and no minute to show', () => {
    const page = unknown()
    const substitutes = [...page.substitutes.ours, ...(page.substitutes.opponent ?? [])]
    const players = [...page.pitch.ours.players, ...(page.pitch.opponent?.players ?? [])]
    const entered = substitutes.find((one) => one.minute === null)

    expect(entered).toMatchObject({ minute: null, minutesPlayed: null })
    expect(players.find((one) => one.card?.kind === 'red-card')).toMatchObject({
      card: { minute: null },
      minutesPlayed: null,
    })
  })
})

describe('the minutes of a player', () => {
  // The way the page worked out the minutes before it used the rules of the record form.
  const oldMinutes = (page: MatchPageData, id: number) => {
    const length = page.extraTime ? 120 : 90
    const starter = page.players.find((one) => one.id === id)?.starter === true
    const entered = page.substitutions.find((substitution) => substitution.inId === id)
    const off = page.substitutions.find((substitution) => substitution.outId === id)
    const sentOff = page.cards.find((card) => card.playerId === id && card.kind !== 'geel')

    return Math.max(
      1,
      Math.min(off?.minute ?? length, sentOff?.minute ?? length) - (starter ? 0 : (entered?.minute ?? length)),
    )
  }
  const lineUp = (page: MatchPageData) => {
    const result = buildMatchPage(page)
    const shown = [...result.pitch.ours.players, ...(result.pitch.opponent?.players ?? [])]

    return [...shown.map((one) => one.minutesPlayed), ...result.substitutes.ours.map((one) => one.minutesPlayed)]
  }
  const expected = (page: MatchPageData) =>
    [
      ...page.players.filter((one) => one.starter),
      ...page.substitutions.flatMap((one) => page.players.filter((other) => other.id === one.inId && other.ours)),
    ].map((one) => oldMinutes(page, one.id))

  it('stays the same as before for a handful of matches', () => {
    const base = cup()
    const matches: MatchPageData[] = [
      data(),
      base,
      { ...base, extraTime: false, substitutions: [{ inId: 3, minute: 80, outId: 2, stoppageMinutes: null }] },
      {
        ...base,
        cards: [{ kind: 'rood', minute: 70, playerId: 1, stoppageMinutes: null }],
        substitutions: [{ inId: 3, minute: 45, outId: 2, stoppageMinutes: 2 }],
      },
      { ...base, substitutions: [{ inId: 3, minute: 90, outId: 2, stoppageMinutes: 3 }] },
    ]

    for (const page of matches) {
      expect(lineUp(page).toSorted()).toEqual(expected(page).toSorted())
    }
  })
})

describe('a player with a namesake', () => {
  const shared = () => {
    const recorded = recordedMatch()
    const hove = recorded.names.get(4)!

    recorded.names.set(4, { ...hove, namesakes: [{ givenName: 'Dirk', seasons: ['2027/28'] }], seasons: ['2026/27'] })

    return buildMatchPage(matchPageDataOf(recorded, [], true))
  }

  it('gets the initial before his surname on the pitch, and the rest of the players nothing', () => {
    const { pitch } = shared()

    expect(pitch.ours.players.map((one) => one.lead)).toEqual([
      undefined,
      undefined,
      undefined,
      'R.',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ])
    expect(pitch.ours.players[3]?.name).toEqual({
      givenName: 'Ruben',
      href: '/spelers/ruben-ten-hove',
      surname: 'ten Hove',
    })
    // With an initial before it, the surname keeps the stored prefix.
    expect(pitch.ours.players[3]).not.toHaveProperty('shortName')
  })

  it('has the surname with a capital on the pitch without a namesake', () => {
    const { pitch } = buildMatchPage(matchPageDataOf(recordedMatch(), [], true))

    expect(pitch.ours.players[3]).toMatchObject({ name: { surname: 'ten Hove' }, shortName: 'Ten Hove' })
  })
})

describe('an opponent who has a page as a player of ours', () => {
  const page = () => {
    const recorded = recordedMatch()

    // Frank Dummydijk scores, and is sent off.
    recorded.opponentPersons.set(109, {
      familyName: 'Dummydijk',
      familyNamePrefix: null,
      givenName: 'Frank',
      slug: 'frank-dummydijk',
    })
    recorded.opponentPersons.set(105, {
      familyName: 'Proef',
      familyNamePrefix: null,
      givenName: 'Anna',
      slug: null,
    })

    return buildMatchPage(matchPageDataOf(recorded, [], true))
  }
  const href = '/spelers/frank-dummydijk'
  const linked = (players: readonly { name: { href?: string | undefined } }[]) =>
    players.flatMap((one) => one.name.href ?? [])

  it('has a link on the pitch, among the scorers and in the course of the match', () => {
    const { events, pitch, scorersAgainst } = page()

    expect(linked(pitch.opponent?.players ?? [])).toEqual([href])
    expect(scorersAgainst.map((scorer) => scorer.href)).toEqual([href])
    expect(events).toContainEqual(expect.objectContaining({ kind: 'goal', player: expect.objectContaining({ href }) }))
  })

  it('leaves every other opponent without a link', () => {
    const { bench, pitch, substitutes } = page()
    const all = [...(pitch.opponent?.players ?? []), ...(substitutes.opponent ?? []), ...(bench.opponent ?? [])]

    expect(linked(all)).toEqual([href])
  })
})

describe('a scorer without a line-up row who has a page as a player of ours', () => {
  it('has a link among the scorers and in the course of the match', () => {
    const recorded = recordedMatch()

    recorded.stored.goals.push({
      ...recorded.stored.goals[1]!,
      appearanceId: null,
      id: 90,
      name: 'Gijs Proef',
      penalty: false,
      sourceName: 'Gijs Proef',
    })
    recorded.scorerSlugs.set(90, 'gijs-proef')

    const { events, scorersAgainst } = buildMatchPage(matchPageDataOf(recorded, [], true))
    const href = '/spelers/gijs-proef'

    expect(scorersAgainst.flatMap((scorer) => scorer.href ?? [])).toEqual([href])
    expect(events).toContainEqual(
      expect.objectContaining({ kind: 'goal', player: { givenName: 'Gijs Proef', href, surname: '' } }),
    )
  })
})

describe('a player of the opponent', () => {
  const page = () => {
    const recorded = recordedMatch()

    recorded.opponentPersons.set(103, {
      familyName: 'Proefland',
      familyNamePrefix: 'van',
      givenName: 'Dirk',
      slug: null,
    })

    return buildMatchPage(matchPageDataOf(recorded, [], true))
  }

  it('has no given name on the pitch, from the person or from the text', () => {
    const { pitch } = page()
    const theirs = pitch.opponent?.players ?? []

    expect(theirs[2]).toMatchObject({ name: { givenName: 'Dirk Proefland', surname: '' }, shortName: 'Van Proefland' })
    expect(theirs[8]?.shortName).toBe('Dummydijk')
    // Ours have a short name only for the capital of a surname that stands alone.
    expect(pitch.ours.players.flatMap((one) => one.shortName ?? [])).toEqual(['Ten Hove'])
  })

  it('has the whole name among the scorers and in the course of the match', () => {
    const { events, scorersAgainst } = page()

    expect(scorersAgainst.map((scorer) => scorer.player)).toEqual(['Frank Dummydijk'])
    expect(events).toContainEqual(
      expect.objectContaining({ kind: 'goal', player: { givenName: 'Frank Dummydijk', surname: '' } }),
    )
  })

  it('gets the initial on the pitch when he shares his name, and keeps the whole name above the score', () => {
    const recorded = recordedMatch()
    const other = recorded.stored.appearances.find((player) => player.id === 110)!

    other.name = 'Ronald Dummydijk'

    const built = buildMatchPage(matchPageDataOf(recorded, [], true))

    expect(built.pitch.opponent?.players[8]?.lead).toBe('F.')
    expect(built.scorersAgainst[0]?.player).toBe('Frank Dummydijk')
    expect(built.substitutes.opponent?.[0]?.name.surname).toBe('')
  })
})

describe('a goal of which only the name of the scorer is known (#1934)', () => {
  /**
   * The made-up match without the line-up of the opponent: the goals of the opponent have no
   * player, only the name of their scorer. `change` changes those goals further.
   */
  function withoutTheirLineup(change: (goal: RecordGoal) => Partial<RecordGoal> = () => ({})) {
    const recorded = recordedMatch()

    recorded.stored.record.opponentComplete = false
    recorded.stored.appearances = recorded.stored.appearances.filter((one) => one.ours)
    recorded.stored.cards = recorded.stored.cards.filter((card) => card.ours)
    recorded.stored.substitutions = recorded.stored.substitutions.filter((one) => one.ours)
    recorded.stored.goals = recorded.stored.goals.map((goal) =>
      goal.ours !== goal.ownGoal ? goal : { ...goal, appearanceId: null, ...change(goal) },
    )

    return buildMatchPage(matchPageDataOf(recorded, [], true))
  }

  it('is in the course of the match with the name of its scorer, without a link, and the score after it', () => {
    const page = withoutTheirLineup()
    const goals = page.events.filter((event) => event.kind === 'goal')

    expect(goals).toHaveLength(3)
    expect(goals[1]).toMatchObject({
      minute: 40,
      ours: false,
      penalty: true,
      player: { givenName: 'Dummydijk', surname: '' },
      team: 'Testdorp FC',
    })
    expect(goals[1]?.kind === 'goal' && goals[1].player).not.toHaveProperty('href')
    expect(scoresOfPage(page)).toEqual(['1–0', '1–1', '2–1'])
  })

  it('is in the header under the club that gets it, without a link', () => {
    const { scorersAgainst } = withoutTheirLineup()

    expect(scorersAgainst).toEqual([
      { minute: 40, ownGoal: false, penalty: true, player: 'Dummydijk', stoppageMinutes: null },
    ])
  })

  it('is on the score bar, which then reaches the result', () => {
    const page = withoutTheirLineup()

    expect(page.scoreBar).toEqual([
      { minute: 12, ours: true, stoppageMinutes: null },
      { minute: 40, ours: false, stoppageMinutes: null },
      { minute: 78, ours: true, stoppageMinutes: null },
    ])
    expect(page.scoreBarAgrees).toBe(true)
  })

  it('counts as an own goal for the club that gets it, with the team of its scorer in the course of the match', () => {
    const page = withoutTheirLineup()
    const ownGoal = page.events.find((event) => event.kind === 'goal' && event.ownGoal === true)

    expect(ownGoal).toMatchObject({ minute: 78, ours: false, player: { givenName: 'Proefland', surname: '' } })
    expect(ownGoal?.team).toBe('Testdorp FC')
    expect(page.scorersFor.map((scorer) => [scorer.player, scorer.ownGoal])).toContainEqual(['Proefland', true])
  })

  it('without a minute is in the header and the course of the match, but not on the score bar', () => {
    const page = withoutTheirLineup((goal) => (goal.ownGoal ? {} : { minute: null }))

    expect(page.scorersAgainst).toMatchObject([{ minute: null, player: 'Dummydijk' }])
    expect(page.events.filter((event) => event.kind === 'goal').at(-1)).toMatchObject({
      minute: null,
      player: { givenName: 'Dummydijk' },
    })
    expect(page.scoreBar).toHaveLength(2)
    expect(page.scoreBarAgrees).toBe(false)
    expect(scoresOfPage(page)).toEqual([null, null, null])
  })

  it('keeps the opponent off the pitch and the bench, and adds no player for its scorer', () => {
    const page = withoutTheirLineup()

    expect(page.pitch.opponent).toBeUndefined()
    expect(page.substitutes.opponent).toBeUndefined()
    expect(page.pitch.ours.players).toHaveLength(11)
  })

  it('is left out when it has no name either', () => {
    const page = withoutTheirLineup((goal) => (goal.ownGoal ? {} : { name: ' ' }))

    expect(page.scorersAgainst).toEqual([])
    expect(page.events.filter((event) => event.kind === 'goal')).toHaveLength(2)
  })

  it('changes nothing for a record in which every goal has a player of the line-up', () => {
    const page = built()

    expect(data().goals.every((goal) => goal.playerId !== null && goal.scorerName === undefined)).toBe(true)
    expect(page.events.filter((event) => event.kind === 'goal')).toHaveLength(3)
    expect(scoresOfPage(page)).toEqual(['1–0', '1–1', '2–1'])
  })
})
