import { connect as connectToDatabase } from '@fansite/db/client'
import { poolSettingsFor, readPoolEnv } from '@fansite/db/env'

/**
 * Connects an importer command to the database with a pool of its own size
 * (`DATABASE_IMPORTER_POOL_SIZE`, 3 by default), so the commands that run next to the site
 * stay within the connections the host allows (#2365). An invalid setting stops the command
 * with one message.
 */
export function connect(url: string) {
  return connectToDatabase(url, poolSettingsFor('importer', readPoolEnv()))
}
