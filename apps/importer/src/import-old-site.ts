// The command that reads the match data of the old fansite (1990 to 2007) into the database:
// `pnpm run import:old-site`, and on the host `import.mjs --old-site`. It reads the files in
// `apps/importer/data/oude-fansite` (see `old-site-file.ts`) and never the old database, which
// production can't reach, and runs its steps one after the other in a fixed order: a match
// hangs on a club and a goal on a match. Every step writes only what differs from the database
// and says how many rows it made, changed, left as they were and skipped, so a second run
// changes nothing. A step is one entry of `oldSiteSteps`.
//
// The command checks the files before it connects, takes the lock of the import for the whole
// run, and writes a line for each step. With `--dry-run` it does the same inside a transaction
// that it rolls back, so the numbers are what a real run would write, and nothing is written.
//
// The step `jubileumboek` reads the files of the centenary book from the folder of
// `CENTENARY_BOOK_FOLDER`, outside the repository. The log on the host is public, so the lines
// about the book only count; `--book-details` names the matches and the players. With
// `--book-list` that step also writes a list of what the book replaces into the same folder,
// a file for each season, on a dry run too.
import type { Database } from '@fansite/db/client'

import { lockNameFor, withLock } from '@fansite/db/lock'
import { applyOpponentChoices } from '@fansite/db/opponent-choices'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { CentenaryBookSeason } from './centenary-book-file.ts'
import type { OldSiteData } from './old-site-file.ts'
import type { OldSiteContext, OldSiteDatabase, OldSiteStep, OldSiteStepReport } from './old-site-step.ts'

import { compareCentenaryBook, formatCentenaryBookCheck, statisticsSeasonsOf } from './centenary-book-check.ts'
import { centenaryBookFolderOf, describeCentenaryBookError, readCentenaryBookOf } from './centenary-book-file.ts'
import { importCentenaryBook, withoutCentenaryBookMatches } from './centenary-book.ts'
import { connect } from './connect.ts'
import { createFetcher, type Fetcher } from './fetcher.ts'
import { wikipediaOrigin } from './import-matches.ts'
import { buildOldSiteCheck, formatOldSiteCheck } from './old-site-check.ts'
import { importOldSiteClubs, oldSiteClubIds } from './old-site-clubs.ts'
import { importOldSiteCompleteness } from './old-site-completeness.ts'
import { compareCrossTables, crossTableSeasonsOf, fetchCrossTables } from './old-site-cross-tables.ts'
import { importOldSiteFantest } from './old-site-fantest.ts'
import { oldSiteDataFolder, readOldSiteData } from './old-site-file.ts'
import { importOldSiteGoals } from './old-site-goals.ts'
import { importOldSiteLineups } from './old-site-lineups.ts'
import { importListedResults } from './old-site-listed-results.ts'
import { importOldSiteMatches } from './old-site-matches.ts'
import { importOldSiteOpponentGoals } from './old-site-opponent-goals.ts'
import { importOldSitePersonFacts } from './old-site-person-facts.ts'
import { importOldSitePersons, type TitleLookup, wikipediaTitleLookup } from './old-site-persons.ts'
import { importOldSitePlayers } from './old-site-players.ts'
import { importOldSitePredictions } from './old-site-predictions.ts'
import { importOldSiteCoachRatings, importOldSiteRatings, importOldSiteSeasonRatings } from './old-site-ratings.ts'
import { importOldSiteMatchReports } from './old-site-reports.ts'
import { importRenamedPlayers } from './renamed-players.ts'
import { robotsStoreFor } from './robots-store.ts'
import { describeError } from './text.ts'

/** What the command says when a run holds the lock of the import. */
const lockBusy =
  'An import is still running on this database, so this command does nothing. Try again in a few minutes.'

/** What the command says when it gets a wrong argument. */
export const oldSiteUsage =
  'Usage: pnpm run import:old-site [--dry-run | --report] [--book-details] [--book-list, not with --report]'

/** Thrown to roll back the transaction of a dry run; it is no fault. */
class DryRunDone extends Error {}

/**
 * Runs a step of the archive on the matches of the files that the centenary book doesn't have,
 * with one line for the log about those it leaves alone.
 */
