import { homeFirst } from '@fansite/design-system/score'
/*
 * The rules of a match record, in one place. The admin that fills a record in, the paste of a
 * record and the page of the match all use these functions, and none of them needs a database.
 *
 * A record is a plain object (`MatchRecord`): the players of both teams, the substitutions, the
 * cards, the missed penalties and the goals, with a number for each player (`id`) that the
 * events point to. `checkMatchRecord` gives the errors and the warnings, each with a code, the
 * place and a Dutch sentence; `minutesPlayed` works out the minutes of a player from the same
 * events. The decisions are in docs/beslissingen/hosting-en-data/, under the heading _De
 * regels voor een verslag staan op één plek_.
 *
 * Time is the minute on the clock and the minutes of added time after it, as `45` and `2` for
 * "45+2". Added time of a half comes before the next half, so 45+2 is earlier than 46.
 */

export type CardKind = 'geel' | 'geel-rood' | 'rood'

/**
 * How one player's cards of one match count, everywhere on the site (#2638): at most 1 yellow
 * and 1 red. A yellow-red card is the second yellow card turned red, so a yellow and a
 * yellow-red card are 1 yellow and 1 red together.
 */
export const cardsCounted = (kinds: readonly CardKind[]) => ({
  red: Number(kinds.includes('rood') || kinds.includes('geel-rood')),
  yellow: Number(kinds.includes('geel') || kinds.includes('geel-rood')),
})

export type IncidentKind = 'strafschop-gemist' | 'strafschop-gestopt'

export type MatchRecord = {
  appearances: RecordAppearance[]
  cards: RecordCard[]
  /** Leave it out for a record that has no formations, such as one that is read from a text. */
  formations?: RecordFormations | undefined
  goals: RecordGoal[]
  incidents: RecordIncident[]
  /** Whether the side of the opponent is complete too. */
  opponentComplete: boolean
  /** Leave it out for a record that has no shoot-out, such as one that is read from a text. */
  shootout?: RecordShootoutKick[] | undefined
  status: RecordStatus
  substitutions: RecordSubstitution[]
}

/**
 * A player in the line-up or on the bench. `id` is any number that is different for each player
 * of the record, such as the id in the database; the events point to it. `shirtNumber` is empty
 * for a player without one, such as in the old line-ups: the rules skip it then.
 */
export type RecordAppearance = {
  captain: boolean
  id: number
  name: string
  ours: boolean
  shirtNumber: null | number
  starter: boolean
}

export type RecordCard = RecordOptionalTime & {
  appearanceId: number
  kind: CardKind
}

/**
 * The formations of the two teams, such as `4-3-3`, or empty when the record has none. They are
 * checked with `formationProblem`.
 */
export type RecordFormations = { opponent: null | string; ours: null | string }

/**
 * A goal. `ours` is the team that gets the goal, so an own goal has the team that benefits,
 * and its scorer is a player of the other team. `appearanceId` and `assistId` are empty for a
 * goal without a player in the record.
 */
export type RecordGoal = RecordOptionalTime & {
  appearanceId: null | number
  assistId: null | number
  ours: boolean
  ownGoal: boolean
  penalty: boolean
}

export type RecordIncident = RecordTime & {
  appearanceId: number
  kind: IncidentKind
}

/**
 * What the rules need to know of the match: whether it was played, its score, extra time and
 * the result of the shoot-out (both empty when there was none).
 */
export type RecordMatch = {
  extraTime: boolean
  goalsAgainst: null | number
  goalsFor: null | number
  /** Whether sc Heerenveen is the home club: a score names the home club first. */
  home: boolean
  penaltiesAgainst: null | number
  penaltiesFor: null | number
  status: string
}

/**
 * A moment that may be unknown: the minute of a goal, a card or a substitution can be empty,
 * such as in the old fansite. The added time is empty then too. Without the minute of a red or
 * yellow-red card or of a substitution, the minutes of the players in it are unknown
 * (`minutesPlayed`).
 */
export type RecordOptionalTime = {
  minute: null | number
  stoppageMinutes: null | number
}

/**
 * A kick in the penalty shoot-out. `round` counts from 1 for each team, `ours` is the team that
 * kicks, and `appearanceId` is the kicker, or empty for an opponent whose side is not complete.
 * A kick is not a goal.
 */
export type RecordShootoutKick = {
  appearanceId: null | number
  ours: boolean
  outcome: ShootoutOutcome
  round: number
}

export type RecordStatus = 'bezig' | 'klaar'

/** The players of a line-up. */
export const lineUpSize = 11

export type RecordSubstitution = RecordOptionalTime & {
  /** The player who comes on. */
  inId: number
  /** The player who goes off. */
  outId: number
}

/** A moment in the match: the minute on the clock and the minutes of added time after it. */
export type RecordTime = {
  minute: number
  stoppageMinutes: null | number
}

/** What came of a kick in the shoot-out: it went in, it missed, or the keeper stopped it. */
export type ShootoutOutcome = 'gestopt' | 'naast' | 'raak'

/**
 * The most minutes of added time, and the last minute of a match with and without extra time.
 */
export const recordLimits = { lastMinute: 90, lastMinuteWithExtraTime: 120, stoppageMinutes: 15 } as const

