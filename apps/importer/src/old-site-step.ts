import type { Database } from '@fansite/db/client'

import type { CentenaryBookSeason } from './centenary-book-file.ts'
import type { CrossTableSeason, FetchedCrossTable } from './old-site-cross-tables.ts'
import type { OldSiteData } from './old-site-file.ts'
import type { TitleLookup } from './old-site-persons.ts'

/** What a step may use besides the database and the files. */
export type OldSiteContext = {
  /**
   * The seasons of the files of the centenary book, or nothing when
   * `CENTENARY_BOOK_FOLDER` is not set. Only the step `jubileumboek` uses them.
   */
  book?: readonly CentenaryBookSeason[] | undefined
  /** Whether that step names matches and players in its lines, or only counts them. */
  bookDetails?: boolean
  /** Whether that step also lists what the book replaces, in a file for each season. */
  bookList?: boolean
  /**
   * Gets the cross tables of Wikipedia of the seasons asked for (#1622). Only the step
   * `matches` uses it, and only when a match of a league has nothing recorded.
   */
  crossTables?: (seasons: readonly CrossTableSeason[]) => Promise<FetchedCrossTable[]>
  /** Asks Wikipedia about a title. Only the step `personen` uses it. */
  titles: TitleLookup
}

/** What a step writes through: the connection, or the transaction of a dry run. */
export type OldSiteDatabase = Pick<Database, 'delete' | 'insert' | 'select' | 'transaction' | 'update'>

/**
 * One step of `import.mjs --old-site`. `run` gets the connection (a transaction when the run is
 * a dry run) and everything in the files. It writes only what differs from the database, so a
 * second run changes nothing, and it never reads the old database: production can't reach it.
 */
export type OldSiteStep = {
  /** What the log says of a failure of the step, by default `describeError`. */
  describeFailure?: (error: unknown, context: OldSiteContext) => string
  /** The name in the log, such as `clubs`, `spelers` or `selecties`. */
  name: string
  run: (db: OldSiteDatabase, data: OldSiteData, context: OldSiteContext) => Promise<OldSiteStepReport>
}

/** What a step of the import of the old site did, in numbers and in lines for the log. */
export type OldSiteStepReport = {
  /** Rows that existed and were changed. */
  changed: number
  /** Rows that were made. */
  created: number
  /**
   * Files the step asks to be written into the folder of the centenary book, once what it did
   * is stored.
   */
  files?: { content: string; name: string }[]
  /** A line for each thing worth reading: a new club, a linked club, a skipped row. */
  lines: string[]
  /** Rows the step could not use, each with a line that says why. */
  skipped: number
  /** Rows that existed and are as the files say. */
  unchanged: number
}
