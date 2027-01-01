// The figures of the daily report about the server, the back-up and the import (#3031). Each is
// read on its own and is undefined when it can't be, so it holds back nothing else. The result
// holds figures, times and names of sources only: no path, host or error message.
import type { Database } from '@fansite/db/client'
import type { Run, Usage } from '@fansite/shared/host-usage'

import { latestNightlyDump, readConnection } from '@fansite/db/backup'
import { feeds, importAlerts, importRuns, sources } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { readMemory, readStorage } from '@fansite/shared/host-usage'
import { and, count, eq, gte, lt } from 'drizzle-orm'
import { homedir, userInfo } from 'node:os'
import path from 'node:path'

import type { Period } from './daily-report-figures.ts'

import { cleanUpSubjects, feedSubject, matchesSubject, squadSubject } from './alert-runs.ts'

/** Where the memory and the storage are measured. A test gives its own. */
export type Host = { home?: string; proc?: string; run?: Run; uid?: number }

export type ServerFigures = {
  /** The newest dump of the nightly backup, `null` when there is none. */
  backup: Awaited<ReturnType<typeof latestNightlyDump>> | null
  /** The runs of the day, and what is failing now. */
  imports: undefined | { failing: { label: string; since: Date }[]; runs: number }
  memory: undefined | Usage
  storage: undefined | Usage
}

const orNothing = <Result>(read: () => Promise<Result>) => read().catch(() => undefined)

export async function readServer(
  db: Database,
  { day, env, host = {}, now }: { day: Period; env: Record<string, string | undefined>; host?: Host; now: Date },
): Promise<ServerFigures> {
  return {
    // `undefined`: it can't be told. `null`: the folder holds no nightly dump.
    backup: await orNothing(async () => (await newestNightlyDump(env)) ?? null),
    imports: await orNothing(() => readImports(db, day, now)),
    memory: await orNothing(() => readMemory(host.uid ?? userInfo().uid, host.proc)),
    storage: await orNothing(() => readStorage(host.home ?? homedir(), host.run)),
  }
}

function newestNightlyDump(env: Record<string, string | undefined>) {
  const folder = env['BACKUP_FOLDER']

  if (folder === undefined || !path.isAbsolute(folder)) {
    throw new Error('BACKUP_FOLDER is missing or wrong')
  }

  return latestNightlyDump(folder, readConnection(env['DATABASE_URL'] ?? '').database)
}

/**
 * The runs of the importer that started on the day, without those that found another run busy,
 * and the imports that fail now (`import_alerts`). A feed of a source that is switched off and
 * a season that has passed are not read any more, so what is left of them is no failure.
 */
async function readImports(db: Database, { end, start }: Period, now: Date) {
  const [row] = await db
    .select({ count: count() })
    .from(importRuns)
    .where(and(gte(importRuns.startedAt, start), lt(importRuns.startedAt, end), eq(importRuns.lockTaken, false)))
  const season = seasonOf(now)
  const named = [
    ...(
      await db
        .select({ id: feeds.id, sourceName: sources.name })
        .from(feeds)
        .innerJoin(sources, eq(feeds.sourceId, sources.id))
        .where(eq(sources.enabled, true))
    ).map(feedSubject),
    matchesSubject(season),
    squadSubject(season),
    ...Object.values(cleanUpSubjects),
    { label: 'De back-up van de database', subject: 'backup' },
  ]
  const labels = new Map(named.map(({ label, subject }) => [subject, label]))
  const alerts = await db.select().from(importAlerts).orderBy(importAlerts.failingSince)
  const failing = new Map<string, Date>()

  // Two feeds of one source have one name: it is named once, since the first of them failed.
  for (const { failingSince, subject } of alerts) {
    const label = labels.get(subject)

    if (label !== undefined && !failing.has(label)) {
      failing.set(label, failingSince)
    }
  }

  return { failing: [...failing].map(([label, since]) => ({ label, since })), runs: row!.count }
}
