import type { PoolConnection } from 'mysql2'

import { drizzle } from 'drizzle-orm/mysql2'
import { createPool, type Pool } from 'mysql2/promise'

import type { PoolSettings } from './env.ts'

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
 */
export function connect(url: string, settings?: PoolSettings) {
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

  return { close: () => pool.end(), db: drizzle({ client: pool, mode: 'default', schema }), pool }
}

/**
 * Whether a query on the pool would run at once: a free connection, or room to open one, and
 * nobody waiting before it. The driver has no public way to ask; this reads its own lists, and
 * answers true when they are not there, so a change in the driver never stops the counting.
 */
export function hasFreeConnection(pool: Pool) {
  const core = pool.pool as unknown as
    | undefined
    | {
        _allConnections?: { length: number }
        _connectionQueue?: { length: number }
        _freeConnections?: { length: number }
        config?: { connectionLimit?: number }
      }

  if (core?._connectionQueue === undefined || core._freeConnections === undefined) {
    return true
  }

  const limit = core.config?.connectionLimit ?? Number.POSITIVE_INFINITY

  return (
    core._connectionQueue.length === 0 &&
    (core._freeConnections.length > 0 || (core._allConnections?.length ?? 0) < limit)
  )
}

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
