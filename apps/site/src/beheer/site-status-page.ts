// What Site › Stand shows (issue 3063), read from the database and nowhere else: the page
// makes no request to another service and reads no file of the host.
import type { Database } from '@fansite/db/client'
import type * as z from 'zod'

import { yesterdayOf } from '@fansite/db/day-figures'
import { countImportRuns, type FailingImport, feedSubject, readFailingImports } from '@fansite/db/failing-imports'
import { dailyReports, feeds, importAlerts, matchImports, sources, squadImports, standings } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { amsterdamTime } from '@fansite/db/send-reminders'
import { backupSchema, readSiteStatus, type SiteStatusRow, usageSchema, type UsageValue } from '@fansite/db/site-status'
import { formatTime } from '@fansite/shared/time'
import { desc, eq } from 'drizzle-orm'

/** From this age the figures count as old: four runs of the importer were missed. */
export const staleAfterMs = 60 * 60 * 1000

export type Dump = { bytes: number; takenAt: Date }

/** One figure of the server: what was measured last, and whether the last try failed. */
export type Figure<Value> = {
  failed: boolean
  /** Undefined when it was never measured. */
  known: undefined | { at: Date; value: Value }
  /** Whether the importer tried to measure it at all. */
  tried: boolean
}

export type SiteStatus = {
  backup: Figure<Dump[]>
  dailyReportSentAt: Date | undefined
  /** The moment of the newest try to measure, or undefined when there never was one. */
  figuresAt: Date | undefined
  imports: {
    failing: FailingImport[]
    feeds: { at: Date | null; succeeding: number; total: number }
    matches: Date | null
    runsYesterday: number
    squad: Date | null
    /** The league table is read with the matches, so this is their time when there is one. */
    standings: Date | null
  }
  memory: Figure<UsageValue>
  storage: Figure<UsageValue>
}

const dayBefore = (date: string) => new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10)

const longDay = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dayWithYear = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
})

/** "vandaag", "gisteren" or "28 december", with the year when it is not this one. */
export function dayText(moment: Date, now: Date) {
  const date = amsterdamTime(moment).date
  const today = amsterdamTime(now).date

  if (date === today) return 'vandaag'
  if (date === dayBefore(today)) return 'gisteren'

  return (date.slice(0, 4) === today.slice(0, 4) ? longDay : dayWithYear).format(new Date(`${date}T12:00:00Z`))
}

/** "vandaag 12:45". */
export const momentText = (moment: Date, now: Date) => `${dayText(moment, now)} ${formatTime(moment)}`

/** The name of the second newest dump: the one of yesterday, or an older one. */
export function earlierDumpName({ takenAt }: Dump, now: Date) {
  return amsterdamTime(takenAt).date === dayBefore(amsterdamTime(now).date)
    ? 'Back-up van gisteren'
    : 'Back-up daarvoor'
}

/** "om 03:47, 11,7 MB", with the day when the name of the dump does not say it. */
export function earlierDumpTime(dump: Dump, now: Date) {
  const time = `om ${formatTime(dump.takenAt)}`

  return earlierDumpName(dump, now) === 'Back-up van gisteren' ? time : `${dayText(dump.takenAt, now)} ${time}`
}

export function figureOf<Value>(row: SiteStatusRow | undefined, schema: z.ZodType<Value>): Figure<Value> {
  const value = schema.safeParse(row?.value)
  const known = row?.measuredAt && value.success ? { at: row.measuredAt, value: value.data } : undefined
  const failedAt = row?.failedAt ?? null
  const failed = failedAt !== null && (!row?.measuredAt || failedAt > row.measuredAt)

  return { failed, known, tried: row !== undefined }
}

const latest = (moments: (Date | null | undefined)[]) =>
  moments.reduce<Date | undefined>(
    (newest, moment) => (moment && (!newest || moment > newest) ? moment : newest),
    undefined,
  )

const dumpsSchema = backupSchema.transform(({ dumps }) =>
  dumps.map(({ bytes, takenAt }) => ({ bytes, takenAt: new Date(takenAt) })),
)

export async function readSiteStatusPage(db: Database, now: Date): Promise<SiteStatus> {
  const rows = await readSiteStatus(db)
  const season = seasonOf(now)
  const failing = await readFailingImports(db, now)
  const feedRows = await db
    .select({ id: feeds.id, lastSuccessAt: feeds.lastSuccessAt })
    .from(feeds)
    .innerJoin(sources, eq(feeds.sourceId, sources.id))
    .where(eq(sources.enabled, true))
  const [matches] = await db.select().from(matchImports).where(eq(matchImports.season, season))
  const [squad] = await db.select().from(squadImports).where(eq(squadImports.season, season))
  const [table] = await db
    .select({ season: standings.season })
    .from(standings)
    .where(eq(standings.season, season))
    .limit(1)
  const [report] = await db.select().from(dailyReports).orderBy(desc(dailyReports.day)).limit(1)
  // Every feed with an alert, also the second of a source that is named once.
  const alerts = await db.select({ subject: importAlerts.subject }).from(importAlerts)
  const failingFeeds = new Set(alerts.map(({ subject }) => subject))
  const measured = ['memory', 'storage', 'backup'].map((subject) => rows.get(subject))

  return {
    backup: figureOf(rows.get('backup'), dumpsSchema),
    dailyReportSentAt: report?.sentAt,
    figuresAt: latest(measured.flatMap((row) => [row?.measuredAt, row?.failedAt])),
    imports: {
      failing,
      feeds: {
        at: latest(feedRows.map(({ lastSuccessAt }) => lastSuccessAt)) ?? null,
        succeeding: feedRows.filter(({ id }) => !failingFeeds.has(feedSubject({ id, sourceName: '' }).subject)).length,
        total: feedRows.length,
      },
      matches: matches?.lastSuccessAt ?? null,
      runsYesterday: await countImportRuns(db, yesterdayOf(now)),
      squad: squad?.lastSuccessAt ?? null,
      standings: table === undefined ? null : (matches?.lastSuccessAt ?? null),
    },
    memory: figureOf(rows.get('memory'), usageSchema),
    storage: figureOf(rows.get('storage'), usageSchema),
  }
}
