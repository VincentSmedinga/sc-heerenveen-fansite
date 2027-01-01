// The figures of the daily report about the server, the back-up and the import (#3031). Each is
// read on its own and is undefined when it can't be, so it holds back nothing else. The result
// holds figures, times and names of sources only: no path, host or error message.
import type { Database } from '@fansite/db/client'
import type { Period } from '@fansite/db/day-figures'
import type { Run, Usage } from '@fansite/shared/host-usage'

import { latestNightlyDump, readConnection } from '@fansite/db/backup'
import { readFailingImports } from '@fansite/db/failing-imports'
import { importRuns } from '@fansite/db/schema'
import { readMemory, readStorage } from '@fansite/shared/host-usage'
import { and, count, eq, gte, lt } from 'drizzle-orm'
import { homedir, userInfo } from 'node:os'
import path from 'node:path'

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
 * and the imports that fail now (`readFailingImports`).
 */
async function readImports(db: Database, { end, start }: Period, now: Date) {
  const [row] = await db
    .select({ count: count() })
    .from(importRuns)
    .where(and(gte(importRuns.startedAt, start), lt(importRuns.startedAt, end), eq(importRuns.lockTaken, false)))
  return { failing: await readFailingImports(db, now), runs: row!.count }
}
