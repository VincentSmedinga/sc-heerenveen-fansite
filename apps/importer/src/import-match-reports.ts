import { lockNameFor, withLock } from '@fansite/db/lock'
// The command that reads the files of TheStatsAPI of 2020/21 to 2025/26 and writes a match
// report for each match that has none (#2174, #2338):
// `pnpm --filter @fansite/importer import:match-reports`, and on the host
// `import.mjs --match-reports`. The files are in the folder of the variable
// `THESTATSAPI_FOLDER`, outside the repository; the command never asks the API. It takes the
// lock of the import and runs in one transaction, so an error leaves nothing behind. With
// `--dry-run` that transaction is rolled back. A report that somebody else made stays as it is.
// A report the step made itself is replaced when it differs, so a second run changes nothing.
import { readSpelledPersons, rowOfSpelling } from '@fansite/db/person-spellings'
import {
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  persons,
  playerNameMaxLength,
  type PlayerPosition,
  players,
  statsApiReportSource,
} from '@fansite/db/schema'
import { utcToAmsterdam } from '@fansite/db/season'
import { parseEnv } from '@fansite/shared/env'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm'
import path from 'node:path'
import * as z from 'zod'

import { connect } from './connect.ts'
import { describeFuzzyNameLinks, describeMiddleNameLinks } from './link-opponent-persons.ts'
import { looseNameKey } from './old-site-report.ts'
import { type ReportStore, storeReport } from './store-match-report.ts'
import { describeError } from './text.ts'
import {
  readStatsApiData,
  type StatsApiData,
  statsApiEditorsSeason,
  type StatsApiListMatch,
  type StatsApiMatchFiles,
} from './thestatsapi-files.ts'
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
  judgeStatsApiReport,
  linkStatsApiGoals,
  type OurPlayer,
  type StoredGoal,
} from './thestatsapi-report.ts'

/** What the command says when a run holds the lock of the import. */
export const lockBusy =
  'An import is still running on this database, so this command does nothing. Try again in a few minutes.'

/** What the command says when it gets a wrong argument. */
export const matchReportsUsage = 'Usage: pnpm run import:match-reports [--dry-run]'

/** Where the files are. Empty switches the step off. */
export const statsApiFolderSchema = z.object({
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
  'Sherel Constancio Floranus': 'Sherel Floranus',
}

/**
 * The clubs that the files call otherwise than `matches.opponent`, with the names we use for
 * them. Excelsior is `Excelsior` in our older seasons and `Excelsior Rotterdam` in the later.
 */
const opponentAliases: Readonly<Record<string, readonly string[]>> = {
  'AFC Ajax': ['Ajax'],
  'Amsterdamsche FC': ['AFC'],
  'AZ Alkmaar': ['AZ'],
  Excelsior: ['Excelsior', 'Excelsior Rotterdam'],
  'NEC Nijmegen': ['N.E.C.'],
  'PSV Eindhoven': ['PSV'],
  'SC Telstar': ['Telstar'],
  'VV IJsselmeervogels': ['IJsselmeervogels'],
  'Willem II Tilburg': ['Willem II'],
}

/**
 * A match that was stopped and finished on a later day: `matches` has the day it began, and the
 * lists of the files have the day it ended. The key is the day of the lists and our opponent.
 */
export const statsApiStoppedMatches: Readonly<Record<string, string>> = {
  '2026-05-11 NAC Breda': '2026-05-10',
}

/** Our name in the lists of the files. */
export const ourTeam = 'SC Heerenveen'

export type MatchReportsCounts = {
  bezig: number
  klaar: number
  linked: number
  /** Matches of ours that the files lack (#2357). */
  missing: number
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

export type MatchRow = typeof matches.$inferSelect

/** The players of a season, with the persons they point to, by the name of the person. */
export type SeasonSquad = {
  byPerson: Map<string, PlayerRow>
  /** Also with the spellings the editors took away, for a report that is there already. */
  everSpelled: Map<string, Set<number>>
  rows: PlayerRow[]
  /** The persons of each spelling (`readSpelledPersons`, #2398). */
  spelled: Map<string, Set<number>>
}

type PersonName = { id: number; name: string }

type PlayerRow = typeof players.$inferSelect

type Transaction = ReportStore

/** Thrown to roll back the transaction of a dry run; it is no fault. */
export class DryRunDone extends Error {}

/**
 * The matches of ours that were played in the seasons of the lists and that the lists lack
 * (#2357), on date, as the lines `no match in the files: <date> <opponent>`. A match that the
 * lists have with another result counts as found: it has its own line already.
 */
export function describeMissingMatches(
  rows: readonly MatchRow[],
  list: readonly StatsApiListMatch[],
  stopped: Readonly<Record<string, string>>,
): string[] {
  const listed = new Set(
    list.flatMap((match) => {
      const { found } = findRow(rows, match, stopped)

      return found === undefined ? [] : [found.id]
    }),
  )

  return rows
    .filter((row) => row.status === 'played' && !listed.has(row.id))
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate) || a.id - b.id)
    .map((row) => `no match in the files: ${row.matchDate} ${row.opponent}`)
}

