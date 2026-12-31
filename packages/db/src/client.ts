import type { PoolConnection } from 'mysql2'

import { drizzle } from 'drizzle-orm/mysql2'
import { createPool, type Pool } from 'mysql2/promise'

import type { PoolSettings } from './env.ts'

import { measurePool } from './measure.ts'
import * as schema from './schema.ts'

export type Database = ReturnType<typeof connect>['db']

/**
 * Connects to MariaDB with the URL from `DATABASE_URL`. Call `close()` when you're done, or the
 * process doesn't exit.
 *
 * Drizzle reads and writes `datetime` columns as UTC. `timezone: 'Z'` makes the driver do the
 * same for a date that you pass to a query yourself.
 *
 * Without `settings` the pool has the defaults of the driver: ten connections and no limit on
 * the wait. That is for tests and one-off scripts. The site and the importer always pass
 * `settings` (see `poolSettingsFor`), so they stay within what the host allows (#2365):
 *
 * - at most `connectionLimit` connections, and at most `queueLimit` queries waiting for one,
 *   after which the next fails at once;
 * - a query that waits longer than `acquireTimeoutMs` for a free connection fails, which the
 *   driver can't do by itself;
 * - a new connection that takes longer than `connectTimeoutMs` fails;
 * - a free connection that does nothing for `idleTimeoutMs` is closed, so an app without work
 *   holds none; when every connection is free, one of them goes within a second.
 *
 * With `report` the pool says what was slow (see `measurePool`). Only the site passes it.
 */
export function connect(url: string, settings?: PoolSettings, report?: (message: string) => void) {
  const pool = createPool({
    ...poolOptions(settings),
    charset: 'UTF8MB4_UNICODE_CI',
    // The operating system then notices a connection that a firewall dropped without a word.
    enableKeepAlive: true,
    keepAliveInitialDelay: 30_000,
    timezone: 'Z',
    uri: url,
  })

  if (settings !== undefined && settings.acquireTimeoutMs > 0) {
    limitWaiting(pool, settings.acquireTimeoutMs)
  }

  // After limitWaiting, so a wait that gave up is measured too; before setSession, so the
  // connection is measured when its first query is sent.
  if (report !== undefined) {
    measurePool(pool, report)
  }

  pool.pool.on('connection', setSession)

  return { close: () => pool.end(), db: drizzle({ client: pool, mode: 'default', schema }), pool }
}

/**
 * Gives each new connection the settings we build and test with, whatever the server has. The
 * pool sends this before the first query of whoever asked for the connection.
 *
 * - The SQL mode of the MariaDB image in Docker and CI, which is strict: a value that doesn't
 *   fit a column is an error. The server of the host isn't strict, and would cut it off with
 *   only a warning (#2544).
 * - `innodb_snapshot_isolation` off. MariaDB 11.8 has it on: a transaction that locks or
 *   writes a row that another one changed after its first read then fails with error 1020
 *   (`ER_CHECKREAD`). Our transactions expect to go on with the newest row, as in 10.11.
 */
function setSession(connection: PoolConnection) {
  connection.query(sessionSettings, (error) => {
    // A connection that kept a setting of the server is thrown away, so no query runs on it.
    if (error) {
      connection.destroy()
    }
  })
}

const sqlMode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION'
const sessionSettings = `SET SESSION sql_mode = '${sqlMode}', SESSION innodb_snapshot_isolation = OFF`

/**
 * Makes a request for a connection fail after `milliseconds`. The driver's pool only knows a
 * limit on the queue, never on the wait. A request that gave up stays in the queue until a
 * connection is free: it then gets it and lets it go at once.
 */
function limitWaiting(pool: Pool, milliseconds: number) {
  const core = pool.pool
  const getConnection = core.getConnection.bind(core)

  core.getConnection = ((callback: (error: Error | null, connection?: PoolConnection) => void) => {
    let gaveUp = false
    const timer = setTimeout(() => {
      gaveUp = true
      callback(
        Object.assign(new Error(`No database connection was free within ${milliseconds} ms.`), {
          code: 'POOL_ACQUIRE_TIMEOUT',
        }),
      )
    }, milliseconds)

    getConnection((error: Error | null, connection?: PoolConnection) => {
      clearTimeout(timer)

      if (gaveUp) {
        connection?.release()

        return
      }

      callback(error, connection)
    })
  }) as typeof core.getConnection
}

function poolOptions(settings: PoolSettings | undefined) {
  if (settings === undefined) {
    return {}
  }

  return {
    connectionLimit: settings.connectionLimit,
    connectTimeout: settings.connectTimeoutMs,
    idleTimeout: settings.idleTimeoutMs,
    // The driver checks for idle connections only when `maxIdle` is lower than the limit.
    maxIdle: settings.connectionLimit - 1,
    queueLimit: settings.queueLimit,
  }
}
