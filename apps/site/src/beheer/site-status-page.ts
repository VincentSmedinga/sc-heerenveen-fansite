// What Site › Stand shows (issue 3063) and what is wrong in it (issue 3064), read from the
// database and nowhere else: the pages make no request to another service and read no file of
// the host.
import type { Database } from '@fansite/db/client'
import type * as z from 'zod'

import { yesterdayOf } from '@fansite/db/day-figures'
import {
  backupSubject,
  countImportRuns,
  type FailingImport,
  feedSubject,
  readFailingImports,
} from '@fansite/db/failing-imports'
import { dailyReports, feeds, importAlerts, matchImports, sources, squadImports, standings } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { amsterdamTime } from '@fansite/db/send-reminders'
import {
  backupSchema,
  githubSchema,
  type GitHubValue,
  lighthouseSchema,
  type LighthouseValue,
  percentOf,
  readSiteStatus,
  reportHour,
  type SiteStatusRow,
  usageSchema,
  type UsageValue,
} from '@fansite/db/site-status'
import { formatTime } from '@fansite/shared/time'
import { desc, eq } from 'drizzle-orm'

import { releaseNotes } from '#src/release-notes'

/** From this age the figures count as old: four runs of the importer were missed. */
export const staleAfterMs = 60 * 60 * 1000

/** Memory or storage above this percentage is a fault. */
export const fullAbove = 80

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
  /** The moment of the newest try to measure the server, undefined when there never was one. */
  figuresAt: Date | undefined
  github: Figure<GitHubValue>
  imports: {
    failing: FailingImport[]
    feeds: { at: Date | null; succeeding: number; total: number }
    matches: Date | null
    runsYesterday: number
    squad: Date | null
    /** The league table is read with the matches, so this is their time when there is one. */
    standings: Date | null
  }
  lighthouse: Figure<LighthouseValue>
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

/** `failed` is the alert of the nightly run, `missing` that the folder holds no fresh dump. */
export type BackupState = { since: Date | undefined; state: 'missing' } | { state: 'failed' | 'good' | 'unknown' }

/** What each deploy is called. `deployKeys` has the order in which they are named. */
export const deployNames = { acceptance: 'acceptatie', production: 'productie', storybook: 'Storybook' } as const

export type DeployKey = keyof typeof deployNames

export const deployKeys: readonly DeployKey[] = ['production', 'acceptance', 'storybook']

export type FailedDeploy = { at: Date; key: DeployKey }

export type SiteFaults = {
  backup: BackupState
  /**
   * Of GitHub, also what was known when it does not answer: a failed deploy stays failed until
   * GitHub says otherwise.
   */
  checksFailed: boolean
  deploys: FailedDeploy[]
  /** Whether GitHub says nothing new. */
  githubUnknown: boolean
  /** The imports that fail now, without the backup: `backup` says how that one stands. */
  imports: FailingImport[]
  memory: UsageState
  /** The fixed checks of the newest Lighthouse run, or unknown when there is none. */
  speed: 'failed' | 'good' | 'unknown'
  /** The time of the newest figures when they count as old. */
  staleSince: Date | undefined
  storage: UsageState
}

/** What is known of one figure of the server. */
export type UsageState = { at: Date; percent: number; state: 'full' } | { state: 'good' } | { state: 'unknown' }

/** "om 12:45" today, and "gisteren om 23:00" or "28 december om 10:00" for an older day. */
export function clockText(moment: Date, now: Date) {
  const day = dayText(moment, now)
  const time = `om ${formatTime(moment)}`

  return day === 'vandaag' ? time : `${day} ${time}`
}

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
    github: figureOf(rows.get('github'), githubSchema),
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
    lighthouse: figureOf(rows.get('lighthouse'), lighthouseSchema),
    memory: figureOf(rows.get('memory'), usageSchema),
    storage: figureOf(rows.get('storage'), usageSchema),
  }
}

/**
 * What is wrong with the site, for Site › Stand and the start of the admin. Old figures say
 * nothing about the server any more, so then those are unknown and `staleSince` is the fault.
 * A failing import is read from the database and stays known.
 */
export function siteFaults(status: SiteStatus, now: Date): SiteFaults {
  const { figuresAt } = status
  const stale = figuresAt !== undefined && now.getTime() - figuresAt.getTime() > staleAfterMs
  const imports = status.imports.failing.filter(({ label }) => label !== backupSubject.label)
  const backupAlert = imports.length < status.imports.failing.length

  const github = status.github.known?.value
  const speed = status.lighthouse.known?.value.result

  return {
    backup: backupAlert ? { state: 'failed' } : stale ? { state: 'unknown' } : backupState(status.backup, now),
    checksFailed: github?.checks === 'failed',
    deploys: failedDeploys(github),
    githubUnknown: status.github.failed || github === undefined,
    imports,
    memory: stale ? { state: 'unknown' } : usageState(status.memory),
    speed: status.lighthouse.failed || !speed ? 'unknown' : speed.fixedPassed ? 'good' : 'failed',
    staleSince: stale ? figuresAt : undefined,
    storage: stale ? { state: 'unknown' } : usageState(status.storage),
  }
}

/** "De cijfers zijn van 09:15. De importer draait mogelijk niet." */
export function staleText(since: Date, now: Date) {
  const day = dayText(since, now)
  const moment = day === 'vandaag' ? formatTime(since) : `${day} ${formatTime(since)}`

  return `De cijfers zijn van ${moment}. De importer draait mogelijk niet.`
}

/** The release that waits for lines for the page Updates: its version has none yet. */
export function waitingRelease(status: SiteStatus, notes: Readonly<Record<string, unknown>> = releaseNotes) {
  const release = status.github.known?.value.release

  return release && !Object.hasOwn(notes, release.version) ? release : undefined
}

// The dump of last night is there by the hour of the daily report. Before that hour, the one
// of the night before is the newest there can be.
function backupState({ failed, known }: Figure<Dump[]>, now: Date): BackupState {
  if (failed || known === undefined) return { state: 'unknown' }

  const newest = known.value[0]?.takenAt
  const { date, hour } = amsterdamTime(now)
  const due = hour < reportHour ? dayBefore(date) : date

  return newest !== undefined && amsterdamTime(newest).date >= due
    ? { state: 'good' }
    : { since: newest, state: 'missing' }
}

function failedDeploys(github: GitHubValue | undefined): FailedDeploy[] {
  return deployKeys.flatMap((key) => {
    const deploy = github?.deploys[key]

    return deploy?.state === 'failed' ? [{ at: new Date(deploy.at), key }] : []
  })
}

function usageState({ failed, known }: Figure<UsageValue>): UsageState {
  if (failed || known === undefined) return { state: 'unknown' }

  const percent = percentOf(known.value)

  return percent > fullAbove ? { at: known.at, percent, state: 'full' } : { state: 'good' }
}
