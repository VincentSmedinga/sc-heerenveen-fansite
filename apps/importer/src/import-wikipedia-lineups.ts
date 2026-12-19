// Writes the match reports of 2014/15 to 2016/17 from our line-ups on the page of the season
// on the Dutch Wikipedia (#2203), as part of the import of a season (`import:season`). A match
// is found by its day and its opponent. A report that somebody else made or that an editor
// saved stays as it is; one the step made itself is replaced when the page says something else,
// so a second run changes nothing. A match whose line-up cannot be read or whose names don't
// each fit one player of the season gets no report, with a line in the log. Each report is
// stored in a transaction of its own.
import type { Database } from '@fansite/db/client'
import type { Match, Player } from '@fansite/db/schema'
import type { CardKind, IncidentKind, MatchReport, ReportMatch } from '@fansite/shared/match-report'

import { matches, matchGoals, matchReports, players, wikipediaReportSource } from '@fansite/db/schema'
import { checkMatchReport, formationProblem } from '@fansite/shared/match-report'
import { asc, eq } from 'drizzle-orm'

import type { Fetcher } from './fetcher.ts'
import type { LineupMiss, LineupMoment, ReadLineup } from './read-lineups.ts'
import type { ReadPenaltyMiss } from './read-wikipedia.ts'

import { wikipediaOrigin } from './import-matches.ts'
import { isGoalOfOurPlayer } from './link-players.ts'
import { clubFinder } from './old-site-clubs.ts'
import { fetchCrossTables } from './old-site-cross-tables.ts'
import { looseNameKey } from './old-site-report.ts'
import { readLineups } from './read-lineups.ts'
import { transfersPageTitle } from './read-transfers.ts'
import { type ReportLink, type StorableReport, storeReport } from './store-match-report.ts'
import { storeLineupMisses } from './store-penalty-misses.ts'
import { describeError } from './text.ts'

/** The seasons whose page has our line-ups. */
export const lineupSeasons: readonly string[] = ['2014/15', '2015/16', '2016/17']

/** The names of the line-ups that are not the end of the name of a player, by the squad's. */
export const lineupAliases: Readonly<Record<string, string>> = { Reza: 'Reza Ghoochannejhad' }

/** The clubs that the page calls otherwise than the database. */
const opponentAliases: Readonly<Record<string, string>> = { 'NEC Nijmegen': 'N.E.C.' }

export type LineupCounts = { bezig: number; klaar: number; skipped: number; unchanged: number; written: number }

type Appearance = StorableReport['appearances'][number] & { playerId: number }

/** A report that was derived, with what was left out of it, each a sentence for the log. */
type Derived = StorableReport & { appearances: Appearance[]; omitted: string[] }

/** The line for the log with the numbers. */
export function formatLineupCounts(season: string, counts: LineupCounts): string {
  const { bezig, klaar, skipped, unchanged, written } = counts

  return `Line-ups ${season}: ${written} written, ${unchanged} unchanged, ${skipped} skipped, ${klaar} klaar, ${bezig} bezig.`
}

/**
 * Asks Wikipedia for the page of the season and writes the reports of its line-ups, with the
 * penalties that the opponent missed beside them (`storeLineupMisses`, #2209). It costs no
 * request for any other season. It never throws for a page that cannot be read: that is a line
 * in the log and nothing else. Returns the lines for the log.
 */