/** The usual formations, as the form offers them. A formation of another shape is "Anders". */
export const formationChoices = [
  '4-3-3',
  '4-4-2',
  '4-2-3-1',
  '3-5-2',
  '3-4-3',
  '4-1-4-1',
  '4-3-1-2',
  '4-4-1-1',
  '4-5-1',
  '5-3-2',
  '5-4-1',
  '3-4-2-1',
] as const

/**
 * The number of field players of a team, whom a formation divides: the goalkeeper is not one.
 */
export const fieldPlayers = 10

export type IssuePart = 'appearances' | 'cards' | 'goals' | 'incidents' | 'record' | 'shootout' | 'substitutions'

/** Where an issue is: the part of the record, and the row in that part (counted from 0). */
export type IssuePlace = { index?: number | undefined; part: IssuePart }

export type RecordCheck = {
  errors: RecordIssue[]
  warnings: RecordIssue[]
}

export type RecordIssue = {
  code: string
  message: string
  place: IssuePlace
  /**
   * True for an error in how the data hangs together, such as an event that points to a player
   * who is not in the record. A record that is `bezig` may have the other errors; it may not
   * have these, since it could not be read back.
   */
  structural: boolean
}

/**
 * Why a formation is not right, in a sentence for the editor, or `undefined` when it is right
 * (an empty formation is right: a record may have none). A formation is numbers of at least 1
 * with a hyphen between them, such as `4-1-2-1-2`, without spaces and without a hyphen at the
 * start or the end, and the numbers add up to ten: the field players, without the goalkeeper.
 */
export function formationProblem(value: string): string | undefined {
  if (value === '') {
    return undefined
  }

  if (/\s/u.test(value)) {
    return 'Schrijf de formatie zonder spaties, zoals 4-3-3.'
  }

  if (!/^[\d-]+$/u.test(value)) {
    return 'Een formatie bestaat uit getallen met een koppelteken ertussen, zoals 4-3-3.'
  }

  if (value.startsWith('-') || value.endsWith('-') || value.includes('--')) {
    return 'Zet één koppelteken tussen de getallen, en geen koppelteken aan het begin of einde, zoals 4-3-3.'
  }

  const numbers = value.split('-')

  if (numbers.some((number) => !/^[1-9]\d*$/u.test(number))) {
    return 'Elk getal van een formatie is minstens 1 en begint niet met een nul.'
  }

  const total = numbers.reduce((sum, number) => sum + Number(number), 0)

  return total === fieldPlayers
    ? undefined
    : `De getallen van de formatie tellen op tot ${total}, en het moeten er ${fieldPlayers} zijn: de veldspelers zonder de keeper.`
}

/** The team of the players, in the sentences. */
const sideName = (ours: boolean) => (ours ? 'sc Heerenveen' : 'de tegenstander')

/** The score at half-time, from the side of sc Heerenveen. */
export type HalfTimeScore = { against: number; for: number }

/** The players of a team and what happens to them, as `squadAt` reads it. */
export type Squad<Id> = {
  /** The players who start on the bench: the ones a substitution can bring on. */
  bench: readonly Id[]
  /** The red and yellow-red cards with a minute, by their place on the clock. */
  cards: readonly { at: number; player: Id }[]
  starters: readonly Id[]
  /** The substitutions in list order, with their place on the clock (`Infinity` without). */
  substitutions: readonly { at: number; in?: Id | undefined; out?: Id | undefined }[]
}

/**
 * Where each player stands on the clock: `on` is the moment he comes on (0 for the line-up,
 * `undefined` when he never does) and `off` the moment he goes off or is sent off (`undefined`
 * when he does not). `onMinute` and `offMinute` are the same moments as a minute on the clock,
 * without the added time and with a substitution just after a break counted at the break
 * (`countedSubstitutionMinute`), which is what `minutesPlayed` counts. A moment whose minute we
 * don't know is `Infinity` on the clock and `null` as a minute. The rules and `minutesPlayed`
 * both read it.
 */
type Presence = {
  off: number | undefined
  offMinute: null | number | undefined
  on: number | undefined
  onMinute: null | number | undefined
}

/**
 * The errors that keep a record from being stored with this status. A record that is `klaar`
 * may have none. A record that is `bezig` may have errors, so a person can fill it in over
 * several sessions; it may not have the structural ones, since the data would not hang
 * together.
 */
export function blockingIssues(record: MatchRecord, match: RecordMatch): RecordIssue[] {
  const { errors } = checkMatchRecord(record, match)

  return record.status === 'klaar' ? errors : errors.filter((issue) => issue.structural)
}

/**
 * The errors and the warnings of a record, given the match it belongs to. It reads the record
 * only: the caller decides what to do with the result (see `blockingIssues`).
 *
 * Errors: a side that is complete has eleven players in the line-up, shirt numbers that differ
 * within a side and at most one captain; a substitution takes off a player who is on the pitch
 * and brings on one from the bench who did not play yet, and nobody comes on or goes off twice;
 * a card goes to a player on the pitch or on the bench, a player who was sent off gets no more,
 * and a yellow-red card follows exactly one yellow card; whoever scores, gives an assist or
 * misses a penalty is on the pitch; an own goal is of a player of the other team; an assist is
 * of another player of the team of the scorer, and not with a penalty or an own goal; every
 * minute is in the match; the goals of a side add up to the score; and only a played match has
 * a record that is `klaar` (a match that is still being played, `scheduled`, has a record that
 * is `bezig`, and the goals of the record give the score until the match has a result). Our own
 * side is always complete; the side of the opponent is when `opponentComplete` is true, and
 * then every goal has its scorer too.
 *
 * The shoot-out is optional, and checked against the result of the series of the match: it
 * needs that result, the kicks that went in add up to it for each team, the rounds of a team
 * run from 1 without a gap, the teams differ by at most one kick, a player kicks once and is of
 * the team he kicks for, and a complete side names every kicker.
 *
 * Warnings (they do not keep a record from being `klaar`): more than five substitutions of one
 * team in regular time, a complete side with fewer than five players on the bench, and a kicker
 * who was not on the pitch at the end of the match.
 */