/**
 * The row of the squad of the season for a name of the files: by name, by person, by alias.
 * With `reported`, a match that has its report, a spelling that was taken away still finds the
 * row, so the report keeps its player.
 */
export function findOurPlayer(
  squad: SeasonSquad,
  name: string,
  aliases: Readonly<Record<string, string>>,
  reported: boolean,
): PlayerRow | undefined {
  const key = looseNameKey(name)
  // A spelling on a profile counts as its name (#2398).
  // The spellings in use go first: one that moved to another profile fits two persons in
  // `everSpelled`.
  const spelled =
    rowOfSpelling(squad.rows, squad.spelled, name) ??
    (reported ? rowOfSpelling(squad.rows, squad.everSpelled, name) : undefined)
  const aliasKey = aliases[name] === undefined ? undefined : looseNameKey(aliases[name])

  return (
    squad.rows.find((player) => looseNameKey(player.sourceName) === key) ??
    squad.byPerson.get(key) ??
    spelled ??
    (aliasKey === undefined ? undefined : squad.rows.find((player) => looseNameKey(player.sourceName) === aliasKey))
  )
}

/** A match of the lists with its row, when it fits one. */
export function findRow(
  allRows: readonly MatchRow[],
  match: StatsApiListMatch,
  stopped: Readonly<Record<string, string>>,
) {
  const rows = allRows.filter((one) => one.season === match.season)
  const home = match.home_team.name === ourTeam
  const opponent = home ? match.away_team.name : match.home_team.name
  const listed = utcToAmsterdam(new Date(match.utc_date)).day
  const day = stopped[`${listed} ${opponent}`] ?? listed
  const wanted = new Set((opponentAliases[opponent] ?? [opponent]).map((one) => looseNameKey(one)))
  const row = rows.find((one) => one.matchDate === day && one.home === home && wanted.has(looseNameKey(one.opponent)))
  // A match with extra time is compared as we keep it: with the goals of the extra time.
  const score = match.score.after_extra_time ?? match.score
  const goalsFor = home ? score.home : score.away
  const goalsAgainst = home ? score.away : score.home

  return {
    day,
    found: row,
    label: `${day} ${opponent}`,
    row: row !== undefined && row.goalsFor === goalsFor && row.goalsAgainst === goalsAgainst ? row : undefined,
    scoreDiffers: row !== undefined && (row.goalsFor !== goalsFor || row.goalsAgainst !== goalsAgainst),
  }
}

/** The line for the log at the end of a run. */
export function formatMatchReportsCounts(counts: MatchReportsCounts): string {
  const { bezig, klaar, linked, missing, skipped, unchanged, written } = counts

  return `Match reports: ${linked} linked, ${written} written, ${unchanged} unchanged, ${skipped} skipped, ${klaar} klaar, ${bezig} bezig, ${missing} not in the files.`
}

