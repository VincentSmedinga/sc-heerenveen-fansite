import type {
  MatchBenchPlayer,
  MatchHeaderFact,
  MatchHeaderScorer,
  MatchPenaltyRound,
  MatchPitchTeam,
  MatchPlayerName,
  MatchScoreBarGoal,
  MatchSubstitute,
  MatchTimelineEvent,
  MatchTimelineScore,
} from '@fansite/design-system'
import type { ReactNode } from 'react'

import { countedSubstitutionMinute, type MatchRecord, minutesPlayed } from '@fansite/shared/match-record'
import { capitaliseName } from '@fansite/shared/player-name'

import type { MatchQuotes } from './MatchQuotesCard'

import { byClock, goalsAddUp, isScoreCertain, scoresAfter } from './goal-score'
import { type PersonName, shortOpponentNames } from './player-name'

// What the page of a match shows, worked out from plain data: the data of the record with the
// names of the players, and nothing of the database. The page of a match builds it from a
// stored record (`matchPageDataOf` in record-view.ts), and the preview in the admin (#851)
// builds it from the form. `buildMatchPage` makes the properties of the components from it, so
// the two show the same page.

/** The name of our own club. */
export const ourClub = 'sc Heerenveen'

/** The page of a match as the properties of its components. */
export type BuiltMatchPage = {
  /**
   * The players on the bench who did not come on, for each team, on shirt number. The opponent
   * is undefined when his side of the record is not complete, like his substitutes.
   */
  bench: { opponent: MatchBenchPlayer[] | undefined; ours: MatchBenchPlayer[] }
  events: MatchTimelineEvent[]
  /** The pitch: our team, and the opponent's when his side of the record is complete. */
  pitch: { opponent: MatchPitchTeam | undefined; ours: MatchPitchTeam }
  /** The goals of the score bar. */
  scoreBar: MatchScoreBarGoal[]
  /**
   * Whether the bar may be shown: the record is complete, or its goals add up to the result of
   * the match. A record that is not complete may have fewer goals than the result, and so may a
   * match without a record: a bar that says 0–0 over a match that ended 2–0 would say something
   * false, so the page leaves it out then.
   */
  scoreBarAgrees: boolean
  scorersAgainst: MatchHeaderScorer[]
  scorersFor: MatchHeaderScorer[]
  /** The rounds of the shoot-out, from the first. Empty for a match without kicks. */
  series: MatchPenaltyRound[]
  substitutes: { opponent: MatchSubstitute[] | undefined; ours: MatchSubstitute[] }
}

export type MatchPageCard = {
  /** Draws a frame around the line of this event in the course of the match. */
  highlighted?: boolean
  kind: 'geel' | 'geel-rood' | 'rood'
  /** Empty for a yellow card whose minute nobody knows. */
  minute: null | number
  playerId: number
  stoppageMinutes: null | number
}

