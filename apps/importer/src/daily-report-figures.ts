// The counts of the daily report (#3029). They are numbers only: no query here reads a screen
// name, an address or a text.
import type { Database } from '@fansite/db/client'
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core'

import {
  coachRatings,
  fantasyPicks,
  playerRatings,
  predictions,
  quizEntries,
  readerMessages,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { and, count, eq, gte, isNull, lt, type SQL } from 'drizzle-orm'

/** A day as moments: from `start` up to `end`, without `end`. */
export type Period = { end: Date; start: Date }

export type ReportFigures = Awaited<ReturnType<typeof countFigures>>

const within = (column: MySqlColumn, { end, start }: Period) => and(gte(column, start), lt(column, end))

/**
 * The counts of one day, and of what waits now. What someone took away again before this moment
 * is not counted.
 */
export async function countFigures(db: Database, period: Period) {
  const ratings = [
    ...(await db
      .select({ supporter: playerRatings.supporterId })
      .from(playerRatings)
      .where(within(playerRatings.createdAt, period))),
    ...(await db
      .select({ supporter: coachRatings.supporterId })
      .from(coachRatings)
      .where(within(coachRatings.createdAt, period))),
  ]
  const messages = (form: 'contact' | 'help') =>
    countRows(db, readerMessages, and(eq(readerMessages.form, form), within(readerMessages.sentAt, period)))

  return {
    fans: {
      accounts: await countRows(db, supporters),
      newAccounts: await countRows(db, supporters, within(supporters.createdAt, period)),
      picks: await countRows(db, fantasyPicks, within(fantasyPicks.createdAt, period)),
      predictions: await countRows(db, predictions, within(predictions.createdAt, period)),
      quizEntries: await countRows(db, quizEntries, within(quizEntries.submittedAt, period)),
      // A grade of a closed account has no supporter any more: it counts as a grade only.
      raters: new Set(ratings.map((row) => row.supporter).filter((supporter) => supporter !== null)).size,
      ratings: ratings.length,
      stories: await countRows(db, supporterStories, within(supporterStories.submittedAt, period)),
      storiesWaiting: await countRows(db, supporterStories, eq(supporterStories.status, 'waiting')),
    },
    messages: {
      contact: await messages('contact'),
      help: await messages('help'),
      open: await countRows(db, readerMessages, isNull(readerMessages.handledAt)),
    },
  }
}

async function countRows(db: Database, table: MySqlTable, where?: SQL) {
  const [row] = await db.select({ count: count() }).from(table).where(where)

  return row!.count
}