export function checkMatchRecord(record: MatchRecord, match: RecordMatch): RecordCheck {
  const issues: RecordIssue[] = []
  const warnings: RecordIssue[] = []
  const byId = new Map<number, RecordAppearance>()

  if (match.status === 'scheduled') {
    // A match that is still being played has a record that stays `bezig` until it is over.
    if (record.status === 'klaar') {
      issues.push({
        code: 'match-not-finished',
        message: 'De wedstrijd is nog niet afgelopen. Zet de gegevens op klaar zodra de wedstrijd is afgelopen.',
        place: { part: 'record' },
        structural: false,
      })
    }
  } else if (match.status !== 'played') {
    issues.push({
      code: 'match-not-played',
      message: 'Alleen een gespeelde wedstrijd heeft wedstrijdgegevens.',
      place: { part: 'record' },
      structural: false,
    })
  }

  for (const [side, value] of [
    ['sc Heerenveen', record.formations?.ours],
    ['de tegenstander', record.formations?.opponent],
  ] as const) {
    const problem = value === null || value === undefined ? undefined : formationProblem(value)

    if (problem !== undefined) {
      issues.push({
        code: 'formation-invalid',
        message: `De formatie van ${side}: ${problem}`,
        place: { part: 'record' },
        structural: false,
      })
    }
  }

  // The players: the pointers of the events need them first.
  record.appearances.forEach((player, index) => {
    if (byId.has(player.id)) {
      issues.push({
        code: 'player-twice',
        message: `${player.name} staat twee keer in de gegevens.`,
        place: { index, part: 'appearances' },
        structural: true,
      })
    }

    byId.set(player.id, player)
  })

  const point = (id: null | number, place: IssuePlace, what: string) => {
    if (id === null) {
      return undefined
    }

    const found = byId.get(id)

    if (found === undefined) {
      issues.push({
        code: 'unknown-player',
        message: `${what} verwijst naar een speler die niet in de gegevens staat.`,
        place,
        structural: true,
      })
    }

    return found
  }

  const sides = [true, false] as const

  for (const ours of sides) {
    const team = record.appearances.filter((player) => player.ours === ours)
    const complete = ours || record.opponentComplete

    // A shirt number is of one player in a team. A player without one has nothing to check, and
    // several players of a team may be without.
    const seen = new Map<number, RecordAppearance>()

    for (const player of team) {
      const index = record.appearances.indexOf(player)

      if (player.shirtNumber === null) {
        continue
      }

      if (!between(player.shirtNumber, 1, 99)) {
        issues.push({
          code: 'shirt-number-out-of-range',
          message: `Rugnummer ${player.shirtNumber} van ${player.name} bestaat niet. Het ligt tussen 1 en 99.`,
          place: { index, part: 'appearances' },
          structural: false,
        })
      }

      const other = seen.get(player.shirtNumber)

      if (other !== undefined) {
        issues.push({
          code: 'shirt-number-twice',
          message: `Rugnummer ${player.shirtNumber} staat twee keer bij ${sideName(ours)}: ${other.name} en ${player.name}.`,
          place: { index, part: 'appearances' },
          structural: false,
        })
      }

      seen.set(player.shirtNumber, player)
    }

    const captains = team.filter((player) => player.captain)
    const extraCaptain = captains[1]

    if (captains.length > 1) {
      issues.push({
        code: 'captain-twice',
        message: `${sideName(ours)} heeft ${captains.length} aanvoerders: ${captains.map((player) => player.name).join(' en ')}. Het mag er één zijn.`,
        place: {
          index: extraCaptain === undefined ? undefined : record.appearances.indexOf(extraCaptain),
          part: 'appearances',
        },
        structural: false,
      })
    }

    if (complete) {
      const starters = team.filter((player) => player.starter).length
      const bench = team.length - starters

      if (starters !== lineUpSize) {
        issues.push({
          code: 'lineup-size',
          message: `De opstelling van ${sideName(ours)} heeft ${starters} spelers en moet er precies ${lineUpSize} hebben.`,
          place: { part: 'appearances' },
          structural: false,
        })
      }

      if (bench < 5) {
        warnings.push({
          code: 'short-bench',
          message: `De bank van ${sideName(ours)} heeft ${bench} ${bench === 1 ? 'speler' : 'spelers'}. Meestal zijn het er minstens 5.`,
          place: { part: 'appearances' },
          structural: false,
        })
      }
    }

    // A substitution without a minute could be one of extra time, so it isn't counted.
    const regular = record.substitutions.filter(
      (substitution) =>
        byId.get(substitution.outId)?.ours === ours &&
        hasMinute(substitution) &&
        substitution.minute <= recordLimits.lastMinute,
    ).length

    if (regular > 5) {
      warnings.push({
        code: 'many-substitutions',
        message: `${sideName(ours)} wisselt ${regular} keer in de reguliere tijd. Meestal zijn het er hoogstens 5.`,
        place: { part: 'substitutions' },
        structural: false,
      })
    }
  }

  // The substitutions, with the order of the clock.
  record.substitutions.forEach((substitution, index) => {
    const place = { index, part: 'substitutions' } as const

    point(substitution.outId, place, 'De wissel')
    point(substitution.inId, place, 'De wissel')

    if (substitution.outId === substitution.inId) {
      issues.push({
        code: 'substitution-same-player',
        message: 'Een speler kan niet voor zichzelf komen.',
        place,
        structural: true,
      })
    }

    checkTime(substitution, match.extraTime, place, issues)
  })

  const presence = play(record, issues)

  // The cards.
  record.cards.forEach((card, index) => {
    const place = { index, part: 'cards' } as const
    const player = point(card.appearanceId, place, 'De kaart')

    checkTime(card, match.extraTime, place, issues)

    if (player === undefined) {
      return
    }

    if (hasMinute(card) && !canBeCarded(presence.get(player.id), card)) {
      issues.push({
        code: 'card-after-leaving',
        message: `${player.name} krijgt een kaart in minuut ${formatRecordTime(card)}, maar is dan al van het veld.`,
        place,
        structural: false,
      })
    }

    const yellows = record.cards.filter((other) => other.appearanceId === player.id && other.kind === 'geel')

    if (card.kind === 'geel' && yellows.indexOf(card) > 0) {
      issues.push({
        code: 'second-yellow-is-yellow-red',
        message: `${player.name} krijgt een tweede gele kaart. Dat is een geel-rode kaart.`,
        place,
        structural: false,
      })
    }

    if (card.kind === 'geel-rood') {
      // A yellow card without a minute counts as earlier: the second one comes after it.
      const earlier = yellows.filter((yellow) => !hasMinute(yellow) || !hasMinute(card) || clock(yellow) <= clock(card))

      if (yellows.length !== 1 || earlier.length !== 1) {
        issues.push({
          code: 'yellow-red-needs-one-yellow',
          message: `${player.name} krijgt geel-rood zonder precies één gele kaart eerder.`,
          place,
          structural: false,
        })
      }
    }
  })

  // The missed penalties.
  record.incidents.forEach((incident, index) => {
    const place = { index, part: 'incidents' } as const
    const player = point(incident.appearanceId, place, 'De strafschop')

    checkTime(incident, match.extraTime, place, issues)

    if (player !== undefined && !onPitchAt(presence.get(player.id), incident)) {
      issues.push({
        code: 'incident-not-on-pitch',
        message: `${player.name} neemt een strafschop in minuut ${formatRecordTime(incident)}, maar staat dan niet op het veld.`,
        place,
        structural: false,
      })
    }
  })

  // The goals.
  record.goals.forEach((goal, index) => {
    const place = { index, part: 'goals' } as const
    const scorer = point(goal.appearanceId, place, 'Het doelpunt')
    const assist = point(goal.assistId, place, 'De assist')

    checkTime(goal, match.extraTime, place, issues)

    const scorerSide = goal.ownGoal ? !goal.ours : goal.ours

    if (goal.appearanceId === null && (scorerSide || record.opponentComplete)) {
      issues.push({
        code: 'goal-without-player',
        message: `Het doelpunt${hasMinute(goal) ? ` in minuut ${formatRecordTime(goal)}` : ''} heeft geen speler die scoorde.`,
        place,
        structural: false,
      })
    }

    if (scorer !== undefined) {
      if (scorer.ours !== scorerSide) {
        issues.push({
          code: goal.ownGoal ? 'own-goal-by-own-team' : 'goal-by-other-team',
          message: goal.ownGoal
            ? `${scorer.name} maakt een eigen doelpunt, maar is van ${sideName(goal.ours)}, het team dat het doelpunt krijgt.`
            : `${scorer.name} is van ${sideName(scorer.ours)}, maar het doelpunt is van ${sideName(goal.ours)}.`,
          place,
          structural: false,
        })
      } else if (hasMinute(goal) && !onPitchAt(presence.get(scorer.id), goal)) {
        issues.push({
          code: 'scorer-not-on-pitch',
          message: `${scorer.name} scoort in minuut ${formatRecordTime(goal)}, maar staat dan niet op het veld.`,
          place,
          structural: false,
        })
      }
    }

    if (goal.assistId !== null && (goal.penalty || goal.ownGoal)) {
      issues.push({
        code: 'assist-with-penalty-or-own-goal',
        message: `Een ${goal.penalty ? 'strafschop' : 'eigen doelpunt'} heeft geen assist.`,
        place,
        structural: false,
      })
    }

    if (assist !== undefined) {
      if (goal.assistId === goal.appearanceId) {
        issues.push({
          code: 'assist-by-scorer',
          message: `${assist.name} geeft de assist op zijn eigen doelpunt.`,
          place,
          structural: false,
        })
      } else if (scorer !== undefined && assist.ours !== scorer.ours) {
        issues.push({
          code: 'assist-by-other-team',
          message: `${assist.name} geeft een assist aan ${scorer.name}, maar is van het andere team.`,
          place,
          structural: false,
        })
      } else if (hasMinute(goal) && !onPitchAt(presence.get(assist.id), goal)) {
        issues.push({
          code: 'assist-not-on-pitch',
          message: `${assist.name} geeft een assist in minuut ${formatRecordTime(goal)}, maar staat dan niet op het veld.`,
          place,
          structural: false,
        })
      }
    }
  })

  checkShootout(record, match, byId, presence, issues, warnings)

  // The goals add up to the score, as the form of the match checks too.
  if (match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null) {
    const ours = record.goals.filter((goal) => goal.ours).length
    const theirs = record.goals.length - ours

    if (ours !== match.goalsFor || theirs !== match.goalsAgainst) {
      const goalsGive = homeFirst(match.home, ours, theirs).join('–')
      const result = homeFirst(match.home, match.goalsFor, match.goalsAgainst).join('–')

      issues.push({
        code: 'goals-differ-from-score',
        message: `De doelpunten geven ${goalsGive} en de uitslag is ${result}. Pas de doelpunten of de uitslag aan.`,
        place: { part: 'goals' },
        structural: false,
      })
    }
  }

  return { errors: issues, warnings }
}