/** All that the page of a match shows. */
export type MatchPageData = {
  /** The score after 90 minutes of a match with extra time. */
  afterNinety: null | { against: number; for: number }
  /** Whether we don't know who of ours stayed on the bench (`recordBenchUnknown`). */
  benchUnknown?: boolean
  cards: readonly MatchPageCard[]
  /**
   * Whether the record is complete: `klaar` and without an error of the rules. A record that is
   * not shows a notice that it is still being filled in, and what is missing is left out.
   */
  complete: boolean
  extraTime: boolean
  /**
   * The facts of the card Details: the stadium, the crowd and the referee, as far as known.
   */
  facts: MatchHeaderFact[]
  /**
   * True when the formation of our team was derived from the lines of the players (an import of
   * the old fansite that the editors did not save), so it can differ from what was played. The
   * page says so under the pitch.
   */
  formationOursDerived: boolean
  formations: { opponent: null | string; ours: null | string }
  goals: readonly MatchPageGoal[]
  goalsAgainst: number
  goalsFor: number
  home: boolean
  incidents: readonly MatchPageIncident[]
  kicks: readonly MatchPageKick[]
  /** The line above the result: the day, the competition and the round (see `matchMeta`). */
  meta?: ReactNode
  opponent: string
  /** The colour of the opponent's club as `#rrggbb`, for his discs. Open without one. */
  opponentColour?: null | string
  /** Whether the side of the opponent is complete: otherwise only our team is on the pitch. */
  opponentComplete: boolean
  /** The score of the shoot-out. */
  penalties: null | { against: number; for: number }
  /**
   * Where the match stands when it has no result: `live` while it is being played, and
   * `upcoming` before its kick-off. Leave it out for a match that was played. The goals of
   * `goalsFor` and `goalsAgainst` are then the stand so far, counted from the record.
   */
  phase?: 'live' | 'upcoming'
  /**
   * True when the order of the players says nothing about where they stood
   * (`recordPlacesUnknown`): the teams are then listed and not drawn on the pitch.
   */
  placesUnknown: boolean
  /** The players of both teams, in the order of the form. */
  players: readonly MatchPagePlayer[]
  /**
   * The quotes of forum members of the match (#2188), for the preview in the admin: the page
   * of the match reads them itself. Leave it out for a match without a quote.
   */
  quotes?: MatchQuotes
  substitutions: readonly MatchPageSubstitution[]
  /**
   * The `id` of our player the supporters graded the Uitblinker, as the card Útblinker shows
   * him. Leave it out without one, or when the head coach is it.
   */
  uitblinkerId?: number | undefined
  /**
   * Whether the page is of a played match without a record (#2744): nothing says that its
   * goals are all of them, so the bar needs them to add up to the result.
   */
  withoutRecord?: boolean
}

export type MatchPageGoal = {
  /** The player who gave the assist. */
  assistId: null | number
  /** Draws a frame around the line of this event in the course of the match. */
  highlighted?: boolean
  /** Empty for a goal whose minute nobody knows. */
  minute: null | number
  /** Whether sc Heerenveen gains from the goal. An own goal gains for the other team. */
  ours: boolean
  ownGoal: boolean
  penalty: boolean
  /**
   * The player who scored, or null for a goal of which only the name of the scorer is known
   * (#1934): a goal of an opponent whose line-up the record doesn't have.
   */
  playerId: null | number
  /**
   * The name of the scorer of a goal without a player, with the link to his page when he has
   * one as a player of ours.
   */
  scorerName?: MatchPlayerName
  stoppageMinutes: null | number
}

export type MatchPageIncident = {
  /** Draws a frame around the line of this event in the course of the match. */
  highlighted?: boolean
  kind: 'strafschop-gemist' | 'strafschop-gestopt'
  minute: number
  playerId: number
  stoppageMinutes: null | number
}

export type MatchPageKick = {
  ours: boolean
  /** The player who took the kick. `null` when the player is not known. */
  playerId: null | number
  result: 'gestopt' | 'naast' | 'raak'
  /** The round of the shoot-out, from 1. */
  round: number
}

/** A player of the record. The list of players is in the order of the form. */
export type MatchPagePlayer = {
  captain: boolean
  /** Any number that is unique in the data: the other lists point to a player by it. */
  id: number
  /**
   * What stands before his short name where the page shortens his name, to tell him from a
   * namesake: `J.`, or his given name. Empty for most players. For a player of the opponent,
   * `buildMatchPage` works it out itself.
   */
  lead?: string | undefined
  name: MatchPlayerName
  /** Whether he is ours. Otherwise he plays for the opponent. */
  ours: boolean
  /**
   * The person a player of the opponent is linked to, as the importer kept the name. Leave it
   * out for ours, and for an opponent who is only a name.
   */
  person?: PersonName | undefined
  /** Empty for a player without a shirt number, such as in the old line-ups. */
  shirtNumber: null | number
  /** Whether he is in the line-up. Otherwise he is on the bench. */
  starter: boolean
}

