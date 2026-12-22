// The command that reads the statistics of the matches from the files of TheStatsAPI and writes
// a row in `match_statistics` for each match of ours (#2344):
// `pnpm --filter @fansite/importer import:match-statistics`, and on the host
// `import.mjs --match-statistics`. The files are in the folder of the variable
// `THESTATSAPI_FOLDER`, outside the repository; the command never asks the API. It takes the
// lock of the import and runs in one transaction, so an error leaves nothing behind. With
// `--dry-run` that transaction is rolled back. It replaces only a row of its own source, and a
// second run changes nothing. It doesn't need the match report.
import { connect } from '@fansite/db/client'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { matches, matchStatistics, statsApiReportSource } from '@fansite/db/schema'
import { parseEnv } from '@fansite/shared/env'
import { inArray } from 'drizzle-orm'
import path from 'node:path'
import * as z from 'zod'

import { describeMissingMatches, findRow, type MatchRow, statsApiStoppedMatches } from './import-match-reports.ts'
import { describeError } from './text.ts'
import {
  readStatsApiLists,
  readStatsApiMatchStatistics,
  type StatsApiListMatch,
  type StatsApiMatchStatistics,
} from './thestatsapi-files.ts'

/** What the command says when a run holds the lock of the import. */
const lockBusy =
  'An import is still running on this database, so this command does nothing. Try again in a few minutes.'

/** What the command says when it gets a wrong argument. */
export const matchStatisticsUsage = 'Usage: pnpm run import:match-statistics [--dry-run]'

/** Where the files are. Empty switches the step off. */
const envSchema = z.object({
  THESTATSAPI_FOLDER: z
    .string()
    .refine((folder) => path.isAbsolute(folder), 'must be an absolute path')
    .refine((folder) => !folder.split(path.sep).includes('public_html'), 'must be outside public_html')
    .optional(),
})

export type MatchStatisticsCounts = {
  /** Matches of ours that the files lack (#2357). */
  missing: number
  /** How many `-stats` files the step read. */
  read: number
  /** The matches it left alone, by the reason. */
  skipped: Map<string, number>
  unchanged: number
  written: number
}

export type MatchStatisticsOptions = {
  dryRun?: boolean
  env?: Record<string, string | undefined>
  /** The stopped matches, for the tests. */
  stoppedMatches?: Readonly<Record<string, string>>
  write?: (line: string) => void
}

/** A figure of the file, with the numbers of the whole match for each side. */
type Figure = null | undefined | { all?: null | undefined | { away?: unknown; home?: unknown } }

/** The numbers of one match from the side of sc Heerenveen, empty where the file has none. */
type Numbers = Omit<typeof matchStatistics.$inferInsert, 'matchId' | 'source'>

class DryRunDone extends Error {}

/** The line for the log at the end of a run. */
export function formatMatchStatisticsCounts({
  missing,
  read,
  skipped,
  unchanged,
  written,
}: MatchStatisticsCounts): string {
  const total = [...skipped.values()].reduce((sum, count) => sum + count, 0)
  const reasons = [...skipped].map(([reason, count]) => `${count} ${reason}`).join(', ')

  return `Match statistics: ${read} files read, ${written} written, ${unchanged} unchanged, ${total} skipped${reasons === '' ? '' : ` (${reasons})`}, ${missing} not in the files.`
}

/**
 * Returns the exit code: 0 when the step ran or there is no folder, 1 for a variable or files
 * that don't fit, a run that holds the lock and an error.
 */