/**
 * The minute a substitution counts as for the minutes played. A source writes a substitution at
 * a break as the first minute of the next part, so 46 counts as 45, and in extra time 91 as 90
 * and 106 as 105. Every other minute counts as it is. The record keeps the minute as typed, and
 * a red card counts on that minute.
 */
export function countedSubstitutionMinute(minute: number): number
export function countedSubstitutionMinute(minute: null | number): null | number
export function countedSubstitutionMinute(minute: null | number) {
  return minute === 46 || minute === 91 || minute === 106 ? minute - 1 : minute
}

/** The clock of a moment as a sentence part: `45+2` or `67`. */
export function formatRecordTime(time: RecordTime) {
  return time.stoppageMinutes === null ? String(time.minute) : `${time.minute}+${time.stoppageMinutes}`
}

/**
 * The score at half-time of the regular playing time, worked out from the goals of a finished
 * record: the goals up to and including minute 45, with the added time of the first half
 * (45+2 counts, 46 doesn't). An own goal counts for the team that benefits, which `ours`
 * already says. Goals in the second half and in extra time stay out.
 *
 * It is empty (`null`) when the half-time score can't be known: the record isn't finished, or a
 * goal has no minute, as in the records of the old fansite.
 */
export function halfTimeScore(record: Pick<MatchRecord, 'goals' | 'status'>): HalfTimeScore | null {
  if (record.status !== 'klaar' || record.goals.some((goal) => goal.minute === null)) {
    return null
  }

  const score = { against: 0, for: 0 }

  for (const goal of record.goals) {
    if (goal.minute !== null && goal.minute <= 45) {
      score[goal.ours ? 'for' : 'against'] += 1
    }
  }

  return score
}

