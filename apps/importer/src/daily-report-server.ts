// The figures of the daily report about the server, the back-up and the import (#3031). Each is
// read on its own and is undefined when it can't be, so it holds back nothing else. The result
// holds figures, times and names of sources only: no path, host or error message.
import type { Database } from '@fansite/db/client'
import type { Period } from '@fansite/db/day-figures'
import type { Run, Usage } from '@fansite/shared/host-usage'

import { countImportRuns, type FailingImport, readFailingImports } from '@fansite/db/failing-imports'
import { readMemory, readStorage } from '@fansite/shared/host-usage'
import { homedir, userInfo } from 'node:os'

import { nightlyDumpsOf } from './site-status/backup.ts'

/** Where the memory and the storage are measured. A test gives its own. */
export type Host = { app?: string; home?: string; proc?: string; run?: Run; uid?: number }

export type ServerFigures = {
  /** The newest dump of the nightly backup, `null` when there is none. */
  backup: Awaited<ReturnType<typeof nightlyDumpsOf>>[number] | null | undefined
  /** The runs of the day, and what is failing now. */
  imports: undefined | { failing: FailingImport[]; runs: number }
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
    backup: await orNothing(async () => (await nightlyDumpsOf(env, 1))[0] ?? null),
    imports: await orNothing(async () => ({
      failing: await readFailingImports(db, now),
      runs: await countImportRuns(db, day),
    })),
    memory: await orNothing(() => readMemory(host.uid ?? userInfo().uid, host.proc)),
    storage: await orNothing(() => readStorage(host.home ?? homedir(), host.run)),
  }
}