const withoutTheBook =
  (run: OldSiteStep['run']): OldSiteStep['run'] =>
  async (db, data, context) => {
    const { line, matches } = await withoutCentenaryBookMatches(db, data.matches, data.clubs)
    const report = await run(db, { ...data, matches }, context)

    if (line !== null) {
      report.lines.unshift(line)
    }

    return report
  }

/** The steps, in the order they run. A step may use what the steps before it wrote. */
export const oldSiteSteps: readonly OldSiteStep[] = [
  { name: 'clubs', run: (db, data) => importOldSiteClubs(db, data.clubs) },
  // Before the steps that match a name, so that they see the names of now.
  { name: 'schrijfwijzen', run: (db) => importRenamedPlayers(db) },
  {
    name: 'matches',
    run: withoutTheBook(async (db, data, context) =>
      importOldSiteMatches(
        db,
        data.matches,
        data.clubs,
        await oldSiteClubIds(db, data.clubs),
        new Date(),
        context.crossTables,
      ),
    ),
  },
  { name: 'spelers', run: (db, data) => importOldSitePlayers(db, data.matches, data.players) },
  { name: 'doelpunten', run: withoutTheBook((db, data) => importOldSiteGoals(db, data.matches, data.players)) },
  { name: 'uitslagenlijst', run: withoutTheBook((db, data) => importListedResults(db, data.matches)) },
  { name: 'opstellingen', run: withoutTheBook((db, data) => importOldSiteLineups(db, data.matches, data.players)) },
  { name: 'personen', run: (db, _data, context) => importOldSitePersons(db, context.titles) },
  { name: 'doelpunten tegen ons', run: (db) => importOldSiteOpponentGoals(db) },
  { name: 'linie en land', run: (db, data) => importOldSitePersonFacts(db, data.matches, data.players) },
  { name: 'cijfers', run: (db, data) => importOldSiteRatings(db, data) },
  { name: 'trainercijfers', run: (db, data) => importOldSiteCoachRatings(db, data) },
  { name: 'voorspellingen', run: (db, data) => importOldSitePredictions(db, data) },
  { name: 'fantest', run: (db, data) => importOldSiteFantest(db, data.fantest) },
  { name: 'seizoencijfers', run: (db, data) => importOldSiteSeasonRatings(db, data) },
  { name: 'reports', run: (db, data) => importOldSiteMatchReports(db, data) },
  {
    // Its own words for a failure: those of the error name matches and players.
    describeFailure: (error, { bookDetails = false }) => describeCentenaryBookError(error, bookDetails),
    name: 'jubileumboek',
    run: (db, _data, { book, bookDetails = false, bookList = false }) =>
      importCentenaryBook(db, book, { details: bookDetails, list: bookList }),
  },
  // After the book, so the score of a squad is counted from the matches as the run leaves them.
  { name: 'selecties', run: (db) => importOldSiteCompleteness(db, new Date()) },
]

export type OldSiteImportOptions = {
  /** Names the matches and players of the centenary book in the lines (`--book-details`). */
  bookDetails?: boolean
  /** Writes the list of what the centenary book replaces (`--book-list`). */
  bookList?: boolean
  /** Gets the cross tables of Wikipedia (#1622). By default the real ones. */
  crossTables?: OldSiteContext['crossTables']
  /** Shows what the run would do, and writes nothing. */
  dryRun?: boolean
  /** The environment, for `CENTENARY_BOOK_FOLDER`. */
  env?: Record<string, string | undefined>
  /** The folder with the files, by default the one next to `import.mjs`. */
  folder?: string | URL
  /** The steps to run. By default `oldSiteSteps`. */
  steps?: readonly OldSiteStep[]
  /** Asks Wikipedia about a title. By default the real one, made at the first title. */
  titles?: TitleLookup
  /** Where the lines go. */
  write?: (line: string) => void
}