/**
 * The minutes a player played, in whole minutes on the clock. A player in the line-up who is
 * not substituted or sent off plays 90 minutes (120 with extra time). Whoever comes on or goes
 * off counts from or to the minute on the clock, and added time counts as the last minute of
 * the half: 45+2 is 45, and 90+3 is 90. A substitution in minute 46, 91 or 106 counts as one at
 * the break before it (`countedSubstitutionMinute`), so both players of a substitution at half
 * time get 45 minutes; a red card counts on its own minute. Whoever comes on in the added time
 * of the second half gets at least 1 minute. Whoever stayed on the bench played 0 minutes and
 * does not count as an appearance (`playedMatch`).
 *
 * The minutes follow from the substitutions and the red and yellow-red cards, so they never
 * differ from what happened. A player who is not in the record has none.
 *
 * It is `undefined` when we don't know them: the player came on, went off or was sent off at a
 * minute we don't know. Nothing is made up then, so a total leaves the match out. The other
 * players keep their minutes.
 */
export function minutesPlayed(
  record: MatchRecord,
  match: Pick<RecordMatch, 'extraTime'>,
  appearanceId: number,
): number | undefined {
  const presence = play(record, [])
  const found = presence.get(appearanceId)

  if (found === undefined || found.onMinute === undefined) {
    return 0
  }

  if (found.onMinute === null || found.offMinute === null) {
    return undefined
  }

  const minutes = (found.offMinute ?? lastMinuteOf(match)) - found.onMinute

  // Somebody who came on at the end is in the record as an appearance, so he has played a
  // minute.
  return found.on === 0 ? minutes : Math.max(1, minutes)
}

/** Whether a player played in the match: he was in the line-up or came on. */
export function playedMatch(record: MatchRecord, appearanceId: number) {
  const presence = play(record, [])

  return presence.get(appearanceId)?.on !== undefined
}

/**
 * The minutes a player played, or `undefined` while the record is not `klaar` and for a player
 * whose minutes we don't know. The minutes are those of `minutesPlayed`, with its rule for a
 * substitution just after a break. A game or a rating asks `recordFinished` first.
 */
export function playerMinutes(record: MatchRecord, match: Pick<RecordMatch, 'extraTime'>, appearanceId: number) {
  return record.status === 'klaar' ? minutesPlayed(record, match, appearanceId) : undefined
}