export type MatchPageSubstitution = {
  /** Draws a frame around the line of this event in the course of the match. */
  highlighted?: boolean
  /** The player who comes on. */
  inId: number
  minute: null | number
  /** The player who goes off. */
  outId: number
  stoppageMinutes: null | number
}

/** The whole name, for a list of scorers. */
const fullName = (name: MatchPlayerName) => [name.givenName, name.surname].filter(Boolean).join(' ')

/** A player as the page shows him: an opponent also has the name without the given name. */
type ShownPlayer = MatchPagePlayer & { shortName?: string | undefined }

/**
 * What the pitch needs to show a player without a given name: the lead of a namesake, and
 * without one the surname with a capital, when that differs from the surname of his name.
 */
export function pitchNameOf({ lead, name, shortName }: Pick<ShownPlayer, 'lead' | 'name' | 'shortName'>) {
  if (lead !== undefined && lead !== '') {
    return { lead, ...(shortName === undefined ? {} : { shortName }) }
  }

  const short = shortName ?? name.surname
  const shown = capitaliseName(short)

  return shortName === undefined && shown === short ? {} : { shortName: shown }
}

/**
 * The players with the short names of the opponent (see `shortOpponentNames`): all of his
 * players in the record are one line-up, so the names on the pitch are told apart over all of
 * them, the substitutes too.
 */
function withShortOpponentNames(players: readonly MatchPagePlayer[]): ShownPlayer[] {
  const theirs = players.filter((player) => !player.ours)
  const short = shortOpponentNames(theirs.map(({ name, person }) => ({ name: fullName(name), person })))
  const byId = new Map(theirs.map((player, index) => [player.id, short[index]]))

  return players.map((player) => ({ ...player, ...byId.get(player.id) }))
}

const cardKinds = {
  geel: 'yellow-card',
  'geel-rood': 'yellow-red-card',
  rood: 'red-card',
} as const

/** The heaviest card first. */
const cardWeight = { geel: 0, 'geel-rood': 1, rood: 2 } as const

/**
 * The events as the timeline shows them, in the order of the clock: goals, missed and stopped
 * penalties, cards and substitutions, and for two at the same moment in that order. A goal is
 * of the team that gets it, except an own goal: that has the team of the player who scored it,
 * so the line says whose player made it.
 */
function eventsOf(
  data: MatchPageData,
  byId: ReadonlyMap<number, MatchPagePlayer>,
  withScore: boolean,
): MatchTimelineEvent[] {
  const nameOf = (id: number): MatchPlayerName => byId.get(id)?.name ?? { surname: '' }
  const teamOf = (ours: boolean) => (ours ? ourClub : data.opponent)
  const events: MatchTimelineEvent[] = []

  for (const goal of data.goals) {
    const scorer = scorerOf(goal, byId)

    if (scorer === undefined) {
      continue
    }

    const ours = goal.ownGoal ? scorer.ours : goal.ours

    events.push({
      ...(goal.assistId === null ? {} : { assist: nameOf(goal.assistId) }),
      ...(goal.highlighted === true ? { highlighted: true } : {}),
      kind: 'goal',
      minute: goal.minute,
      ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      player: scorer.name,
      stoppageMinutes: goal.stoppageMinutes,
      team: teamOf(ours),
    })
  }

  for (const incident of data.incidents) {
    const player = byId.get(incident.playerId)

    if (player !== undefined) {
      events.push({
        ...(incident.highlighted === true ? { highlighted: true } : {}),
        kind: incident.kind === 'strafschop-gemist' ? 'penalty-missed' : 'penalty-saved',
        minute: incident.minute,
        ours: player.ours,
        player: player.name,
        stoppageMinutes: incident.stoppageMinutes,
        team: teamOf(player.ours),
      })
    }
  }

  for (const card of data.cards) {
    const player = byId.get(card.playerId)

    if (player !== undefined) {
      events.push({
        ...(card.highlighted === true ? { highlighted: true } : {}),
        kind: cardKinds[card.kind],
        minute: card.minute,
        ours: player.ours,
        player: player.name,
        stoppageMinutes: card.stoppageMinutes,
        team: teamOf(player.ours),
      })
    }
  }

  for (const substitution of data.substitutions) {
    const player = byId.get(substitution.inId)

    if (player !== undefined) {
      events.push({
        ...(substitution.highlighted === true ? { highlighted: true } : {}),
        kind: 'substitution',
        minute: substitution.minute,
        ours: player.ours,
        playerIn: player.name,
        playerOut: nameOf(substitution.outId),
        stoppageMinutes: substitution.stoppageMinutes,
        team: teamOf(player.ours),
      })
    }
  }

  // A stable sort keeps the order above for two events at the same moment. Added time of a half
  // comes before the next half, so 45+2 is earlier than 46.
  const sorted = events.toSorted(byClock)

  return withScore ? withScores(data, sorted) : sorted
}

