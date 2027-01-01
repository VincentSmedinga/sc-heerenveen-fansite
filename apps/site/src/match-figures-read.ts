import type { Database } from '@fansite/db/client'

import { matchStatistics } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { figuresOf } from '#src/match-figures'

import { logFailedPart } from './part-failure'

// The figures of a match for the card Cijfers (#2345), read from `match_statistics`.

/**
 * The rows of the card for the match, from the side of the home club, and where they come from:
 * or undefined when the match has no row or none of its numbers is shown. Not cached, so a row
 * the importer changes shows at once.
 */
export async function loadMatchFigures(db: Pick<Database, 'select'>, matchId: number, home: boolean) {
  const [statistics] = await db.select().from(matchStatistics).where(eq(matchStatistics.matchId, matchId))

  if (statistics === undefined) {
    return undefined
  }

  const rows = figuresOf(statistics, home)

  return rows.length === 0 ? undefined : { rows, source: statistics.source }
}

/** The figures for a page of a match, or nothing. A failed reading is logged and gives none. */
export async function readMatchFigures(matchId: number, home: boolean) {
  try {
    return await loadMatchFigures(getDatabase().db, matchId, home)
  } catch (error) {
    logFailedPart(`Could not read the figures of match ${matchId}: ${reasonOf(error)}`)

    return undefined
  }
}
