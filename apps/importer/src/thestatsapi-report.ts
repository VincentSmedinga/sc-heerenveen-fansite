// The match report of one match of the files of TheStatsAPI (#2174): the players of both
// teams, the substitutions, the cards, the missed penalties, the links from our goals and the
// assist. It is pure: it reads no database, so the tests can cover every rule. Nothing is
// guessed: what does not fit is left out, and each thing left out keeps the report `bezig`.
import type { CardKind, IncidentKind, MatchReport, ReportMatch } from '@fansite/shared/match-report'

import { checkMatchReport, formationProblem } from '@fansite/shared/match-report'
import { nameKey } from '@fansite/shared/player-name'

import type { StatsApiEvent, StatsApiMatchFiles, StatsApiPlayerStats, StatsApiTeamSheet } from './thestatsapi-files.ts'

/** The last minute the database accepts, and the minutes after which added time can follow. */
const lastMinute = 120
const lastStoppageMinutes = 15
const halfEnds = new Set([45, 90, 105, 120])

export type DerivedStatsApiReport = {
  appearances: StatsApiAppearance[]
  /** The assists of each appearance, by its place. */
  assists: number[]
  cards: StatsApiCard[]
  formationOpponent: null | string
  formationOurs: null | string
  goals: StatsApiGoal[]
  incidents: StatsApiIncident[]
  /** What was left out, each a sentence for the log. */
  omitted: string[]
  opponentComplete: boolean
  substitutions: StatsApiSubstitution[]
  /** Our starters that got a place without a report of the editors (#2175). */
  unreported: string[]
}

export type GoalLink = {
  appearance: null | number
  assist: null | number
  /** True when only the third round (the first name, same minute) linked the goal (#2355). */
  byFirstName: boolean
  goalId: number
}

/** A player of ours, as his row in `players` of the season has him. */
export type OurPlayer = { id: number; name: string; shirtNumber: null | number }
export type StatsApiAppearance = {
  /** The name as the files write it, to match a goal whose scorer has no `player_id`. */
  fileName: string
  name: string
  ours: boolean
  playerId: null | number
  shirtNumber: null | number
  starter: boolean
}
/** A goal of the timeline with the scorer in `appearances`. `ours` is the team that gets it. */
export type StatsApiGoal = {
  appearance: number
  minute: number
  ours: boolean
  ownGoal: boolean
  stoppage: null | number
}

/** A goal as `match_goals` has it. */
export type StoredGoal = {
  id: number
  minute: null | number
  name: string
  ours: boolean
  ownGoal: boolean
  penalty: boolean
  /** The name of the person of the goal, when it has one, for the third round of the links. */
  personName: null | string
  playerId: null | number
  stoppageMinutes: null | number
}

/** An event of a report: `appearance` is the place of the player in `appearances`. */
type StatsApiCard = { appearance: number; kind: CardKind; minute: number; stoppage: null | number }

type StatsApiIncident = { appearance: number; kind: IncidentKind; minute: number; stoppage: null | number }

type StatsApiSubstitution = { in: number; minute: number; out: number; stoppage: null | number }

const cardKinds: Readonly<Record<string, CardKind>> = {
  red_card: 'rood',
  yellow_card: 'geel',
  yellow_red_card: 'geel-rood',
}

const incidentKinds: Readonly<Record<string, IncidentKind>> = {
  penalty_missed: 'strafschop-gemist',
  penalty_saved: 'strafschop-gestopt',
}

/**
 * Our sheet with the starters in a likely order (#2175), or as it is when nothing is arranged:
 * no `arrange`, a name that is not in the squad or twice in it, or not eleven starters. The
 * second is the names of the starters that no report of the editors knows.
 */
function arrangedSheet(
  sheet: StatsApiTeamSheet,
  stats: readonly StatsApiPlayerStats[],
  findOurs: (fileName: string) => OurPlayer | undefined,
  arrange: Parameters<typeof deriveStatsApiReport>[1]['arrange'],
): [StatsApiTeamSheet, string[]] {
  const found = sheet.starting_xi.map((one) => findOurs(one.name))
  const players = found.filter((one) => one !== undefined)

  if (
    arrange === undefined ||
    players.length !== found.length ||
    new Set(players.map((one) => one.id)).size !== players.length
  ) {
    return [sheet, []]
  }

  const starters = players.map((player, index) => ({
    player,
    position: stats.find((one) => one.player_id === sheet.starting_xi[index]!.id)?.position ?? undefined,
  }))
  const arranged = arrange(starters, sheet.formation ?? null)

  if (arranged === undefined) {
    return [sheet, []]
  }

  return [{ ...sheet, starting_xi: arranged.order.map((index) => sheet.starting_xi[index]!) }, arranged.unreported]
}