export type OldSiteReportOptions = {
  /** Names the matches and players of the centenary book in the lines (`--book-details`). */
  bookDetails?: boolean
  /** The environment, for `CENTENARY_BOOK_FOLDER`. */
  env?: Record<string, string | undefined>
  /** Gets the pages with the cross tables. By default the fetcher of the import. */
  fetcher?: Fetcher
  /** The folder with the files, by default the one next to `import.mjs`. */
  folder?: string | URL
  /** Where the pages are. By default the Dutch Wikipedia. */
  origin?: string
  /** The wait between two requests, in milliseconds. */
  pause?: number
  /** The day on the report, as `2026-11-08`. By default today in Amsterdam. */
  today?: string
  /** Where the report goes. */
  write?: (text: string) => void
}

/**
 * Where the files are: next to the bundle `import.mjs` on the host (`data/oude-fansite`, put
 * there by `pnpm --filter site assemble`), else in the repository.
 */
export function defaultOldSiteFolder(): URL {
  const besideBundle = new URL('./data/oude-fansite/', import.meta.url)

  return existsSync(besideBundle) ? besideBundle : oldSiteDataFolder
}

/** The line for the log about one step. */
export function formatStepReport(name: string, report: OldSiteStepReport): string {
  return [
    `Old site, step ${name}: ${report.created} new, ${report.changed} updated, ${report.unchanged} unchanged, ${report.skipped} skipped`,
    ...report.lines.map((line) => `  ${line}`),
  ].join('\n')
}

/**
 * Reads the files and runs the steps, the first one first. The files are read and checked
 * before the command connects, so a file that does not fit stops it before it writes anything.
 * Each step runs in a transaction of its own and the run stops at the first step that fails: a
 * step that is done stays done, and the step that failed leaves nothing behind. With `dryRun`
 * all the steps share one transaction that is rolled back at the end.
 *
 * Returns the exit code: 0 when every step ran, 1 for a wrong argument, files that don't fit, a
 * run that holds the lock and a step that failed.
 */
export async function runOldSiteImport(
  databaseUrl: string,
  {
    bookDetails = false,
    bookList = false,
    crossTables,
    dryRun = false,
    env = process.env,
    folder = defaultOldSiteFolder(),
    steps = oldSiteSteps,
    titles,
    write = console.log,
  }: OldSiteImportOptions = {},
): Promise<number> {
  let data: OldSiteData
  let book: CentenaryBookSeason[] | undefined
  let bookFolder: string | undefined

  try {
    data = await readOldSiteData(folder)
  } catch (error) {
    write(`The files of the old fansite can't be used, so nothing was written. ${describeError(error)}`)

    return 1
  }

  try {
    book = await readCentenaryBookOf(env)
    bookFolder = centenaryBookFolderOf(env)
  } catch (error) {
    write(
      `The files of the centenary book can't be used, so nothing was written. ${describeCentenaryBookError(error, bookDetails)}`,
    )

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  const writeBookFile = (name: string, content: string) =>
    // A step only asks for a file when it read the folder.
    writeFile(path.join(bookFolder!, name), content, 'utf8')
  const context: OldSiteContext = {
    book,
    bookDetails,
    bookList,
    crossTables: crossTables ?? realCrossTables(db),
    titles: titles ?? realTitles(db),
  }
  const prefix = dryRun ? 'Dry run, nothing is written. ' : ''

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      if (!dryRun) {
        return runSteps(db, data, steps, write, context, writeBookFile, dryRun)
      }

      let code = 0

      try {
        await db.transaction(async (transaction) => {
          code = await runSteps(transaction, data, steps, write, context, writeBookFile, dryRun)
          throw new DryRunDone()
        })
      } catch (error) {
        if (!(error instanceof DryRunDone)) {
          throw error
        }
      }

      return code
    })

    if (!run.ran) {
      write(lockBusy)

      return 1
    }

    write(`${prefix}Old site: ${run.result === 0 ? `${steps.length} of ${steps.length} steps done.` : 'stopped.'}`)

    return run.result
  } finally {
    await close()
  }
}

/**
 * The check report (#880): reads the files and the database and writes the report as Markdown.
 * It writes nothing to the database, takes no lock (it only reads) and does not run the steps.
 * For each season of a league in the files it asks Wikipedia for the page with the cross table
 * (#976), and for each season of the centenary book for the page of the season. Its
 * fetcher keeps robots.txt in memory and not in the database, so the report still writes
 * nothing, and files without a league match ask for nothing. A page that fails is a season
 * without a comparison in the report, never a failed report. Returns the exit code: 0 when the
 * report is written, 1 when the files can't be used.
 */
