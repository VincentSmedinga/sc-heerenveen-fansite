// The command that reads the files of TheStatsAPI of 2025/26 and writes a match report for
// each match that has none (#2174): `pnpm --filter @fansite/importer import:match-reports`,
// and on the host `import.mjs --match-reports`. The files are in the folder of the variable
// `THESTATSAPI_FOLDER`, outside the repository; the command never asks the API. It takes the
// lock of the import and runs in one transaction, so an error leaves nothing behind. With
// `--dry-run` that transaction is rolled back. A report that somebody else made stays as it is.
// A report the step made itself is replaced when it differs, so a second run changes nothing.
import { connect, type Database } from '@fansite/db/client'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { linkOpponentPersons, type MiddleNameLink } from '@fansite/db/opponent-persons'
import {
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchReports,
  matchSubstitutions,
  players,
  statsApiReportSource,
} from '@fansite/db/schema'
import { utcToAmsterdam } from '@fansite/db/season'
import { parseEnv } from '@fansite/shared/env'
import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm'
import path from 'node:path'
import * as z from 'zod'

import { describeMiddleNameLinks } from './link-opponent-persons.ts'
import { looseNameKey } from './old-site-report.ts'
import { describeError } from './text.ts'
import { readStatsApiData, type StatsApiData, type StatsApiListMatch, statsApiSeason } from './thestatsapi-files.ts'
import {
  arrangeStarters,
  type FixedPlaces,
  type Position,
  rememberPlaces,
  statsApiFixedPlaces,
} from './thestatsapi-order.ts'
import {
  type DerivedStatsApiReport,
  deriveStatsApiReport,
  type GoalLink,
  judgeStatsApiReport,
  linkStatsApiGoals,
  type OurPlayer,
  type StoredGoal,
} from './thestatsapi-report.ts'

/** What the command says when a run holds the lock of the import. */
const lockBusy =
  'An import is still running on this database, so this command does nothing. Try again in a few minutes.'

/** What the command says when it gets a wrong argument. */
export const matchReportsUsage = 'Usage: pnpm run import:match-reports [--dry-run]'

/** Where the files are. Empty switches the step off. */
const envSchema = z.object({
  THESTATSAPI_FOLDER: z
    .string()
    .refine((folder) => path.isAbsolute(folder), 'must be an absolute path')
    .refine((folder) => !folder.split(path.sep).includes('public_html'), 'must be outside public_html')
    .optional(),
})

/** The names of the files that differ from those in `players`, by our spelling. */
export const statsApiPlayerAliases: Readonly<Record<string, string>> = {
  'Hristiyan Petrov': 'Christijan Petrov',
  'Lasse Selvåg Nordås': 'Lasse Nordås',
  'Nikolai Soyset Hopland': 'Nikolai Hopland',
}

/** The clubs that the files call otherwise than `matches.opponent`. */
const opponentAliases: Readonly<Record<string, string>> = {
  'AFC Ajax': 'Ajax',
  'AZ Alkmaar': 'AZ',
  Excelsior: 'Excelsior Rotterdam',
  'NEC Nijmegen': 'N.E.C.',
  'PSV Eindhoven': 'PSV',
  'SC Telstar': 'Telstar',
}

/**
 * A match that was stopped and finished on a later day: `matches` has the day it began, and the
 * lists of the files have the day it ended. The key is the day of the lists and our opponent.
 */
export const statsApiStoppedMatches: Readonly<Record<string, string>> = {
  '2026-05-11 NAC Breda': '2026-05-10',
}

/** Our name in the lists of the files. */
const ourTeam = 'SC Heerenveen'

export type MatchReportsCounts = {
  bezig: number
  klaar: number
  linked: number
  skipped: number
  unchanged: number
  written: number
}

export type MatchReportsOptions = {
  /** Other spellings of the names of our players, for the tests. */
  aliases?: Readonly<Record<string, string>>
  dryRun?: boolean
  env?: Record<string, string | undefined>
  /** The fixed places of players (#2175), for the tests. */
  fixedPlaces?: FixedPlaces
  /** The stopped matches, for the tests. */
  stoppedMatches?: Readonly<Record<string, string>>
  write?: (line: string) => void
}

type MatchRow = typeof matches.$inferSelect

type Transaction = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/** Thrown to roll back the transaction of a dry run; it is no fault. */
class DryRunDone extends Error {}

/** The line for the log at the end of a run. */
export function formatMatchReportsCounts(counts: MatchReportsCounts): string {
  const { bezig, klaar, linked, skipped, unchanged, written } = counts

  return `Match reports: ${linked} linked, ${written} written, ${unchanged} unchanged, ${skipped} skipped, ${klaar} klaar, ${bezig} bezig.`
}