const goalTypes = new Set(['goal', 'own_goal', 'penalty_scored'])

/**
 * The report of a match. `home` says whether we played at home. `findOurs` gives our player of
 * a name of the files, or undefined when the squad has none; the names that have none are in
 * `unknown`, and the report must then not be stored.
 */
export function deriveStatsApiReport(
  { events, lineups, stats }: StatsApiMatchFiles,
  {
    arrange,
    findOurs,
    home,
  }: {
    /**
     * Puts our eleven starters in a likely order (#2175): gives the index of the starter for
     * each place, and the names that no report of the editors knows. Without it, or when it
     * gives undefined, they keep the order of the files.
     */
    arrange?:
      | ((
          starters: readonly { player: OurPlayer; position: string | undefined }[],
          formation: null | string,
        ) => undefined | { order: number[]; unreported: string[] })
      | undefined
    findOurs: (fileName: string) => OurPlayer | undefined
    home: boolean
  },
): { report: DerivedStatsApiReport; unknown: string[] } {
  const omitted: string[] = []
  const unknown: string[] = []
  const appearances: StatsApiAppearance[] = []
  /** The place of each player in `appearances`, by his id in the files. */
  const places = new Map<string, number>()
  const theirSheet = home ? lineups.away : lineups.home
  const [ourSheet, unreported] = arrangedSheet(home ? lineups.home : lineups.away, stats, findOurs, arrange)
  const usedPlayers = new Set<number>()
  const usedNumbers = new Set<number>()

  for (const sheet of home ? [ourSheet, theirSheet] : [theirSheet, ourSheet]) {
    const ours = sheet === ourSheet

    for (const [starter, list] of [
      [true, sheet.starting_xi],
      [false, sheet.substitutes],
    ] as const) {
      for (const { id, name } of list) {
        const player = ours ? findOurs(name) : undefined

        if (ours && (player === undefined || usedPlayers.has(player.id))) {
          unknown.push(name)
          continue
        }
        if (places.has(id)) {
          omitted.push(`${name} is twice in the line-ups, the second is left out`)
          continue
        }

        let shirtNumber = player?.shirtNumber ?? null

        if (player !== undefined) {
          usedPlayers.add(player.id)
        }
        if (shirtNumber !== null && usedNumbers.has(shirtNumber)) {
          omitted.push(
            `${player!.name} has shirt number ${shirtNumber}, which another player has too, so it is left empty`,
          )
          shirtNumber = null
        }
        if (shirtNumber !== null) {
          usedNumbers.add(shirtNumber)
        }

        places.set(id, appearances.length)
        appearances.push({
          fileName: name,
          name: player?.name ?? name,
          ours,
          playerId: player?.id ?? null,
          shirtNumber,
          starter,
        })
      }
    }
  }

  const statsOf = new Map(stats.map((one) => [one.player_id, one]))
  const assists = appearances.map(() => 0)

  for (const [id, place] of places) {
    assists[place] = statsOf.get(id)?.passing?.assists ?? 0
  }

  const cards: StatsApiCard[] = []
  const goals: StatsApiGoal[] = []
  const incidents: StatsApiIncident[] = []
  const substitutions: StatsApiSubstitution[] = []
  const cameOn = new Set<string>()
  const wentOff = new Set<string>()
  /** The players the timeline brings on, to check the pairs of the statistics against. */
  const timelineSubs = new Set<string>()

  for (const event of events) {
    const kind = cardKinds[event.type]
    const incident = incidentKinds[event.type]
    const goal = goalTypes.has(event.type)

    if (event.type !== 'substitution' && kind === undefined && incident === undefined && !goal) {
      continue
    }

    const id = event.player?.id
    const place = id === undefined ? undefined : places.get(id)
    const moment = momentOf(event)
    const what = `the ${event.type.replaceAll('_', ' ')} in minute ${event.minute}`

    if (event.type === 'substitution' && id !== undefined) {
      timelineSubs.add(id)
    }
    if (place === undefined || moment === undefined) {
      omitted.push(
        `${what} is left out: ${moment === undefined ? 'the minute can not be stored' : 'its player is not in the line-ups'}`,
      )
      continue
    }

    const player = appearances[place]!

    if (kind !== undefined) {
      if (cards.some((card) => card.appearance === place && card.kind === kind)) {
        omitted.push(`${what} for ${player.name} is left out: he has that card already`)
      } else {
        cards.push({ appearance: place, kind, ...moment })
      }
    } else if (incident !== undefined) {
      incidents.push({ appearance: place, kind: incident, ...moment })
    } else if (goal) {
      const ownGoal = event.type === 'own_goal'
      const scorerOurs = event.team?.id === ourSheet.id
      const known = scorerOurs || event.team?.id === theirSheet.id

      if (known) {
        goals.push({ appearance: place, ours: ownGoal ? !scorerOurs : scorerOurs, ownGoal, ...moment })
      }
    } else {
      // The timeline names who comes on, the statistics of the players who went off for him.
      const outId = statsOf.get(id!)?.general?.player_subbed_off
      const out = outId === null || outId === undefined ? undefined : places.get(outId)

      if (
        outId === null ||
        outId === undefined ||
        out === undefined ||
        statsOf.get(outId)?.general?.player_subbed_on !== id ||
        appearances[out]!.ours !== player.ours ||
        cameOn.has(id!) ||
        wentOff.has(outId)
      ) {
        omitted.push(`${what}, ${player.name} coming on, is left out: the two files do not agree on who went off`)
        continue
      }

      cameOn.add(id!)
      wentOff.add(outId)
      substitutions.push({ in: place, out, ...moment })
    }
  }

  for (const one of stats) {
    const comer = one.general?.player_subbed_on

    if (comer !== null && comer !== undefined && !timelineSubs.has(comer)) {
      omitted.push('a substitution of the statistics of the players is not in the timeline')
    }
  }

  const formation = (value: null | string | undefined) => {
    const text = value ?? null

    if (text === null || (formationProblem(text) === undefined && text !== '')) {
      return text
    }

    omitted.push(`the formation '${text}' is left out`)

    return null
  }

  return {
    report: {
      appearances,
      assists,
      cards,
      formationOpponent: formation(theirSheet.formation),
      formationOurs: formation(ourSheet.formation),
      goals,
      incidents,
      omitted,
      opponentComplete: appearances.filter((one) => !one.ours && one.starter).length === 11,
      substitutions,
      unreported,
    },
    unknown,
  }
}

