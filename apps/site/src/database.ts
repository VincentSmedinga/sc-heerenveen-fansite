import { connect } from '@fansite/db/client'
import { poolSettingsFor } from '@fansite/db/env'
import { writeSlowLog } from '@fansite/shared/slow-log'

import { readEnv } from './env'

// On `globalThis`, so a process has one pool: the build puts this module into more than one
// bundle, such as the pages and the sitemap, and each copy would open a pool of its own.
type Database = ReturnType<typeof connect>
const shared = globalThis as { fansiteDatabase?: Database }

/**
 * The connection to the database, shared by every page and route in this process. The pool is
 * made with the first call. It is small and fails fast: the host allows few connections, so a
 * page that finds none free shows the error page after ten seconds instead of crawling on
 * (see `poolSettingsFor`, #2365). It writes what was slow to the log of the app (#2986).
 */
export function getDatabase(): Database {
  shared.fansiteDatabase ??= connect(readEnv().DATABASE_URL, poolSettingsFor('site', readEnv()), writeSlowLog)

  return shared.fansiteDatabase
}