/**
 * Whether the record is finished for what needs the minutes of its players, such as a game or a
 * rating: its status is `klaar` (the admin only keeps that status for a record without an error
 * of the rules), and every substitution and every red or yellow-red card has its minute. A
 * game or a rating waits for such a record.
 */
export function recordFinished(record: Pick<MatchRecord, 'cards' | 'status' | 'substitutions'>) {
  return (
    record.status === 'klaar' &&
    record.cards.every((card) => card.kind === 'geel' || card.minute !== null) &&
    record.substitutions.every((substitution) => substitution.minute !== null)
  )
}

/**
 * Who is on the pitch and who is on the bench for the substitution at `index` of the list (a
 * new one when `index` is left out), at a place on the clock (`Infinity` for a minute that is
 * not known yet: everything entered counts). This is the one rule behind the lists of the forms
 * and the check of the server. The pitch holds the starters, plus who comes on in another
 * substitution before that moment, minus who goes off in one and who has a red or a yellow-red
 * card by then. The bench holds who starts there, minus who comes on in any other substitution
 * and who was sent off before. A tie in the clock goes in the order of the lists, with the
 * substitutions before the cards.
 */
export function squadAt<Id>(squad: Squad<Id>, moment: { at: number; index?: number }) {
  const index = moment.index ?? squad.substitutions.length
  type Step = { at: number; card: boolean; in?: Id | undefined; order: number; player?: Id | undefined }
  const steps: Step[] = [
    ...squad.substitutions.flatMap((substitution, order) =>
      order === index
        ? []
        : [{ at: substitution.at, card: false, in: substitution.in, order, player: substitution.out }],
    ),
    ...squad.cards.map((card, order) => ({ at: card.at, card: true, order, player: card.player })),
  ]
    .filter((step) => (step.at === moment.at ? !step.card && step.order < index : step.at < moment.at))
    .toSorted((a, b) => a.at - b.at || Number(a.card) - Number(b.card) || a.order - b.order)
  const onPitch = new Set(squad.starters)
  const sentOff = new Set<Id>()
  const gone = new Set<Id>()

  for (const step of steps) {
    if (step.player !== undefined) {
      onPitch.delete(step.player)
      gone.add(step.player)
    }
    if (step.card && step.player !== undefined) {
      sentOff.add(step.player)
    }
    if (step.in !== undefined) {
      onPitch.add(step.in)
    }
  }

  // A substitution without a minute can be before this moment, so who came on in it may be on
  // the pitch, and who went off in it may still be.
  for (const [order, other] of squad.substitutions.entries()) {
    if (order !== index && other.at === Infinity && other.in !== undefined && !gone.has(other.in)) {
      onPitch.add(other.in)
    }
  }

  const comingOn = new Set<Id>()

  for (const [order, other] of squad.substitutions.entries()) {
    if (order !== index && other.in !== undefined) {
      comingOn.add(other.in)
    }
  }

  return {
    bench: new Set(squad.bench.filter((player) => !comingOn.has(player) && !sentOff.has(player))),
    onPitch,
    sentOff,
  }
}

/** Whether a number is a whole number between two numbers, both included. */
function between(value: number, low: number, high: number) {
  return Number.isInteger(value) && value >= low && value <= high
}

/**
 * Whether a player can still be given a card: he is on the pitch or on the bench, so he has not
 * gone off or been sent off before the card.
 */
function canBeCarded(presence: Presence | undefined, time: RecordTime) {
  return presence !== undefined && (presence.off === undefined || clock(time) <= presence.off)
}

/**
 * Checks the kicks of the shoot-out. A record without kicks has nothing to check: the result of
 * the series of the match may stand alone.
 */
