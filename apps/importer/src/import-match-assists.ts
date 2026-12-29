// The command that reads the files of TheStatsAPI and stores how many assists each player of
// ours gave in every match of them with a report (#2840):
// `pnpm --filter @fansite/importer import:match-assists`, and on the host
// `import.mjs --match-assists`. The files don't say at which goal, so the report stays as it
// is, also one that an editor saved: the numbers go to `match_reported_assists`, and the site
// says how many of them count (`@fansite/db/reported-assists`). It reads the folder of
// `THESTATSAPI_FOLDER` and never asks the API. It takes the lock of the import and runs in one
// transaction; with `--dry-run` that is rolled back. A second run changes nothing.
import { lockNameFor, withLock } from '@fansite/db/lock'
import { matches, matchReportedAssists, matchReports } from '@fansite/db/schema'
import { parseEnv } from '@fansite/shared/env'
import { eq, inArray } from 'drizzle-orm'

import { connect } from './connect.ts'
import {
  DryRunDone,
  findOurPlayer,
  findRow,
  lockBusy,
  readSeasonSquad,
  type SeasonSquad,
  statsApiFolderSchema,
  statsApiPlayerAliases,
  statsApiStoppedMatches,
} from './import-match-reports.ts'
import { type ReportStore } from './store-match-report.ts'
import { describeError } from './text.ts'
import { readStatsApiData, type StatsApiData, type StatsApiMatchFiles } from './thestatsapi-files.ts'

/** What the command says when it gets a wrong argument. */
export const matchAssistsUsage = 'Usage: pnpm run import:match-assists [--dry-run]'

export type MatchAssistsOptions = {
  /** Other spellings of the names of our players, for the tests. */
  aliases?: Readonly<Record<string, string>>
  dryRun?: boolean
  env?: Record<string, string | undefined>
  /** The stopped matches, for the tests. */
  stoppedMatches?: Readonly<Record<string, string>>
  write?: (line: string) => void
}

/**
 * Returns the exit code: 0 when the step ran or there is no folder, 1 for a variable or files
 * that don't fit, a run that holds the lock and an error. A name of the files that is not in
 * the squad is a line, and its number is left out.
 */
export async function runMatchAssistsImport(
  databaseUrl: string,
  {
    aliases = statsApiPlayerAliases,
    dryRun = false,
    env = process.env,
    stoppedMatches = statsApiStoppedMatches,
    write = console.log,
  }: MatchAssistsOptions = {},
): Promise<number> {
  let data: StatsApiData

  try {
    const { THESTATSAPI_FOLDER: folder } = parseEnv(statsApiFolderSchema, env)

    if (folder === undefined) {
      write('Match assists: THESTATSAPI_FOLDER is not set, so nothing was done.')

      return 0
    }

    data = await readStatsApiData(folder)
  } catch (error) {
    write(`Match assists: nothing was written. ${describeError(error)}`)

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  const prefix = dryRun ? 'Dry run, nothing is written. ' : ''

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const lines: string[] = []

      try {
        await db.transaction(async (transaction) => {
          lines.push(...(await importMatchAssists(transaction, data, aliases, stoppedMatches)))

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
    write(`Match assists: nothing was written. ${describeError(error)}`)

    return 1
  } finally {
    await close()
  }
}

/** The assists of each of our players in the files of a match, by the name of the files. */
function assistsInFiles({ lineups, stats }: StatsApiMatchFiles, home: boolean): { assists: number; name: string }[] {
  const sheet = home ? lineups.home : lineups.away
  const names = new Map([...sheet.starting_xi, ...sheet.substitutes].map(({ id, name }) => [id, name]))

  return stats.flatMap(({ passing, player_id: id }) => {
    const name = names.get(id)
    const assists = passing?.assists ?? 0

    return name === undefined || assists === 0 ? [] : [{ assists, name }]
  })
}

/**
 * Writes the numbers of every match of the lists that has its report, and only where they
 * differ from the stored ones. Returns the lines for the log, the line with the numbers last.
 */
async function importMatchAssists(
  db: ReportStore,
  { files, matches: list }: StatsApiData,
  aliases: Readonly<Record<string, string>>,
  stoppedMatches: Readonly<Record<string, string>>,
): Promise<string[]> {
  const lines: string[] = []
  const rows = await db
    .select()
    .from(matches)
    .where(inArray(matches.season, [...new Set(list.map((match) => match.season))]))
  const reported = new Set(
    rows.length === 0
      ? []
      : (
          await db
            .select({ matchId: matchReports.matchId })
            .from(matchReports)
            .where(
              inArray(
                matchReports.matchId,
                rows.map((row) => row.id),
              ),
            )
        ).map((report) => report.matchId),
  )
  const squads = new Map<string, SeasonSquad>()
  let written = 0
  let removed = 0
  let unchanged = 0

  for (const match of list) {
    const { label, row } = findRow(rows, match, stoppedMatches)
    const matchFiles = files.get(match.id)

    if (row === undefined || matchFiles === undefined || !reported.has(row.id)) {
      continue
    }

    let squad = squads.get(match.season)

    if (squad === undefined) {
      squad = await readSeasonSquad(db, match.season)
      squads.set(match.season, squad)
    }

    const wanted = new Map<number, number>()

    for (const { assists, name } of assistsInFiles(matchFiles, row.home)) {
      const player = findOurPlayer(squad, name, aliases, true)

      if (player === undefined) {
        lines.push(`${label}: ${name} is not in the squad, so the assists are left out`)
        continue
      }
      wanted.set(player.id, (wanted.get(player.id) ?? 0) + assists)
    }

    const stored = new Map(
      (await db.select().from(matchReportedAssists).where(eq(matchReportedAssists.matchId, row.id))).map((one) => [
        one.playerId,
        one.assists,
      ]),
    )
    const changed = [...wanted].filter(([playerId, assists]) => stored.get(playerId) !== assists)
    const gone = [...stored.keys()].filter((playerId) => !wanted.has(playerId))

    unchanged += wanted.size - changed.length
    written += changed.length
    removed += gone.length

    if (changed.length === 0 && gone.length === 0) {
      continue
    }

    await db.delete(matchReportedAssists).where(eq(matchReportedAssists.matchId, row.id))

    if (wanted.size > 0) {
      await db
        .insert(matchReportedAssists)
        .values([...wanted].map(([playerId, assists]) => ({ assists, matchId: row.id, playerId })))
    }
  }

  lines.push(`Match assists: ${written} written, ${unchanged} unchanged, ${removed} removed.`)

  return lines
}