export async function runMatchStatisticsImport(
  databaseUrl: string,
  {
    dryRun = false,
    env = process.env,
    stoppedMatches = statsApiStoppedMatches,
    write = console.log,
  }: MatchStatisticsOptions = {},
): Promise<number> {
  let list: StatsApiListMatch[]
  const files = new Map<string, StatsApiMatchStatistics>()

  try {
    const { THESTATSAPI_FOLDER: folder } = parseEnv(envSchema, env)

    if (folder === undefined) {
      write('Match statistics: THESTATSAPI_FOLDER is not set, so nothing was done.')

      return 0
    }

    list = await readStatsApiLists(folder)

    for (const { id } of list) {
      const statistics = await readStatsApiMatchStatistics(folder, id)

      if (statistics !== undefined) {
        files.set(id, statistics)
      }
    }
  } catch (error) {
    write(`Match statistics: nothing was written. ${describeError(error)}`)

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  const prefix = dryRun ? 'Dry run, nothing is written. ' : ''

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const lines: string[] = []

      try {
        await db.transaction(async (transaction) => {
          lines.push(...(await importMatchStatistics(transaction, list, files, stoppedMatches)))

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
    write(`Match statistics: nothing was written. ${describeError(error)}`)

    return 1
  } finally {
    await close()
  }
}

/** The numbers of a file from our side, or the reason the match can't be used. */
function deriveNumbers(file: StatsApiMatchStatistics, home: boolean): Numbers | { reason: string } {
  const side = (figure: Figure, kind: Parameters<typeof readFigure>[1]) => {
    const ours = readFigure(figure?.all?.[home ? 'home' : 'away'], kind)
    const theirs = readFigure(figure?.all?.[home ? 'away' : 'home'], kind)

    return ours === undefined || theirs === undefined ? undefined : { against: theirs, for: ours }
  }
  const overview = file.overview
  const figures = {
    bigChances: side(overview?.big_chances, 'whole'),
    corners: side(overview?.corner_kicks, 'whole'),
    expectedGoals: side(overview?.expected_goals, 'decimal'),
    fouls: side(overview?.fouls, 'whole'),
    offsides: side(file.attack?.offsides, 'whole'),
    possession: side(overview?.ball_possession, 'percentage'),
    shots: side(overview?.total_shots, 'whole'),
    shotsOnTarget: side(overview?.shots_on_target, 'whole'),
  }
  const wrong = Object.entries(figures)
    .filter(([, figure]) => figure === undefined)
    .map(([name]) => name)

  if (wrong.length > 0) {
    return { reason: `a number is not valid (${wrong.join(', ')})` }
  }

  const { bigChances, corners, expectedGoals, fouls, offsides, possession, shots, shotsOnTarget } = figures as {
    [Name in keyof typeof figures]: { against: null | number; for: null | number }
  }
  const decimal = (value: null | number) => (value === null ? null : value.toFixed(2))
  const numbers: Numbers = {
    bigChancesAgainst: bigChances.against,
    bigChancesFor: bigChances.for,
    cornersAgainst: corners.against,
    cornersFor: corners.for,
    expectedGoalsAgainst: decimal(expectedGoals.against),
    expectedGoalsFor: decimal(expectedGoals.for),
    foulsAgainst: fouls.against,
    foulsFor: fouls.for,
    offsidesAgainst: offsides.against,
    offsidesFor: offsides.for,
    possessionAgainst: possession.against,
    possessionFor: possession.for,
    shotsAgainst: shots.against,
    shotsFor: shots.for,
    shotsOnTargetAgainst: shotsOnTarget.against,
    shotsOnTargetFor: shotsOnTarget.for,
  }

  return Object.values(numbers).every((value) => value === null) ? { reason: 'the file has no numbers' } : numbers
}

/** Writes the rows and returns the lines for the log, the line with the numbers last. */
async function importMatchStatistics(
  db: Parameters<Parameters<ReturnType<typeof connect>['db']['transaction']>[0]>[0],
  list: readonly StatsApiListMatch[],
  files: ReadonlyMap<string, StatsApiMatchStatistics>,
  stoppedMatches: Readonly<Record<string, string>>,
): Promise<string[]> {
  const lines: string[] = []
  const counts: MatchStatisticsCounts = { missing: 0, read: files.size, skipped: new Map(), unchanged: 0, written: 0 }
  const seasons = [...new Set(list.map((match) => match.season))]
  const rows: MatchRow[] = await db.select().from(matches).where(inArray(matches.season, seasons))
  const stored = new Map(
    rows.length === 0
      ? []
      : (
          await db
            .select()
            .from(matchStatistics)
            .where(
              inArray(
                matchStatistics.matchId,
                rows.map((row) => row.id),
              ),
            )
        ).map((row) => [row.matchId, row]),
  )

  for (const match of list) {
    const { label, row, scoreDiffers } = findRow(rows, match, stoppedMatches)
    const skip = (key: string, line = key) => {
      counts.skipped.set(key, (counts.skipped.get(key) ?? 0) + 1)
      lines.push(`skipped ${label}: ${line}`)
    }

    if (row === undefined) {
      if (scoreDiffers) {
        skip('with another result', 'the result differs from ours')
      } else {
        skip('not in the database', 'it is not in the database')
      }
      continue
    }

    const file = files.get(match.id)

    if (file === undefined) {
      skip('without a file', 'the service has no statistics file for it')
      continue
    }

    const existing = stored.get(row.id)

    if (existing !== undefined && existing.source !== statsApiReportSource) {
      skip('with a row of another source', `it has a row from ${existing.source} already`)
      continue
    }

    const numbers = deriveNumbers(file, row.home)

    if ('reason' in numbers) {
      skip(numbers.reason.startsWith('a number') ? 'with an invalid number' : 'without numbers', numbers.reason)
      continue
    }
    if (existing !== undefined && sameNumbers(existing, numbers)) {
      counts.unchanged += 1
      continue
    }

    await db
      .insert(matchStatistics)
      .values({ ...numbers, matchId: row.id, source: statsApiReportSource })
      .onDuplicateKeyUpdate({ set: { ...numbers, source: statsApiReportSource } })
    counts.written += 1
  }

  const missing = describeMissingMatches(rows, list, stoppedMatches)

  counts.missing = missing.length
  lines.push(...missing, formatMatchStatisticsCounts(counts))

  return lines
}

/**
 * A figure of the file for one side: a whole number, or for the expected goals any number, and
 * 0 or more. Empty when the file has none, undefined when the number is wrong.
 */
function readFigure(value: unknown, kind: 'decimal' | 'percentage' | 'whole'): null | number | undefined {
  if (value === undefined || value === null) {
    return null
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return undefined
  }
  if (kind !== 'decimal' && !Number.isInteger(value)) {
    return undefined
  }

  return kind === 'percentage' && value > 100 ? undefined : value
}

/** Whether a stored row already has these numbers. */
function sameNumbers(row: typeof matchStatistics.$inferSelect, numbers: Numbers): boolean {
  return (Object.keys(numbers) as (keyof Numbers)[]).every((key) => row[key] === numbers[key])
}