export async function runOldSiteReport(
  databaseUrl: string,
  {
    bookDetails = false,
    env = process.env,
    fetcher,
    folder = defaultOldSiteFolder(),
    origin = wikipediaOrigin,
    pause,
    today = amsterdamToday(),
    write = (text) => process.stdout.write(text),
  }: OldSiteReportOptions = {},
): Promise<number> {
  let data: OldSiteData
  let book: CentenaryBookSeason[]

  try {
    data = await readOldSiteData(folder)
  } catch (error) {
    console.error(`The files of the old fansite can't be used, so there is no report. ${describeError(error)}`)

    return 1
  }

  try {
    book = (await readCentenaryBookOf(env)) ?? []
  } catch (error) {
    console.error(
      `The files of the centenary book can't be used, so there is no report. ${describeCentenaryBookError(error, bookDetails)}`,
    )

    return 1
  }

  const { close, db } = connect(databaseUrl)

  try {
    const seasons = crossTableSeasonsOf(data)
    const asking = fetcher ?? createFetcher()
    const pages = seasons.length === 0 ? [] : await fetchCrossTables(asking, origin, seasons, pause)
    const bookSeasons = statisticsSeasonsOf(book)
    // The pages of the seasons of the book, after those of the cross tables.
    const bookPages = bookSeasons.length === 0 ? [] : await fetchCrossTables(asking, origin, bookSeasons, pause)

    write(
      formatOldSiteCheck(await buildOldSiteCheck(db, data), today, await compareCrossTables(db, pages), {
        bookDetails,
      }) + formatCentenaryBookCheck(compareCentenaryBook(book, bookPages), { details: bookDetails }),
    )

    return 0
  } finally {
    await close()
  }
}

/** Today in Amsterdam as `2026-11-08`. */
function amsterdamToday(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })
}

/** Gets the cross tables from the Dutch Wikipedia. Its fetcher is made at the first season. */
function realCrossTables(db: Database & OldSiteDatabase): NonNullable<OldSiteContext['crossTables']> {
  return (seasons) => fetchCrossTables(createFetcher({ robots: robotsStoreFor(db) }), wikipediaOrigin, seasons)
}

/** The lookup that asks the Dutch Wikipedia. Its fetcher is made at the first title. */
function realTitles(db: Database & OldSiteDatabase): TitleLookup {
  let lookup: TitleLookup | undefined

  return (title) => {
    lookup ??= wikipediaTitleLookup(createFetcher({ robots: robotsStoreFor(db) }), wikipediaOrigin)

    return lookup(title)
  }
}

/** Runs the steps in order; each in a transaction of its own. Returns the exit code. */
async function runSteps(
  db: OldSiteDatabase,
  data: OldSiteData,
  steps: readonly OldSiteStep[],
  write: (line: string) => void,
  context: OldSiteContext,
  writeBookFile: (name: string, content: string) => Promise<void>,
  dryRun: boolean,
): Promise<number> {
  for (const step of steps) {
    try {
      const report = await db.transaction(async (transaction) => {
        const done = await step.run(transaction, data, context)

        // A step can write goals or line-ups of opponents again: the choices of the editors go
        // onto them again (#2356, #2392).
        await applyOpponentChoices(transaction)

        return done
      })

      write(formatStepReport(step.name, report))

      for (const file of report.files ?? []) {
        try {
          await writeBookFile(file.name, file.content)
        } catch {
          // The message of the error holds the path of the folder, which stays out of the log.
          const stored = dryRun
            ? ''
            : ' What the step did is stored. Run the command again for the list and the steps after it; a value of the editors that this run set back will not be in it.'

          write(
            `Old site, step ${step.name}: ${file.name} could not be written into the folder of the centenary book.${stored}`,
          )

          return 1
        }
      }
    } catch (error) {
      const failure = step.describeFailure?.(error, context) ?? describeError(error)

      write(`Old site, step ${step.name}: not done, nothing was changed by it. ${failure}`)

      return 1
    }
  }

  return 0
}
