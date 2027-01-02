import type { Database } from '@fansite/db/client'

import { blackTheme } from '@fansite/db/schema'
import { connection } from 'next/server'
import { cache } from 'react'

import { getDatabase } from './database'
import { dutchDay } from './dutch-day'

/** The `id` of the one row of `black_theme`. */
export const blackThemeId = 1

/**
 * The last day of the black theme as `2027-01-09`, or `undefined` when it is off: there is no
 * row, or its last day has passed in Dutch time.
 */
export async function readBlackThemeLastDay(db: Pick<Database, 'select'>, now = new Date()) {
  const [row] = await db.select({ lastDay: blackTheme.lastDay }).from(blackTheme)

  return row !== undefined && row.lastDay >= dutchDay(now) ? row.lastDay : undefined
}

/**
 * Whether the site is black now (issue 3081). The layout and the viewport both ask, once per
 * request, so switching it needs no deploy. A database that can't be read leaves the site as it
 * is usually, so a page that needs no data still works.
 */
export const showsBlackTheme = cache(async () => {
  // Not while Next.js builds, which has no database.
  await connection()

  try {
    return (await readBlackThemeLastDay(getDatabase().db)) !== undefined
  } catch (error) {
    // The name only: the message of a failed query can quote its values.
    console.error(`Could not read the theme (${error instanceof Error ? error.name : 'unknown error'}).`)

    return false
  }
})