/**
 * Whether the report is `klaar`: the rules of a report find no error, nothing was left out and
 * every goal has its player.
 * `reasons` say why not.
 */
export function judgeStatsApiReport(
  report: DerivedStatsApiReport,
  match: ReportMatch,
  goals: readonly StoredGoal[],
  links: readonly GoalLink[],
): { reasons: string[]; status: 'bezig' | 'klaar' } {
  const toCheck: MatchReport = {
    appearances: report.appearances.map((one, id) => ({
      captain: false,
      id,
      name: one.name,
      ours: one.ours,
      shirtNumber: one.shirtNumber,
      starter: one.starter,
    })),
    cards: report.cards.map((card) => ({
      appearanceId: card.appearance,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppage,
    })),
    formations: { opponent: report.formationOpponent, ours: report.formationOurs },
    goals: goals.map((goal, index) => ({
      appearanceId: links[index]?.appearance ?? null,
      assistId: links[index]?.assist ?? null,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      stoppageMinutes: goal.stoppageMinutes,
    })),
    incidents: report.incidents.map((incident) => ({
      appearanceId: incident.appearance,
      kind: incident.kind,
      minute: incident.minute,
      stoppageMinutes: incident.stoppage,
    })),
    opponentComplete: report.opponentComplete,
    status: 'klaar',
    substitutions: report.substitutions.map((one) => ({
      inId: one.in,
      minute: one.minute,
      outId: one.out,
      stoppageMinutes: one.stoppage,
    })),
  }
  const { errors } = checkMatchReport(toCheck, match)
  const reasons = [...report.omitted, ...[...new Set(errors.map((issue) => issue.code))].map((code) => `rule ${code}`)]

  if (links.some((link) => link.appearance === null)) {
    reasons.push('a goal does not fit the files')
  }

  return { reasons, status: reasons.length === 0 ? 'klaar' : 'bezig' }
}

/** How many minutes a goal of Wikipedia may differ from the goal of the files (#2338). */
export const goalMinuteTolerance = 3

/**
 * The links from the goals of the match to the players of the report, one for each stored goal
 * in order. A goal fits a goal of the timeline with the same team and scorer, in the same
 * minute or a few minutes away (`goalMinuteTolerance`); the goals in the same minute are linked
 * first, so a close goal never takes the place of an exact one. A goal of the opponent that
 * still does not fit gets a third round (#2355): the one goal of the files that no goal uses
 * yet, of the same team and in the same minute (added time too), whose scorer has the same
 * first name as the person of the goal. That is for a scorer whose surname the files write
 * differently. It never applies to an own goal, a goal of ours or a goal without a person.
 * A goal that does not fit stays without a player. The assist is linked only when it is
 * certain: the team scored one goal, and exactly one of its players has assists, one of them.
 */
