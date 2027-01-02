import type { Database } from '@fansite/db/client'

import { blackTheme } from '@fansite/db/schema'
import { connection } from 'next/server'
import { cache } from 'react'

import { getDatabase } from './database'
import { dutchDay } from './dutch-day'

/** The `id` of the one row of `black_theme`. */
export const blackThemeId = 1

/**
 * The black theme while it is on, with its last day as `2027-01-09` and the text of the bar
 * under the menu (empty for no bar). `undefined` when it is off: there is no row, or its last
 * day has passed in Dutch time.
 */
export async function readBlackTheme(db: Pick<Database, 'select'>, now = new Date()) {
  const [row] = await db.select({ lastDay: blackTheme.lastDay, message: blackTheme.message }).from(blackTheme)

  return row !== undefined && row.lastDay >= dutchDay(now) ? row : undefined
}

/**
 * The black theme as it is now (issue 3081). The layout and the viewport both ask, once per
 * request, so switching it needs no deploy. A database that can't be read leaves the site as it
 * is usually, so a page that needs no data still works.
 */
export const currentBlackTheme = cache(async () => {
  // Not while Next.js builds, which has no database.
  await connection()

  try {
    return await readBlackTheme(getDatabase().db)
  } catch (error) {
    // The name only: the message of a failed query can quote its values.
    console.error(`Could not read the theme (${error instanceof Error ? error.name : 'unknown error'}).`)

    return undefined
  }
})