/**
 * The scorer of a goal as the page shows him: the player in the record, or the name of a goal
 * without a player (#1934), whose team is the one that does not gain from an own goal.
 * Undefined for a goal whose player is not in the record.
 */
function scorerOf(
  goal: MatchPageGoal,
  byId: ReadonlyMap<number, MatchPagePlayer>,
): undefined | { name: MatchPlayerName; ours: boolean } {
  if (goal.playerId !== null) {
    return byId.get(goal.playerId)
  }

  return goal.scorerName === undefined ? undefined : { name: goal.scorerName, ours: goal.ours !== goal.ownGoal }
}

/**
 * Gives each goal the score after it (#1412), counting the goals in the order of the clock
 * (`scoresAfter`). An own goal has the team of the player who made it, so it counts for the
 * other club.
 */
function withScores(data: MatchPageData, events: MatchTimelineEvent[]): MatchTimelineEvent[] {
  const scores = scoresAfter(
    events.flatMap((event) =>
      event.kind === 'goal' ? [{ ours: event.ownGoal === true ? !event.ours : event.ours }] : [],
    ),
    data.home,
  )
  let next = 0

  return events.map((event) => {
    if (event.kind !== 'goal') {
      return event
    }

    const score: MatchTimelineScore = {
      ...scores[next++]!,
      awayName: data.home ? data.opponent : ourClub,
      homeName: data.home ? ourClub : data.opponent,
      ourSide: data.home ? 'home' : 'away',
    }

    return { ...event, score }
  })
}

/** The goals under a club in the header, in the order of the clock. */
const scorersOf = (data: MatchPageData, byId: ReadonlyMap<number, MatchPagePlayer>, ours: boolean) =>
  data.goals
    .filter((goal) => goal.ours === ours && scorerOf(goal, byId) !== undefined)
    .toSorted(byClock)
    .map((goal): MatchHeaderScorer => {
      const name = scorerOf(goal, byId)?.name ?? { surname: '' }

      return {
        ...(name.href === undefined ? {} : { href: name.href }),
        minute: goal.minute,
        ownGoal: goal.ownGoal,
        penalty: goal.penalty,
        player: fullName(name),
        stoppageMinutes: goal.stoppageMinutes,
      }
    })

/** Without added time `undefined`, as the components have it. */
const added = (stoppageMinutes: null | number) => (stoppageMinutes === null ? undefined : stoppageMinutes)

/**
 * What the page makes of the data, for each team: the line-up with the minutes each player
 * played, his goals, his heaviest card for the pitch and all his cards for the lists, the
 * substitutes who came on, and the bench that did not.
 */
