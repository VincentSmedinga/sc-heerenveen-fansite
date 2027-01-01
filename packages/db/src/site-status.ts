// The figures about how the site runs (issue 3063): the importer measures them and writes them
// to `site_status`, and the page Site › Stand reads them. The daily report names the same
// figures, so what they look like and the words for them are here, once.
import { formatTime } from '@fansite/shared/time'
import * as z from 'zod'

import type { Database } from './client.ts'

import { siteStatus } from './schema.ts'
import { amsterdamTime } from './send-reminders.ts'

/** The Dutch hour from which the daily report goes out; a dump before it is of last night. */
export const reportHour = 7

/** Memory and storage: bytes used of a limit. */
export const usageSchema = z.object({ limit: z.number().positive(), used: z.number().nonnegative() })

export type UsageValue = z.infer<typeof usageSchema>

/** The newest nightly dumps, the newest first. None when the folder holds no nightly dump. */
export const backupSchema = z.object({
  dumps: z.array(z.object({ bytes: z.number().nonnegative(), takenAt: z.iso.datetime() })),
})

export type BackupValue = z.infer<typeof backupSchema>

/** How many days of visitors are kept, up to yesterday (issue 3066). */
export const visitorDays = 13

/**
 * The visits of GoatCounter (issue 3066): the visitors of each Dutch day that is known, the
 * oldest first, and the most viewed pages of the newest. `configured` is false where
 * GoatCounter is not set up.
 */
export const visitsSchema = z.discriminatedUnion('configured', [
  z.object({ configured: z.literal(false) }),
  z.object({
    configured: z.literal(true),
    days: z.array(z.object({ date: z.iso.date(), visitors: z.number().int().nonnegative() })),
    // A path of the site only: `//` would lead to another domain.
    pages: z.array(z.object({ count: z.number().int().nonnegative(), path: z.string().regex(/^\/(?!\/)/) })),
  }),
])

/** The repository on GitHub that the site is built from. */
export const repository = 'VincentSmedinga/sc-heerenveen-fansite'

const versionSchema = z.string().regex(/^\d+\.\d+\.\d+$/)
const shaSchema = z.string().regex(/^[\da-f]{40}$/)
const resultSchema = z.enum(['passed', 'failed'])

/** The newest deploy that ran, `seen` being the newest run that was looked at. */
const deploySchema = z.object({ at: z.iso.datetime(), seen: z.string(), state: resultSchema }).nullable()

/**
 * What GitHub says about the site (issue 3065). `checkedAt` is when GitHub was last asked.
 * `running` is the commit in the file `.release` of the app and how far it is behind `main`.
 */
export const githubSchema = z.object({
  checkedAt: z.iso.datetime(),
  checks: z.enum(['passed', 'failed', 'running']).nullable(),
  deploys: z.object({ acceptance: deploySchema, production: deploySchema, storybook: deploySchema }),
  environment: z.enum(['acceptance', 'production']),
  main: z.object({ sha: shaSchema, version: versionSchema }),
  pullRequests: z.object({ dependabot: z.number().int().nonnegative(), open: z.number().int().nonnegative() }),
  release: z
    .object({
      changes: z.number().int().nonnegative(),
      number: z.number().int().positive(),
      version: versionSchema,
    })
    .nullable(),
  running: z.object({ behind: z.number().int().nonnegative(), sha: shaSchema, version: versionSchema }).nullable(),
})

export type GitHubValue = z.infer<typeof githubSchema>

/**
 * The result of the newest Lighthouse run that measured the site (issue 3065), from the notice
 * of that run. `lcp` is the median on a phone in milliseconds, and `score` the lowest score on
 * a phone.
 */
export const lighthouseResultSchema = z.object({
  fixedPassed: z.boolean(),
  lcp: z.number().int().nonnegative(),
  measuredAt: z.iso.datetime(),
  pages: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
})

export type LighthouseResult = z.infer<typeof lighthouseResultSchema>

export const lighthouseSchema = z.object({
  checkedAt: z.iso.datetime(),
  result: lighthouseResultSchema.nullable(),
  /** The newest run that was looked at. */
  runId: z.number().int().positive().nullable(),
})

export type LighthouseValue = z.infer<typeof lighthouseSchema>

/** What is known of one subject. */
export type SiteStatusRow = {
  failedAt: Date | null
  measuredAt: Date | null
  value: unknown
}

export type VisitsValue = z.infer<typeof visitsSchema>

type Executor = Pick<Database, 'insert' | 'select'>

/** Every row of the table by its subject. */
export async function readSiteStatus(db: Executor): Promise<Map<string, SiteStatusRow>> {
  const rows = await db.select().from(siteStatus)

  return new Map(
    rows.map(({ failedAt, measuredAt, subject, value }) => [
      subject,
      // MariaDB keeps JSON as text, so the driver can give it back as it was written.
      { failedAt, measuredAt, value: typeof value === 'string' ? (JSON.parse(value) as unknown) : value },
    ]),
  )
}

/** Keeps that a measurement failed. What was measured before stays. */
export async function saveFailure(db: Executor, subject: string, now: Date) {
  await db
    .insert(siteStatus)
    .values({ failedAt: now, subject })
    .onDuplicateKeyUpdate({ set: { failedAt: now } })
}

/** Keeps a measurement that worked. */
export async function saveMeasurement(db: Executor, subject: string, value: unknown, now: Date) {
  await db
    .insert(siteStatus)
    .values({ measuredAt: now, subject, value })
    .onDuplicateKeyUpdate({ set: { measuredAt: now, value } })
}

const number = new Intl.NumberFormat('nl-NL')
const fraction = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 })
const dayName = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', weekday: 'long' })

/** How much of the limit is used, in whole percents. */
export const percentOf = ({ limit, used }: UsageValue) => Math.round((used / limit) * 100)

/** "0,2 van 3 GB (7%)". */
export function usageText(usage: UsageValue) {
  const gigabytes = (bytes: number) => fraction.format(bytes / 1024 ** 3)

  return `${gigabytes(usage.used)} van ${gigabytes(usage.limit)} GB (${percentOf(usage)}%)`
}

/** "11,8 MB", or "812 KB" under a megabyte. */
export const sizeText = (bytes: number) =>
  bytes < 1024 ** 2
    ? `${number.format(Math.max(1, Math.round(bytes / 1024)))} KB`
    : `${fraction.format(bytes / 1024 ** 2)} MB`

/**
 * The newest nightly dump is the one of last night when it was made today, Dutch time. The
 * dumps of a deploy or an import are not counted (see `nightlyDumps`). `null` is no dump.
 */
export function backupText(newest: null | { bytes: number; takenAt: Date }, now: Date) {
  if (newest === null) return 'er is geen nachtelijke dump'

  const { bytes, takenAt } = newest

  if (amsterdamTime(takenAt).date !== amsterdamTime(now).date) {
    return `de nieuwste is van ${dayName.format(new Date(`${amsterdamTime(takenAt).date}T12:00:00Z`))}, ${sizeText(bytes)}`
  }

  const when = amsterdamTime(takenAt).hour < reportHour ? 'vannacht' : 'vandaag'

  return `${when} om ${formatTime(takenAt)} gelukt, ${sizeText(bytes)}`
}
