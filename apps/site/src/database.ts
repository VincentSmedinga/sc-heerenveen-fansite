import { connect } from '@fansite/db/client'
import { poolSettingsFor } from '@fansite/db/env'

import { readEnv } from './env'

let database: ReturnType<typeof connect> | undefined

/**
 * The connection to the database, shared by every page. The connection pool opens with the
 * first call. It is small and fails fast: the host allows few connections, so a page that finds
 * none free shows the error page after a few seconds instead of crawling on (see
 * `poolSettingsFor`, #2365).
 */
export function getDatabase() {
  database ??= connect(readEnv().DATABASE_URL, poolSettingsFor('site', readEnv()))

  return database
}