export async function importWikipediaLineups(
  db: Database,
  fetcher: Fetcher,
  season: string,
  {
    aliases = lineupAliases,
    now = new Date(),
    origin = wikipediaOrigin,
    pause,
  }: { aliases?: Readonly<Record<string, string>>; now?: Date; origin?: string; pause?: number } = {},
): Promise<string[]> {
  if (!lineupSeasons.includes(season)) {
    return []
  }

  const notRead = (reason: string) => [`Line-ups ${season}: not read from Wikipedia, ${reason}`]
  const [fetched] = await fetchCrossTables(
    fetcher,
    origin,
    [{ competition: 'Eredivisie', season, title: transfersPageTitle(season) }],
    pause,
  )

  if (fetched?.kind !== 'page') {
    return notRead(fetched?.kind === 'none' ? fetched.reason : 'no page')
  }

  const read = readLineups(fetched.text)

  if (read.kind === 'none') {
    return notRead(read.reason)
  }

  const findClub = await clubFinder(db)
  const rows = await db.select().from(matches).where(eq(matches.season, season))
  const squad = await db.select().from(players).where(eq(players.season, season))
  const lines = read.problems.map((problem) => `Line-ups ${season}: ${problem}`)
  const counts: LineupCounts = { bezig: 0, klaar: 0, skipped: read.problems.length, unchanged: 0, written: 0 }

  for (const lineup of read.matches) {
    const date = dateOf(season, lineup)
    const label = `Line-ups ${season}: ${date} against ${lineup.opponent}`
    const skip = (reason: string) => {
      counts.skipped += 1
      lines.push(`${label}: skipped, ${reason}`)
    }

    try {
      const club = findClub([opponentAliases[lineup.opponent] ?? lineup.opponent])
      const [row, ...others] = rows.filter(
        (one) => one.matchDate === date && one.home === lineup.home && club !== undefined && one.clubId === club.id,
      )

      if (row === undefined || others.length > 0 || row.status !== 'played') {
        skip(row === undefined ? 'it is not in the database' : 'it is not one match that was played')
        continue
      }

      lines.push(...lineup.theirProblems.map((problem) => `${label}: of ${lineup.opponent}, ${problem}`))

      // Their missed penalties are beside the report, so also a report that stays as it is, or
      // one that we made before and can't derive now, gets them.
      const theirs = lineup.theirMisses.map((miss) => theirMissOf(miss, row.extraTime))
      const keepMisses = () => db.transaction((transaction) => storeLineupMisses(transaction, row.id, theirs, now))
      const [existing] = await db.select().from(matchReports).where(eq(matchReports.matchId, row.id))

      if (existing !== undefined && (existing.source !== wikipediaReportSource || existing.savedBy !== null)) {
        await keepMisses()
        skip('it has a report already')
        continue
      }

      const derived = deriveReport(lineup, row, squad, aliases)

      if ('problem' in derived) {
        await keepMisses()
        skip(derived.problem)
        continue
      }

      const outcome = await db.transaction(async (transaction) => {
        const goals = await transaction
          .select()
          .from(matchGoals)
          .where(eq(matchGoals.matchId, row.id))
          .orderBy(asc(matchGoals.id))
        const links: ReportLink[] = goals.map((goal) => {
          const found = isGoalOfOurPlayer(goal)
            ? derived.report.appearances.findIndex((one) =>
                goal.playerId === null ? fits(goal.sourceName, one.name, aliases) : one.playerId === goal.playerId,
              )
            : -1

          return { appearance: found === -1 ? null : found, assist: null, goalId: goal.id }
        })
        const { reasons, status } = judgeReport(derived.report, row, goals, links)
        const { outcome: stored } = await storeReport(
          transaction,
          row.id,
          wikipediaReportSource,
          derived.report,
          status,
          links,
        )

        // Our missed penalties are in the report; theirs stay beside it.
        await storeLineupMisses(transaction, row.id, theirs, now)

        return { reasons, status, stored }
      })

      counts[outcome.status] += 1
      counts[outcome.stored] += 1

      if (outcome.status === 'bezig') {
        lines.push(`${label}: the report is bezig: ${outcome.reasons.join('; ')}`)
      }
    } catch (error) {
      skip(describeError(error))
    }
  }

  lines.push(formatLineupCounts(season, counts))

  return lines
}

