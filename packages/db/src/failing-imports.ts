// What fails in the importer now and what it did on a day, with the rules of the daily report
// (issues 3031 and 3063). The report mails it and the page Site › Stand shows it.
import { and, count, eq, gte, lt } from 'drizzle-orm'

import type { Database } from './client.ts'

import { feeds, importAlerts, importRuns, sources } from './schema.ts'
import { seasonOf } from './season.ts'
import { amsterdamTime } from './send-reminders.ts'

/** What the mail calls a feed: the source it belongs to. */
export function feedSubject(feed: { id: number; sourceName: string }) {
  return { label: `De feed van ${feed.sourceName}`, subject: `feed:${feed.id}` }
}

/** What the mail calls the import of the matches of a season. */
export function matchesSubject(season: string) {
  return { label: `De import van de wedstrijden ${season}`, subject: `matches:${season}` }
}

/** What the mail calls the import of the squad of a season. */
export function squadSubject(season: string) {
  return { label: `De import van de selectie ${season}`, subject: `squad:${season}` }
}

/** What the mail calls the daily clean-ups of personal data. */
export const cleanUpSubjects = {
  readerMessages: {
    label: 'Het opruimen van berichten van bezoekers',
    subject: 'clean-up:reader-messages',
  },
  supporters: { label: 'Het opruimen van accounts van fans', subject: 'clean-up:supporters' },
}

/** The nightly backup, which reports to the same alerts as the imports. */
export const backupSubject = { label: 'De back-up van de database', subject: 'backup' }

/** One import that fails now. */
export type FailingImport = {
  error: null | string
  label: string
  /** The name of the source for a feed, and the label for all else. */
  name: string
  since: Date
  /** How many runs in a row it failed. */
  times: number
}

const hour = 60 * 60 * 1000

/** The runs of the importer that started in the period, without those that found one busy. */
export async function countImportRuns(db: Database, { end, start }: { end: Date; start: Date }) {
  const [row] = await db
    .select({ count: count() })
    .from(importRuns)
    .where(and(gte(importRuns.startedAt, start), lt(importRuns.startedAt, end), eq(importRuns.lockTaken, false)))

  return row!.count
}

/**
 * The imports that fail now (`import_alerts`), the longest failing first. A feed of a source
 * that is switched off and a season that has passed are not read any more, so what is left of
 * them is no failure. Two feeds of one source have one name: it is named once, since the first
 * of them failed.
 */
export async function readFailingImports(db: Pick<Database, 'select'>, now = new Date()): Promise<FailingImport[]> {
  const season = seasonOf(now)
  const known = [
    ...(
      await db
        .select({ id: feeds.id, sourceName: sources.name })
        .from(feeds)
        .innerJoin(sources, eq(feeds.sourceId, sources.id))
        .where(eq(sources.enabled, true))
    ).map((feed) => ({ ...feedSubject(feed), name: feed.sourceName })),
    ...[matchesSubject(season), squadSubject(season), ...Object.values(cleanUpSubjects), backupSubject].map(
      (subject) => ({ ...subject, name: subject.label }),
    ),
  ]
  const bySubject = new Map(known.map((entry) => [entry.subject, entry]))
  const alerts = await db.select().from(importAlerts).orderBy(importAlerts.failingSince)
  const failing = new Map<string, FailingImport>()

  for (const alert of alerts) {
    const entry = bySubject.get(alert.subject)

    if (entry !== undefined && !failing.has(entry.label)) {
      failing.set(entry.label, {
        error: alert.lastError,
        label: entry.label,
        name: entry.name,
        since: alert.failingSince,
        times: alert.failuresInARow,
      })
    }
  }

  return [...failing.values()]
}

/** The Dutch date before the one of `now`, and the moments it lasts from and to. */
export function yesterdayOf(now: Date): { date: string; end: Date; start: Date } {
  const today = amsterdamTime(now).date
  const date = new Date(Date.parse(`${today}T12:00:00Z`) - 24 * hour).toISOString().slice(0, 10)

  return { date, end: midnight(today), start: midnight(date) }
}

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