function teamOf(data: MatchPageData, byId: ReadonlyMap<number, ShownPlayer>, ours: boolean) {
  const players = [...byId.values()].filter((player) => player.ours === ours)
  // The minutes follow the rules of the record form, in `@fansite/shared`. A page shows the
  // minutes of a record that is not finished too, so only the lists of the page go in.
  const record: MatchRecord = {
    appearances: data.players.map((player) => ({
      captain: player.captain,
      id: player.id,
      name: player.name.surname,
      ours: player.ours,
      shirtNumber: player.shirtNumber,
      starter: player.starter,
    })),
    cards: data.cards.map((card) => ({
      appearanceId: card.playerId,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppageMinutes,
    })),
    goals: [],
    incidents: [],
    opponentComplete: data.opponentComplete,
    status: data.complete ? 'klaar' : 'bezig',
    substitutions: data.substitutions.map((substitution) => ({
      inId: substitution.inId,
      minute: substitution.minute,
      outId: substitution.outId,
      stoppageMinutes: substitution.stoppageMinutes,
    })),
  }
  const minutesOf = (player: MatchPagePlayer) => ({
    off: data.substitutions.find((substitution) => substitution.outId === player.id)?.minute,
    played: playedOf(minutesPlayed(record, data, player.id)),
  })
  // Somebody who played has at least a minute; `null` when we don't know his minutes.
  const playedOf = (minutes: number | undefined) => (minutes === undefined ? null : Math.max(1, minutes))
  // Only ours have the mark: the supporters grade our players.
  const uitblinkerOf = (player: MatchPagePlayer) =>
    ours && player.id === data.uitblinkerId ? { uitblinker: true } : {}
  const goalsOf = (player: MatchPagePlayer) =>
    data.goals
      .filter((goal) => goal.playerId === player.id)
      .toSorted(byClock)
      .map((goal) => ({
        minute: goal.minute,
        ownGoal: goal.ownGoal,
        ...(goal.penalty ? { penalty: true } : {}),
        stoppageMinutes: added(goal.stoppageMinutes),
      }))
  const shownCard = (card: MatchPageCard) => ({
    kind: cardKinds[card.kind],
    minute: card.minute,
    stoppageMinutes: added(card.stoppageMinutes),
  })
  /** All his cards in the order of the clock, for the lists. */
  const cardsOf = (player: MatchPagePlayer) =>
    data.cards
      .filter((card) => card.playerId === player.id)
      .toSorted(byClock)
      .map(shownCard)
  const cardOf = (player: MatchPagePlayer) => {
    const [heaviest] = data.cards
      .filter((card) => card.playerId === player.id)
      .toSorted((a, b) => cardWeight[b.kind] - cardWeight[a.kind])

    return heaviest === undefined ? undefined : shownCard(heaviest)
  }
  // The pitch needs the shirt number of a player to be his alone in his team: a record that is
  // not finished may have a number twice, and then the first is on the pitch. Players without a
  // number are all on the pitch.
  const shirts = new Set<number>()
  const firstOfNumber = (player: MatchPagePlayer) => {
    if (player.shirtNumber === null) {
      return true
    }

    const known = shirts.has(player.shirtNumber)

    shirts.add(player.shirtNumber)

    return !known
  }
  const starters = players
    .filter((player) => player.starter && firstOfNumber(player))
    .map((player) => {
      const minutes = minutesOf(player)

      return {
        captain: player.captain,
        card: cardOf(player),
        cards: cardsOf(player),
        goals: goalsOf(player),
        minutesPlayed: minutes.played,
        name: player.name,
        ...pitchNameOf(player),
        shirtNumber: player.shirtNumber,
        substitutedOffAt: minutes.off,
        ...uitblinkerOf(player),
      }
    })
  const substitutes = data.substitutions.flatMap((substitution) => {
    const player = byId.get(substitution.inId)

    if (player === undefined || player.ours !== ours) {
      return []
    }

    return [
      {
        cards: cardsOf(player),
        goals: goalsOf(player).filter(
          (goal) => goal.minute === null || substitution.minute === null || goal.minute >= substitution.minute,
        ),
        minute: substitution.minute,
        minutesFrom: countedSubstitutionMinute(substitution.minute) ?? undefined,
        minutesPlayed: minutesOf(player).played,
        name: player.name,
        playerOut: byId.get(substitution.outId)?.name ?? { surname: '' },
        shirtNumber: player.shirtNumber,
        stoppageMinutes: added(substitution.stoppageMinutes),
        ...uitblinkerOf(player),
      } satisfies MatchSubstitute,
    ]
  })

  const cameOn = new Set(data.substitutions.map((substitution) => substitution.inId))
  // Shirt numbers from low to high, a player without one last, equal numbers as in the record.
  const bench = players
    .filter((player) => !player.starter && !cameOn.has(player.id))
    .toSorted((a, b) => (a.shirtNumber ?? Infinity) - (b.shirtNumber ?? Infinity))
    .map((player) => ({ name: player.name, shirtNumber: player.shirtNumber }) satisfies MatchBenchPlayer)

  return { bench, starters, substitutes }
}