export function linkStatsApiGoals(report: DerivedStatsApiReport, goals: readonly StoredGoal[]): GoalLink[] {
  const used = new Set<StatsApiGoal>()
  const links = goals.map((goal) => ({
    appearance: null as null | number,
    assist: null as null | number,
    byFirstName: false,
    goalId: goal.id,
  }))

  for (const tolerance of [0, goalMinuteTolerance]) {
    for (const [index, goal] of goals.entries()) {
      if (links[index]!.appearance !== null) {
        continue
      }

      const found = report.goals.find((one) => {
        const scorer = report.appearances[one.appearance]!

        return (
          !used.has(one) &&
          one.ours === goal.ours &&
          one.ownGoal === goal.ownGoal &&
          (tolerance === 0
            ? one.minute === goal.minute && (one.stoppage ?? 0) === (goal.stoppageMinutes ?? 0)
            : goal.minute !== null &&
              Math.abs(one.minute + (one.stoppage ?? 0) - (goal.minute + (goal.stoppageMinutes ?? 0))) <= tolerance) &&
          (goal.playerId !== null && scorer.playerId !== null
            ? goal.playerId === scorer.playerId
            : namesMatch(goal.name, scorer.name) || namesMatch(goal.name, scorer.fileName))
        )
      })

      if (found !== undefined) {
        used.add(found)
        links[index]!.appearance = found.appearance
      }
    }
  }

  for (const [index, goal] of goals.entries()) {
    if (
      links[index]!.appearance !== null ||
      goal.ours ||
      goal.ownGoal ||
      goal.minute === null ||
      goal.personName === null
    ) {
      continue
    }

    const firstName = nameKey(goal.personName).split(' ')[0]
    const same = report.goals.filter((one) => {
      const scorer = report.appearances[one.appearance]!

      return (
        !used.has(one) &&
        !one.ours &&
        !one.ownGoal &&
        one.minute === goal.minute &&
        (one.stoppage ?? 0) === (goal.stoppageMinutes ?? 0) &&
        firstName !== '' &&
        [scorer.name, scorer.fileName].some((name) => nameKey(name).split(' ')[0] === firstName)
      )
    })

    if (same.length === 1) {
      used.add(same[0]!)
      links[index]!.appearance = same[0]!.appearance
      links[index]!.byFirstName = true
    }
  }

  for (const ours of [true, false]) {
    const own = goals.flatMap((goal, index) => (goal.ours === ours ? [index] : []))
    const givers = report.appearances.flatMap((one, place) =>
      one.ours === ours && report.assists[place]! > 0 ? [place] : [],
    )
    const [index] = own
    const [giver] = givers

    if (own.length !== 1 || givers.length !== 1 || index === undefined || giver === undefined) {
      continue
    }

    const goal = goals[index]!
    const link = links[index]!

    if (
      report.assists[giver] === 1 &&
      !goal.penalty &&
      !goal.ownGoal &&
      link.appearance !== null &&
      link.appearance !== giver
    ) {
      link.assist = giver
    }
  }

  return links
}

/** The moment of an event, or undefined when the database does not accept it. */
function momentOf(event: StatsApiEvent) {
  const stoppage = event.extra_time === 0 ? null : (event.extra_time ?? null)

  return event.minute < 1 ||
    event.minute > lastMinute ||
    (stoppage !== null && (stoppage > lastStoppageMinutes || !halfEnds.has(event.minute)))
    ? undefined
    : { minute: event.minute, stoppage }
}

/**
 * Whether a name of a goal is that of a whole name: its end, such as `Van Bergen`, or an
 * initial and its end, such as `T. van Bergen`.
 */
function namesMatch(goalName: string, fullName: string) {
  const [, initial, rest] = /^(?:(\p{L})\.\s*)?(.*)$/u.exec(goalName.trim())!
  const short = nameKey(rest!)
  const full = nameKey(fullName)
  const shortWords = short.split(' ')
  const fullWords = full.split(' ')
  // A name with a middle name that the other leaves out: the first and the last word are equal.
  const sameEnds =
    initial === undefined &&
    shortWords.length > 1 &&
    fullWords.length > 1 &&
    shortWords[0] === fullWords[0] &&
    shortWords.at(-1) === fullWords.at(-1)

  return (
    short !== '' &&
    (full === short || full.endsWith(` ${short}`) || sameEnds) &&
    (initial === undefined || full.startsWith(nameKey(initial)))
  )
}