function checkShootout(
  record: MatchRecord,
  match: RecordMatch,
  byId: Map<number, RecordAppearance>,
  presence: Map<number, Presence>,
  issues: RecordIssue[],
  warnings: RecordIssue[],
) {
  const kicks = record.shootout ?? []

  if (kicks.length === 0) {
    return
  }

  const place = { part: 'shootout' } as const
  const taken = new Set<number>()

  kicks.forEach((kick, index) => {
    const kickPlace = { index, part: 'shootout' } as const
    const kicker = kick.appearanceId === null ? undefined : byId.get(kick.appearanceId)

    if (kick.appearanceId !== null && kicker === undefined) {
      issues.push({
        code: 'unknown-player',
        message: `Het schot in ronde ${kick.round} van ${sideName(kick.ours)} verwijst naar een speler die niet in de gegevens staat.`,
        place: kickPlace,
        structural: true,
      })

      return
    }

    if (kicker === undefined) {
      if (kick.ours || record.opponentComplete) {
        issues.push({
          code: 'shootout-kick-without-player',
          message: `Het schot in ronde ${kick.round} van ${sideName(kick.ours)} heeft geen speler die schoot.`,
          place: kickPlace,
          structural: false,
        })
      }

      return
    }

    if (kicker.ours !== kick.ours) {
      issues.push({
        code: 'shootout-player-other-team',
        message: `${kicker.name} is van ${sideName(kicker.ours)}, maar het schot in ronde ${kick.round} is van ${sideName(kick.ours)}.`,
        place: kickPlace,
        structural: false,
      })
    }

    if (taken.has(kicker.id)) {
      issues.push({
        code: 'shootout-player-twice',
        message: `${kicker.name} schiet twee keer in de strafschoppenserie.`,
        place: kickPlace,
        structural: false,
      })
    }

    taken.add(kicker.id)

    const found = presence.get(kicker.id)

    if (found === undefined || found.on === undefined || found.off !== undefined) {
      warnings.push({
        code: 'shootout-player-not-on-pitch',
        message: `${kicker.name} schiet in de strafschoppenserie, maar stond aan het einde van de wedstrijd niet op het veld.`,
        place: kickPlace,
        structural: false,
      })
    }
  })

  if (match.penaltiesFor === null || match.penaltiesAgainst === null) {
    issues.push({
      code: 'shootout-without-score',
      message:
        'De gegevens hebben een strafschoppenserie, maar de wedstrijd heeft geen uitslag van de serie. Vul die uitslag in bij de wedstrijd.',
      place,
      structural: false,
    })
  }

  const counts = { ours: 0, theirs: 0 }

  for (const ours of [true, false]) {
    const own = kicks.filter((kick) => kick.ours === ours)
    const rounds = own.map((kick) => kick.round).toSorted((a, b) => a - b)

    if (rounds.some((round, index) => round !== index + 1)) {
      issues.push({
        code: 'shootout-rounds-not-in-order',
        message: `De rondes van ${sideName(ours)} in de strafschoppenserie beginnen niet bij 1, slaan een ronde over of hebben een ronde dubbel. Het moeten er ${rounds.length} zijn, genummerd van 1 tot en met ${rounds.length}.`,
        place,
        structural: false,
      })
    }

    counts[ours ? 'ours' : 'theirs'] = own.length

    const hits = own.filter((kick) => kick.outcome === 'raak').length
    const result = ours ? match.penaltiesFor : match.penaltiesAgainst

    if (result !== null && hits !== result) {
      issues.push({
        code: 'shootout-differs-from-score',
        message: `De schoten van ${sideName(ours)} geven ${hits} raak en de uitslag van de serie is ${homeFirst(match.home, match.penaltiesFor, match.penaltiesAgainst).join('–')}. Pas de schoten of de uitslag aan.`,
        place,
        structural: false,
      })
    }
  }

  if (Math.abs(counts.ours - counts.theirs) > 1) {
    issues.push({
      code: 'shootout-teams-differ',
      message: `sc Heerenveen heeft ${counts.ours} ${counts.ours === 1 ? 'schot' : 'schoten'} en de tegenstander ${counts.theirs}. Het verschil is hoogstens één schot.`,
      place,
      structural: false,
    })
  }
}

/**
 * Checks the minute and the added time of an event, and adds an issue for each that is wrong.
 */
function checkTime(time: RecordOptionalTime, extraTime: boolean, place: IssuePlace, issues: RecordIssue[]) {
  const last = extraTime ? recordLimits.lastMinuteWithExtraTime : recordLimits.lastMinute

  // An unknown minute has nothing to check, and no added time to go with it.
  if (time.minute === null) {
    if (time.stoppageMinutes !== null) {
      issues.push({
        code: 'stoppage-without-minute',
        message: 'Blessuretijd hoort bij een minuut. Vul de minuut in of laat de blessuretijd leeg.',
        place,
        structural: false,
      })
    }

    return
  }

  if (!between(time.minute, 1, last)) {
    issues.push({
      code: 'minute-out-of-range',
      message: `Minuut ${time.minute} bestaat niet in deze wedstrijd. Een minuut ligt ${extraTime ? 'tussen 1 en 120' : 'tussen 1 en 90, of tussen 91 en 120 als de wedstrijd een verlenging had'}.`,
      place,
      structural: false,
    })

    return
  }

  if (time.stoppageMinutes === null) {
    return
  }

  const endsAHalf =
    time.minute === 45 || time.minute === 90 || (extraTime && (time.minute === 105 || time.minute === 120))

  if (!between(time.stoppageMinutes, 1, recordLimits.stoppageMinutes)) {
    issues.push({
      code: 'stoppage-out-of-range',
      message: `Blessuretijd van ${time.stoppageMinutes} minuten bestaat niet. Het zijn 1 tot en met ${recordLimits.stoppageMinutes} minuten.`,
      place,
      structural: false,
    })
  } else if (!endsAHalf) {
    issues.push({
      code: 'stoppage-in-the-middle-of-a-half',
      message: `Blessuretijd hoort bij het einde van een helft, na minuut 45 of 90${extraTime ? ' (of 105 of 120)' : ''}, niet na minuut ${time.minute}.`,
      place,
      structural: false,
    })
  }
}

/**
 * A position on the clock that can be compared: added time of a half comes before the next
 * half.
 */
function clock(time: RecordTime) {
  return time.minute + (time.stoppageMinutes ?? 0) / 100
}

/** The clock of a moment that may be unknown: that comes after every known one. */
function clockOf(time: RecordOptionalTime) {
  return hasMinute(time) ? clock(time) : Infinity
}

/** Whether the minute of an event is known, so the rules that need the clock can read it. */
function hasMinute<T extends RecordOptionalTime>(time: T): time is RecordTime & T {
  return time.minute !== null
}

/** How long a match lasts: 90 minutes, or 120 with extra time. */
function lastMinuteOf(match: Pick<RecordMatch, 'extraTime'>) {
  return match.extraTime ? recordLimits.lastMinuteWithExtraTime : recordLimits.lastMinute
}