const kickResults = { gestopt: 'saved', naast: 'missed', raak: 'scored' } as const

/** Makes the properties of the components of the page of a match from its data. */
export function buildMatchPage(data: MatchPageData): BuiltMatchPage {
  const byId = new Map(withShortOpponentNames(data.players).map((player) => [player.id, player]))
  const ours = teamOf(data, byId, true)
  const theirs = teamOf(data, byId, false)
  const known = data.goals.filter((goal) => scorerOf(goal, byId) !== undefined)
  // A goal without a minute has no place on the bar, so the bar would not reach the score.
  const scoreBar = known.flatMap((goal) =>
    goal.minute === null ? [] : [{ minute: goal.minute, ours: goal.ours, stoppageMinutes: goal.stoppageMinutes }],
  )

  // A record that is complete passed the rules, so its goals make the result: a goal of an
  // opponent without a line-up counts too, by the name of its scorer (#1934).
  const scoreBarAgrees =
    scoreBar.length === known.length && ((data.complete && data.withoutRecord !== true) || goalsAddUp(scoreBar, data))

  return {
    bench: { opponent: data.opponentComplete ? theirs.bench : undefined, ours: ours.bench },
    // The score after a goal needs every goal: each has a player, and the score is certain
    // (`isScoreCertain`).
    events: eventsOf(data, byId, known.length === data.goals.length && isScoreCertain(data.goals, data)),
    pitch: {
      opponent: data.opponentComplete
        ? {
            colour: data.opponentColour ?? undefined,
            formation: data.formations.opponent,
            name: data.opponent,
            placesUnknown: data.placesUnknown,
            players: theirs.starters,
          }
        : undefined,
      ours: {
        formation: data.formations.ours,
        name: ourClub,
        placesUnknown: data.placesUnknown,
        players: ours.starters,
      },
    },
    scoreBar,
    scoreBarAgrees,
    scorersAgainst: scorersOf(data, byId, false),
    scorersFor: scorersOf(data, byId, true),
    series: roundsOf(data, byId),
    substitutes: {
      opponent: data.opponentComplete ? theirs.substitutes : undefined,
      ours: ours.substitutes,
    },
  }
}

/** The rounds of the shoot-out from the first, each with the kick of the teams that kicked. */
function roundsOf(data: MatchPageData, byId: ReadonlyMap<number, MatchPagePlayer>): MatchPenaltyRound[] {
  const rounds = new Map<number, MatchPenaltyRound>()

  for (const kick of data.kicks.toSorted((a, b) => a.round - b.round)) {
    const player = kick.playerId === null ? undefined : byId.get(kick.playerId)
    const taken = { ...(player === undefined ? {} : { player: player.name }), result: kickResults[kick.result] }
    const round = rounds.get(kick.round) ?? {}

    rounds.set(kick.round, { ...round, [kick.ours ? 'ours' : 'theirs']: taken })
  }

  return [...rounds.entries()].toSorted(([a], [b]) => a - b).map(([, round]) => round)
}