export async function readSeasonSquad(db: Transaction, season: string): Promise<SeasonSquad> {
  const rows = await db.select().from(players).where(eq(players.season, season))
  const personIds = rows.flatMap((player) => (player.personId === null ? [] : [player.personId]))
  const named =
    personIds.length === 0
      ? []
      : await db
          .select({ id: persons.id, name: persons.name })
          .from(persons)
          .where(and(inArray(persons.id, personIds), isNotNull(persons.name)))
  const nameOf = new Map(named.map((person) => [person.id, person.name!]))
  const byPerson = new Map<string, PlayerRow>()

  for (const player of rows) {
    const name = player.personId === null ? undefined : nameOf.get(player.personId)

    if (name !== undefined) {
      byPerson.set(looseNameKey(name), player)
    }
  }

  return {
    byPerson,
    everSpelled: await readSpelledPersons(db, 'ever'),
    rows,
    spelled: await readSpelledPersons(db),
  }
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
    const { THESTATSAPI_FOLDER: folder } = parseEnv(statsApiFolderSchema, env)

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
  const counts: MatchReportsCounts = { bezig: 0, klaar: 0, linked: 0, missing: 0, skipped: 0, unchanged: 0, written: 0 }
  const seasons = [...new Set(list.map((match) => match.season))]
  const rows = await db.select().from(matches).where(inArray(matches.season, seasons))
  const squads = new Map<string, SeasonSquad>()
  const personsByName = lazy(() => readPersonsByName(db))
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

    if (matchFiles.lineups.home.starting_xi.length === 0 || matchFiles.lineups.away.starting_xi.length === 0) {
      skip('the files have no starting eleven')
      continue
    }

    const existing = reports.get(row.id)

    if (existing !== undefined && (existing.source !== statsApiReportSource || existing.savedBy !== null)) {
      skip('it has a report already')
      continue
    }

    let squad = squads.get(match.season)

    if (squad === undefined) {
      squad = await readSeasonSquad(db, match.season)
      squads.set(match.season, squad)
    }

    const ours = row.home ? matchFiles.lineups.home : matchFiles.lineups.away

    if (match.season < statsApiEditorsSeason) {
      lines.push(
        ...(await createMissingPlayers(
          db,
          squad,
          ours,
          matchFiles,
          aliases,
          personsByName,
          match.season,
          existing !== undefined,
        )),
      )
    }

    const byName = new Map<string, OurPlayer>(
      squad.rows.map((player) => [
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
      // The editors made no reports before 2025/26, so nothing tells the order of the starters.
      arrange:
        match.season < statsApiEditorsSeason
          ? undefined
          : (starters, formation) =>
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
      findOurs: (name) => {
        const found = findOurPlayer(squad, name, aliases, existing !== undefined)

        return found === undefined ? undefined : byName.get(looseNameKey(found.sourceName))
      },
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
      `These players of ours are not in the squad of their season, or twice in a match: ${unknown.join(', ')}.`,
    )
  }

  for (const { label, report, row } of todo) {
    const goals: StoredGoal[] = (
      await db
        .select({ goal: matchGoals, personName: persons.name })
        .from(matchGoals)
        .leftJoin(persons, eq(persons.id, matchGoals.personId))
        .where(eq(matchGoals.matchId, row.id))
        .orderBy(asc(matchGoals.id))
    ).map(({ goal, personName }) => ({ ...goal, name: goal.sourceName, personName }))
    const links = linkStatsApiGoals(report, goals)

    for (const [index, goal] of goals.entries()) {
      if (links[index]!.appearance === null) {
        lines.push(`${label}: the goal of ${goal.name} in minute ${goal.minute ?? '?'} does not fit the files`)
      } else if (links[index]!.byFirstName) {
        lines.push(
          `${label}: the goal of ${goal.name} in minute ${goal.minute ?? '?'} fits a goal of the files through the first name of '${goal.personName}'`,
        )
      }
    }

    const { reasons, status } = judgeStatsApiReport(
      report,
      {
        extraTime: row.extraTime,
        goalsAgainst: row.goalsAgainst,
        goalsFor: row.goalsFor,
        home: row.home,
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

    const stored = await storeReport(db, row.id, statsApiReportSource, report, status, links)

    counts[stored.outcome] += 1
    lines.push(...describeMiddleNameLinks(stored.middleLinks), ...describeFuzzyNameLinks(stored.fuzzyLinks))
  }

  const missing = describeMissingMatches(rows, list, stoppedMatches)

  counts.missing = missing.length
  lines.push(...missing, formatMatchReportsCounts(counts))

  return lines
}

function lazy<Value>(read: () => Promise<Value>): () => Promise<Value> {
  let value: Promise<Value> | undefined

  return () => (value ??= read())
}

/** The line of the files as a position, or undefined when it is not one of the four. */
function positionOf(position: string | undefined): Position | undefined {
  return position === 'D' || position === 'F' || position === 'G' || position === 'M' ? position : undefined
}

/** The ids of the persons by the loose key of their name. */
async function readPersonsByName(db: Transaction): Promise<Map<string, PersonName[]>> {
  const found = await db.select({ id: persons.id, name: persons.name }).from(persons).where(isNotNull(persons.name))
  const byName = new Map<string, PersonName[]>()

  for (const person of found) {
    const key = looseNameKey(person.name!)

    byName.set(key, [...(byName.get(key) ?? []), { id: person.id, name: person.name! }])
  }

  return byName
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
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))

  return rememberPlaces(
    saved.map((report) => ({
      formation: report.formation,
      starters: starters.filter((one) => one.matchId === report.matchId).map((one) => one.playerId),
    })),
  )
}

const positionNames: Readonly<Record<Position, PlayerPosition>> = {
  D: 'verdediger',
  F: 'aanvaller',
  G: 'doelman',
  M: 'middenvelder',
}

/**
 * Makes a row in `players` for each player of ours in the sheet that the squad of the season
 * does not have (#2338): the name and the position of the files, no shirt number, the source
 * `verslag`, and the person when exactly one has that name. Each one is a line for the log.
 */
async function createMissingPlayers(
  db: Transaction,
  squad: SeasonSquad,
  sheet: StatsApiMatchFiles['lineups']['home'],
  files: StatsApiMatchFiles,
  aliases: Readonly<Record<string, string>>,
  personsByName: () => Promise<Map<string, PersonName[]>>,
  season: string,
  reported: boolean,
): Promise<string[]> {
  const lines: string[] = []

  for (const { id, name } of [...sheet.starting_xi, ...sheet.substitutes]) {
    if (findOurPlayer(squad, name, aliases, reported) !== undefined || name.length > playerNameMaxLength) {
      continue
    }

    const fits = squad.spelled.get(nameKey(name))
    const found =
      fits === undefined
        ? ((await personsByName()).get(looseNameKey(name)) ?? [])
        : [...(await personsByName()).values()].flat().filter((person) => fits.has(person.id))
    const person = found.length === 1 ? found[0]! : null
    const personId = person?.id ?? null
    // A player with a person is called what the person is called (#2338).
    const playerName = person?.name ?? name
    const position = positionOf(files.stats.find((one) => one.player_id === id)?.position ?? undefined)
    const [inserted] = await db
      .insert(players)
      .values({
        personId,
        position: position === undefined ? null : positionNames[position],
        searchTerm: playerName,
        season,
        source: 'verslag',
        sourceName: playerName,
      })
      .$returningId()
    const [row] = await db.select().from(players).where(eq(players.id, inserted!.id))

    squad.rows.push(row!)
    lines.push(
      `created the player ${playerName} in ${season}, ${personId === null ? (found.length === 0 ? 'without a person' : `without a person, ${found.length} persons have that name`) : 'with the person of that name'}`,
    )
  }

  return lines
}
