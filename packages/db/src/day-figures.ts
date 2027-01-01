// The counts of one day of the fans and the messages, for the daily report of the importer
// (#3029) and the card Gisteren of the admin (issue 3062). They are numbers only: no query here
// reads a screen name, an address or a text.
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core'

import { and, count, eq, gte, isNull, lt, type SQL } from 'drizzle-orm'

import type { Database } from './client.ts'

import {
  coachRatings,
  fantasyPicks,
  playerRatings,
  predictions,
  quizEntries,
  readerMessages,
  supporters,
  supporterStories,
} from './schema.ts'
import { amsterdamTime } from './send-reminders.ts'

/** A day as moments: from `start` up to `end`, without `end`. */
export type Period = { end: Date; start: Date }

export type ReportFigures = Awaited<ReturnType<typeof countFigures>>

const hour = 60 * 60 * 1000

/** The moment a Dutch day starts, in summer and in winter time. */
function midnight(date: string) {
  const utc = Date.parse(`${date}T00:00:00Z`)

  // The Netherlands is one or two hours ahead, and the clock changes after midnight.
  return [1, 2]
    .map((ahead) => new Date(utc - ahead * hour))
    .find((moment) => {
      const local = amsterdamTime(moment)

      return local.date === date && local.hour === 0
    })!
}

const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 24 * hour).toISOString().slice(0, 10)

/** The Dutch date before the one of `now`, and the moments it lasts from and to. */
export function yesterdayOf(now: Date): Period & { date: string } {
  const today = amsterdamTime(now).date
  const date = shift(today, -1)

  return { date, end: midnight(today), start: midnight(date) }
}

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