/** The day of a match: August to December is the first year of the season, else the next. */
function dateOf(season: string, { day, month }: Pick<ReadLineup, 'day' | 'month'>): string {
  const year = Number(season.slice(0, 4)) + (month >= 8 ? 0 : 1)

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * The report of a line-up: our starters, keeper first and each line from left to right, the
 * players who came on, the substitutions, the cards and the missed penalties. A name that
 * doesn't fit one player of the season, or a player who is twice in the match, gives a problem
 * and no report. What can't be stored is left out and said in `omitted`.
 */
function deriveReport(
  lineup: ReadLineup,
  match: Match,
  squad: readonly Player[],
  aliases: Readonly<Record<string, string>>,
): { problem: string } | { report: Derived } {
  const unfit: string[] = []
  const omitted: string[] = [...lineup.problems]
  const appearances: Appearance[] = []
  const places = new Map<number, number>()
  const numbers = new Set<number>()
  const find = (name: string) => {
    const [found, ...more] = squad.filter((player) => fits(name, player.sourceName, aliases))

    return more.length === 0 ? found : undefined
  }

  const add = (name: string, captain: boolean, starter: boolean) => {
    const player = find(name)

    if (player === undefined) {
      unfit.push(`'${name}' does not fit one player of the season`)

      return
    }
    if (places.has(player.id)) {
      unfit.push(`'${name}' is twice in the match`)

      return
    }

    let shirtNumber =
      player.shirtNumberFrom !== null && match.matchDate! < player.shirtNumberFrom
        ? player.previousShirtNumber
        : player.shirtNumber

    if (shirtNumber !== null && numbers.has(shirtNumber)) {
      omitted.push(`${player.sourceName} has shirt number ${shirtNumber}, which another player has too`)
      shirtNumber = null
    }
    if (shirtNumber !== null) {
      numbers.add(shirtNumber)
    }

    places.set(player.id, appearances.length)
    appearances.push({ captain, name: player.sourceName, ours: true, playerId: player.id, shirtNumber, starter })
  }

  // The page writes each line from right to left, the site reads it from left to right.
  for (const line of lineup.lines) {
    for (const player of line.toReversed()) {
      add(player.name, player.captain, true)
    }
  }
  for (const change of lineup.substitutions) {
    add(change.in.name, change.in.captain, false)
  }

  if (unfit.length > 0) {
    return { problem: unfit.join(', ') }
  }

  const placeOf = (name: string) => {
    const player = find(name)

    return player === undefined ? undefined : places.get(player.id)
  }
  const substitutions: Derived['substitutions'][number][] = []

  for (const change of lineup.substitutions) {
    const moment = momentOf(change, match.extraTime)
    const out = placeOf(change.out)
    const incoming = placeOf(change.in.name)

    if (moment === undefined || out === undefined || incoming === undefined) {
      omitted.push(`the substitution of ${change.out} for ${change.in.name} can not be stored`)
      continue
    }

    substitutions.push({ ...moment, in: incoming, out })
  }

  const cards: Derived['cards'][number][] = []

  for (const card of lineup.cards) {
    const appearance = placeOf(card.name)
    const moment =
      card.minute === null ? null : momentOf({ minute: card.minute, stoppage: card.stoppage }, match.extraTime)
    const kind: CardKind = card.kind

    if (appearance === undefined) {
      omitted.push(`the card of ${card.name} is left out: they are not in the line-up`)
    } else if (moment === undefined || (moment === null && kind !== 'geel')) {
      omitted.push(`the ${kind} card of ${card.name} is left out: its minute can not be stored`)
    } else if (cards.some((one) => one.appearance === appearance && one.kind === kind)) {
      omitted.push(`the ${kind} card of ${card.name} is left out: they have that card already`)
    } else {
      cards.push({ appearance, kind, minute: moment?.minute ?? null, stoppage: moment?.stoppage ?? null })
    }
  }

  const incidents: Derived['incidents'][number][] = []

  for (const miss of lineup.misses) {
    const appearance = placeOf(miss.name)
    const moment =
      miss.minute === null ? undefined : momentOf({ minute: miss.minute, stoppage: miss.stoppage }, match.extraTime)
    const kind: IncidentKind = miss.saved ? 'strafschop-gestopt' : 'strafschop-gemist'

    if (appearance === undefined || moment === undefined) {
      omitted.push(`the missed penalty of ${miss.name} is left out`)
    } else {
      incidents.push({ appearance, kind, ...moment })
    }
  }

  const formation = lineup.lines
    .slice(1)
    .map((line) => line.length)
    .join('-')

  return {
    report: {
      appearances,
      cards,
      formationOpponent: null,
      formationOurs: formationProblem(formation) === undefined ? formation : null,
      incidents,
      omitted,
      opponentComplete: false,
      substitutions,
    },
  }
}

/** Whether a name of a line-up or of a goal is that of a player: the whole name or its end. */
function fits(name: string, fullName: string, aliases: Readonly<Record<string, string>>): boolean {
  const short = looseNameKey(aliases[name] ?? name)
  const full = looseNameKey(fullName)

  return short !== '' && (full === short || full.endsWith(` ${short}`))
}

/**
 * Whether the report is `klaar`: the rules of a report find no error and nothing was left out.
 * The rules ask a player for each of our goals. `reasons` say why not.
 */
function judgeReport(
  report: Derived,
  match: ReportMatch,
  goals: readonly (typeof matchGoals.$inferSelect)[],
  links: readonly ReportLink[],
): { reasons: string[]; status: 'bezig' | 'klaar' } {
  const toCheck: MatchReport = {
    appearances: report.appearances.map((one, id) => ({ ...one, captain: one.captain === true, id })),
    cards: report.cards.map((card) => ({
      appearanceId: card.appearance,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppage,
    })),
    formations: { opponent: null, ours: report.formationOurs },
    goals: goals.map((goal, index) => ({
      appearanceId: links[index]!.appearance,
      assistId: null,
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
    opponentComplete: false,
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

  return { reasons, status: reasons.length === 0 ? 'klaar' : 'bezig' }
}

/**
 * The moment as the database keeps it, or undefined when it can't: the page writes a minute
 * after the 90th as `92`, which is 90+2 in a match without extra time.
 */
function momentOf({ minute, stoppage }: LineupMoment, extraTime: boolean): LineupMoment | undefined {
  const moment =
    !extraTime && stoppage === null && minute > 90 ? { minute: 90, stoppage: minute - 90 } : { minute, stoppage }

  return moment.minute < 1 ||
    moment.minute > 120 ||
    (moment.stoppage !== null && (moment.stoppage > 15 || ![45, 90, 105, 120].includes(moment.minute)))
    ? undefined
    : moment
}

/**
 * A missed penalty of the opponent as `match_penalty_misses` keeps it. A minute after the 90th
 * is added time, as in the report; a minute that can't be stored is left empty.
 */
function theirMissOf(miss: LineupMiss, extraTime: boolean): ReadPenaltyMiss {
  const moment =
    miss.minute === null ? undefined : momentOf({ minute: miss.minute, stoppage: miss.stoppage }, extraTime)

  return {
    minute: moment?.minute ?? null,
    ours: false,
    player: miss.name,
    playerPage: miss.playerPage,
    reason: miss.reason,
    stoppageMinutes: moment?.stoppage || null,
  }
}
