// The step of the run that keeps how the site runs (issue 3063), for the page Site › Stand in
// the admin, which reads the database and nothing else.
import type { Database } from '@fansite/db/client'

import { problemCode } from '@fansite/db/doubtful-mail'
import { readSiteStatus, saveFailure, saveMeasurement } from '@fansite/db/site-status'

import type { Host } from '../daily-report-server.ts'
import type { StatusReader } from './reader.ts'

import { backupReader } from './backup.ts'
import { githubReader } from './github.ts'
import { lighthouseReader } from './lighthouse.ts'
import { memoryReader } from './memory.ts'
import { storageReader } from './storage.ts'
import { visitsReader } from './visits.ts'

/** Every source of figures, one line each. */
export const statusReaders: readonly StatusReader[] = [
  memoryReader,
  storageReader,
  backupReader,
  visitsReader,
  githubReader,
  lighthouseReader,
]

export type SiteStatusOptions = {
  env?: Record<string, string | undefined>
  host?: Host
  readers?: readonly StatusReader[]
}

/**
 * Measures every figure and stores it. A developer's computer is no server to report on, so it
 * only runs on acceptance and production. It gives the lines for the log and never throws: a
 * measurement that fails is a warning, not a failed import.
 */
export async function recordSiteStatus(
  db: Database,
  now: Date,
  { env = process.env, host = {}, readers = statusReaders }: SiteStatusOptions = {},
): Promise<string[]> {
  if (env['SITE_ENV'] !== 'acceptance' && env['SITE_ENV'] !== 'production') {
    return []
  }

  const lines: string[] = []
  // Without what is stored a reader starts from nothing.
  const stored = await readSiteStatus(db).catch(() => undefined)

  for (const { read, subject } of readers) {
    try {
      let value: unknown
      let measured = true

      try {
        const row = stored?.get(subject)
        const failed = !!row?.failedAt && (!row.measuredAt || row.failedAt > row.measuredAt)

        value = await read({ env, failed, host, now, previous: row?.value })
      } catch {
        // The error can name a path of the host, so nothing of it goes in the log.
        measured = false
      }

      if (measured) {
        await saveMeasurement(db, subject, value, now)
      } else {
        await saveFailure(db, subject, now)
        lines.push(`Site status: warning, ${subject} not measured`)
      }
    } catch (error) {
      lines.push(`Site status: warning, ${subject} not stored (${problemCode(error)})`)
    }
  }

  return lines
}