/**
 * Returns the exit code: 0 when the step ran or there is no folder, 1 for a variable or files
 * that don't fit, a name of ours that is not in the squad, a run that holds the lock and an
 * error.
 */
export async function runMatchReportsImport(
  databaseUrl: string,
  {
    aliases = statsApiPlayerAliases,
    dryRun = false,
    env = process.env,
    fixedPlaces = statsApiFixedPlaces,
    stoppedMatches = statsApiStoppedMatches,
    write = console.log,
  }: MatchReportsOptions = {},
): Promise<number> {
  let data: StatsApiData

  try {
    const { THESTATSAPI_FOLDER: folder } = parseEnv(envSchema, env)

    if (folder === undefined) {
      write('Match reports: THESTATSAPI_FOLDER is not set, so nothing was done.')

      return 0
    }

    data = await readStatsApiData(folder)
  } catch (error) {
    write(`Match reports: nothing was written. ${describeError(error)}`)

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  const prefix = dryRun ? 'Dry run, nothing is written. ' : ''

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const lines: string[] = []

      try {
        await db.transaction(async (transaction) => {
          lines.push(...(await importMatchReports(transaction, data, aliases, stoppedMatches, fixedPlaces)))

          if (dryRun) {
            throw new DryRunDone()
          }
        })
      } catch (error) {
        if (!(error instanceof DryRunDone)) {
          throw error
        }
      }

      return lines
    })

    if (!run.ran) {
      write(lockBusy)

      return 1
    }

    for (const [index, line] of run.result.entries()) {
      write(index === run.result.length - 1 ? `${prefix}${line}` : line)
    }

    return 0
  } catch (error) {
    write(`Match reports: nothing was written. ${describeError(error)}`)

    return 1
  } finally {
    await close()
  }
}

/** A match of the lists with its row, when it fits one. */
function findRow(rows: readonly MatchRow[], match: StatsApiListMatch, stopped: Readonly<Record<string, string>>) {
  const home = match.home_team.name === ourTeam
  const opponent = home ? match.away_team.name : match.home_team.name
  const listed = utcToAmsterdam(new Date(match.utc_date)).day
  const day = stopped[`${listed} ${opponent}`] ?? listed
  const wanted = looseNameKey(opponentAliases[opponent] ?? opponent)
  const row = rows.find((one) => one.matchDate === day && one.home === home && looseNameKey(one.opponent) === wanted)
  const goalsFor = home ? match.score.home : match.score.away
  const goalsAgainst = home ? match.score.away : match.score.home

  return {
    day,
    label: `${day} ${opponent}`,
    row: row !== undefined && row.goalsFor === goalsFor && row.goalsAgainst === goalsAgainst ? row : undefined,
    scoreDiffers: row !== undefined && (row.goalsFor !== goalsFor || row.goalsAgainst !== goalsAgainst),
  }
}

/**
 * Derives the reports first, so a name that is not in the squad stops the step before it
 * writes, and then stores them. Returns the lines for the log, the line with the numbers last.
 */