/**
 * Whether the player is on the pitch at a moment: he has come on by then (the line-up has) and
 * has not gone off before. A tie in the clock is allowed, since the record does not say what
 * came first within a minute.
 */
function onPitchAt(presence: Presence | undefined, time: RecordTime) {
  if (presence === undefined || presence.on === undefined) {
    return false
  }

  const at = clock(time)

  // A moment we don't know keeps nobody off the pitch.
  return (presence.onMinute === null || presence.on <= at) && (presence.off === undefined || at <= presence.off)
}

/**
 * Plays the substitutions and the red cards in the order of the clock, and returns where each
 * player stands, and the issues of the play itself (a substitution of a player who is not on
 * the pitch, a player who comes on or goes off twice). A tie in the clock goes in the order of
 * the lists, the substitutions first.
 */
function play(record: MatchRecord, issues: RecordIssue[]) {
  const presence = new Map<number, Presence>(
    record.appearances.map((player) => [
      player.id,
      {
        off: undefined,
        offMinute: undefined,
        on: player.starter ? 0 : undefined,
        onMinute: player.starter ? 0 : undefined,
      },
    ]),
  )
  const byId = new Map(record.appearances.map((player) => [player.id, player]))
  const squad: Squad<number> = {
    bench: record.appearances.filter((player) => !player.starter).map((player) => player.id),
    cards: record.cards.flatMap((card) =>
      card.kind !== 'geel' && hasMinute(card) ? [{ at: clock(card), player: card.appearanceId }] : [],
    ),
    starters: record.appearances.filter((player) => player.starter).map((player) => player.id),
    substitutions: record.substitutions.map((substitution) => ({
      at: clockOf(substitution),
      in: substitution.inId,
      out: substitution.outId,
    })),
  }
  const wentOn = new Set<number>()
  const wentOff = new Set<number>()

  const steps = [
    ...record.substitutions.map((substitution, index) => ({ index, substitution, time: substitution })),
    ...record.cards
      .filter((card) => card.kind !== 'geel')
      .map((card) => ({ card, index: record.cards.indexOf(card), time: card })),
  ].toSorted((a, b) => {
    // A tie in the clock: the substitutions first. The moments without a minute come last, in
    // the order of the lists: `Infinity - Infinity` is `NaN`, which counts as a tie.
    const kind = (step: object) => ('substitution' in step ? 0 : 1)

    return clockOf(a.time) - clockOf(b.time) || kind(a) - kind(b)
  })

  for (const step of steps) {
    if ('card' in step) {
      const found = presence.get(step.card.appearanceId)

      if (found !== undefined && found.off === undefined) {
        found.off = clockOf(step.time)
        found.offMinute = step.time.minute
      }

      continue
    }

    const { inId, outId } = step.substitution
    // The same rule the lists of the forms use: who is on the pitch at this minute. Without a
    // minute we can't tell whether a card came before, so no card counts.
    const known = hasMinute(step.time)
    const { onPitch, sentOff } = squadAt(known ? squad : { ...squad, cards: [] }, {
      at: clockOf(step.time),
      index: step.index,
    })
    const when = hasMinute(step.time) ? ` in minuut ${formatRecordTime(step.time)}` : ''
    const place = { index: step.index, part: 'substitutions' } as const
    const outPlayer = byId.get(outId)
    const inPlayer = byId.get(inId)

    if (outPlayer === undefined || inPlayer === undefined) {
      continue
    }

    if (wentOff.has(outId)) {
      issues.push({
        code: 'substitution-out-twice',
        message: `${outPlayer.name} gaat twee keer eruit.`,
        place,
        structural: false,
      })
    } else if (!onPitch.has(outId)) {
      issues.push({
        code: 'substitution-out-not-on-pitch',
        message: `${outPlayer.name} gaat eruit${when}, maar staat dan niet op het veld.`,
        place,
        structural: false,
      })
    }

    if (wentOn.has(inId)) {
      issues.push({
        code: 'substitution-in-twice',
        message: `${inPlayer.name} komt twee keer binnen.`,
        place,
        structural: false,
      })
    } else if (inPlayer.starter || sentOff.has(inId)) {
      issues.push({
        code: 'substitution-in-not-on-bench',
        message: `${inPlayer.name} komt binnen${when}, maar zat niet op de bank.`,
        place,
        structural: false,
      })
    } else if (inPlayer.ours !== outPlayer.ours) {
      issues.push({
        code: 'substitution-two-teams',
        message: `${outPlayer.name} en ${inPlayer.name} zijn van verschillende teams.`,
        place,
        structural: true,
      })
    }

    wentOn.add(inId)
    wentOff.add(outId)

    const out = presence.get(outId)
    const entering = presence.get(inId)

    // A substitution without a minute also counts after a card: the card can be one he got on
    // the bench, so its minute says nothing about how long he played.
    if (out !== undefined && (out.off === undefined || !known)) {
      out.off = clockOf(step.time)
      out.offMinute = countedSubstitutionMinute(step.time.minute)
    }

    if (entering !== undefined && entering.on === undefined) {
      entering.on = clockOf(step.time)
      entering.onMinute = countedSubstitutionMinute(step.time.minute)
    }
  }

  return presence
}