async function importMatchReports(
  db: Transaction,
  { files, matches: list }: StatsApiData,
  aliases: Readonly<Record<string, string>>,
  stoppedMatches: Readonly<Record<string, string>>,
  fixedPlaces: FixedPlaces,
): Promise<string[]> {
  const lines: string[] = []
  const counts: MatchReportsCounts = { bezig: 0, klaar: 0, linked: 0, skipped: 0, unchanged: 0, written: 0 }
  const rows = await db.select().from(matches).where(eq(matches.season, statsApiSeason))
  const squad = await db.select().from(players).where(eq(players.season, statsApiSeason))
  const ids = rows.map((row) => row.id)
  const reports = new Map(
    ids.length === 0
      ? []
      : (await db.select().from(matchReports).where(inArray(matchReports.matchId, ids))).map((report) => [
          report.matchId,
          report,
        ]),
  )
  const memory = await readSavedPlaces(db, ids)
  const todo: { day: string; label: string; report: DerivedStatsApiReport; row: MatchRow }[] = []
  const unknown: string[] = []

  for (const match of list) {
    const { day, label, row, scoreDiffers } = findRow(rows, match, stoppedMatches)
    const matchFiles = files.get(match.id)
    const skip = (reason: string) => {
      counts.skipped += 1
      lines.push(`skipped ${label}: ${reason}`)
    }

    if (row === undefined) {
      skip(scoreDiffers ? 'the result differs from ours' : 'it is not in the database')
      continue
    }
    if (matchFiles === undefined) {
      skip('it does not have all three files')
      continue
    }

    counts.linked += 1

    const existing = reports.get(row.id)

    if (existing !== undefined && (existing.source !== statsApiReportSource || existing.savedBy !== null)) {
      skip('it has a report already')
      continue
    }

    const byName = new Map<string, OurPlayer>(
      squad.map((player) => [
        looseNameKey(player.sourceName),
        {
          id: player.id,
          name: player.sourceName,
          shirtNumber:
            player.shirtNumberFrom !== null && day < player.shirtNumberFrom
              ? player.previousShirtNumber
              : player.shirtNumber,
        },
      ]),
    )
    const derived = deriveStatsApiReport(matchFiles, {
      arrange: (starters, formation) =>
        arrangeStarters(
          starters.map(({ player, position }) => ({
            id: player.id,
            name: player.name,
            position: positionOf(position),
          })),
          formation,
          memory,
          fixedPlaces,
        ),
      findOurs: (name) => byName.get(looseNameKey(aliases[name] ?? name)),
      home: row.home,
    })

    if (derived.report.unreported.length > 0) {
      lines.push(
        `${label}: ${derived.report.unreported.join(', ')} got a place without a report of the editors, so the order of the line-up is a guess`,
      )
    }

    unknown.push(...derived.unknown.map((name) => `'${name}' in ${label}`))
    todo.push({ day, label, report: derived.report, row })
  }

  if (unknown.length > 0) {
    throw new Error(
      `These players of ours are not in the squad of ${statsApiSeason}, or twice in a match: ${unknown.join(', ')}.`,
    )
  }

  for (const { label, report, row } of todo) {
    const goals: StoredGoal[] = (
      await db.select().from(matchGoals).where(eq(matchGoals.matchId, row.id)).orderBy(asc(matchGoals.id))
    ).map((goal) => ({ ...goal, name: goal.sourceName }))
    const links = linkStatsApiGoals(report, goals)

    for (const [index, goal] of goals.entries()) {
      if (links[index]!.appearance === null) {
        lines.push(`${label}: the goal of ${goal.name} in minute ${goal.minute ?? '?'} does not fit the files`)
      }
    }

    const { reasons, status } = judgeStatsApiReport(
      report,
      {
        extraTime: row.extraTime,
        goalsAgainst: row.goalsAgainst,
        goalsFor: row.goalsFor,
        penaltiesAgainst: row.penaltiesAgainst,
        penaltiesFor: row.penaltiesFor,
        status: row.status,
      },
      goals,
      links,
    )

    counts[status] += 1

    if (status === 'bezig') {
      lines.push(`${label}: the report is bezig: ${reasons.join('; ')}`)
    }

    const stored = await storeReport(db, row.id, report, status, links)

    counts[stored.outcome] += 1
    lines.push(...describeMiddleNameLinks(stored.middleLinks))
  }

  lines.push(formatMatchReportsCounts(counts))

  return lines
}

/** The line of the files as a position, or undefined when it is not one of the four. */
function positionOf(position: string | undefined): Position | undefined {
  return position === 'D' || position === 'F' || position === 'G' || position === 'M' ? position : undefined
}

/**
 * Where the editors put our starters in the reports they saved for these matches (#2175): the
 * reports with a `saved_by`, whoever made them first.
 */
async function readSavedPlaces(db: Transaction, matchIds: readonly number[]) {
  if (matchIds.length === 0) {
    return rememberPlaces([])
  }

  const saved = await db
    .select({ formation: matchReports.formationOurs, matchId: matchReports.matchId })
    .from(matchReports)
    .where(and(inArray(matchReports.matchId, matchIds), isNotNull(matchReports.savedBy)))
  const savedIds = saved.map((report) => report.matchId)

  if (savedIds.length === 0) {
    return rememberPlaces([])
  }

  const starters = await db
    .select({ matchId: matchAppearances.matchId, playerId: matchAppearances.playerId })
    .from(matchAppearances)
    .where(
      and(
        inArray(matchAppearances.matchId, savedIds),
        eq(matchAppearances.ours, true),
        eq(matchAppearances.starter, true),
      ),
    )
    .orderBy(asc(matchAppearances.id))

  return rememberPlaces(
    saved.map((report) => ({
      formation: report.formation,
      starters: starters.filter((one) => one.matchId === report.matchId).map((one) => one.playerId),
    })),
  )
}

/** A report as text, to tell whether the stored one differs from the one the files give. */
function signature(
  report: { formationOpponent: null | string; formationOurs: null | string; opponentComplete: boolean; status: string },
  appearances: readonly unknown[],
  events: readonly unknown[][],
  links: readonly unknown[],
): string {
  return JSON.stringify([
    report.status,
    report.opponentComplete,
    report.formationOurs,
    report.formationOpponent,
    appearances,
    events.map((list) => list.map((one) => JSON.stringify(one)).toSorted()),
    links,
  ])
}

/** The signature of the report that is stored for a match. */
async function storedSignature(db: Transaction, matchId: number): Promise<string | undefined> {
  const [report] = await db.select().from(matchReports).where(eq(matchReports.matchId, matchId))

  if (report === undefined) {
    return undefined
  }

  const appearances = await db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.id))
  const place = new Map(appearances.map((one, index) => [one.id, index]))
  const substitutions = await db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId))
  const cards = await db.select().from(matchCards).where(eq(matchCards.matchId, matchId))
  const incidents = await db.select().from(matchIncidents).where(eq(matchIncidents.matchId, matchId))
  const goals = await db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)).orderBy(asc(matchGoals.id))
  const placeOf = (id: null | number) => (id === null ? null : (place.get(id) ?? null))

  return signature(
    report,
    appearances.map((one) => [one.ours, one.playerId, one.sourceName, one.shirtNumber, one.starter, one.captain]),
    [
      substitutions.map((one) => [
        place.get(one.appearanceInId),
        place.get(one.appearanceOutId),
        one.minute,
        one.stoppageMinutes,
      ]),
      cards.map((one) => [place.get(one.appearanceId), one.kind, one.minute, one.stoppageMinutes]),
      incidents.map((one) => [place.get(one.appearanceId), one.kind, one.minute, one.stoppageMinutes]),
    ],
    goals.map((goal) => [goal.id, placeOf(goal.appearanceId), placeOf(goal.assistAppearanceId)]),
  )
}

/**
 * Writes the report when it differs from the stored one: the old report goes, with its players
 * and events, and the new one is made. Says what it did, with the players of the opponent who
 * got their person through a name without a middle name (#2204).
 */
async function storeReport(
  db: Transaction,
  matchId: number,
  report: DerivedStatsApiReport,
  status: 'bezig' | 'klaar',
  links: readonly GoalLink[],
): Promise<{ middleLinks: MiddleNameLink[]; outcome: 'unchanged' | 'written' }> {
  const header = {
    formationOpponent: report.formationOpponent,
    formationOurs: report.formationOurs,
    opponentComplete: report.opponentComplete,
    status,
  }
  const wanted = signature(
    header,
    report.appearances.map((one) => [one.ours, one.playerId, one.name, one.shirtNumber, one.starter, false]),
    [
      report.substitutions.map((one) => [one.in, one.out, one.minute, one.stoppage]),
      report.cards.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
      report.incidents.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
    ],
    links.map((link) => [link.goalId, link.appearance, link.assist]),
  )

  if ((await storedSignature(db, matchId)) === wanted) {
    return { middleLinks: [], outcome: 'unchanged' }
  }

  await db.delete(matchReports).where(eq(matchReports.matchId, matchId))
  await db.insert(matchReports).values({ ...header, matchId, source: statsApiReportSource })

  const ids: number[] = []

  for (const one of report.appearances) {
    const [created] = await db
      .insert(matchAppearances)
      .values({
        matchId,
        ours: one.ours,
        playerId: one.playerId,
        shirtNumber: one.shirtNumber,
        sourceName: one.name,
        starter: one.starter,
      })
      .$returningId()

    ids.push(created!.id)
  }

  const base = (appearance: number) => ({ matchId, ours: report.appearances[appearance]!.ours })

  if (report.substitutions.length > 0) {
    await db.insert(matchSubstitutions).values(
      report.substitutions.map((one) => ({
        ...base(one.in),
        appearanceInId: ids[one.in]!,
        appearanceOutId: ids[one.out]!,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (report.cards.length > 0) {
    await db.insert(matchCards).values(
      report.cards.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (report.incidents.length > 0) {
    await db.insert(matchIncidents).values(
      report.incidents.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }

  for (const link of links) {
    if (link.appearance !== null || link.assist !== null) {
      await db
        .update(matchGoals)
        .set({
          appearanceId: link.appearance === null ? null : ids[link.appearance]!,
          assistAppearanceId: link.assist === null ? null : ids[link.assist]!,
        })
        .where(and(eq(matchGoals.id, link.goalId), eq(matchGoals.matchId, matchId)))
    }
  }

  const { middleLinks } = await linkOpponentPersons(db, { matchId })

  return { middleLinks, outcome: 'written' }
}
