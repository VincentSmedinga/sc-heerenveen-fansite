import type { PoolConnection } from 'mysql2'
import type { Pool } from 'mysql2/promise'

import { slowThresholdMs } from '@fansite/shared/slow-log'
import { getTableName, is } from 'drizzle-orm'
import { MySqlTable } from 'drizzle-orm/mysql-core'

import * as schema from './schema.ts'

type Callback = (error: unknown, ...rest: unknown[]) => void

/** The driver's lists that say how busy its pool is; it has no public question for that. */
type Lists = { _allConnections?: { length: number }; _connectionQueue?: { length: number } }

/** A request that waits in the queue, with the most that waited at once since it came. */
type Wait = { peak: number }

/**
 * Reports each wait for a connection and each query of this pool that takes longer than the
 * threshold (#2986). A message holds only durations, numbers, the code of an error, the kind
 * of statement and names of our own tables. Whatever goes wrong while measuring, the query
 * goes on.
 */
export function measurePool(pool: Pool, report: (message: string) => void) {
  const core = pool.pool
  const lists = core as unknown as Lists
  const getConnection = core.getConnection.bind(core)

  const queue = new Set<Wait>()

  core.getConnection = ((callback: Callback) => {
    const start = performance.now()
    const before = lists._allConnections?.length ?? 0
    const wait: Wait = { peak: 0 }
    let opened = false

    getConnection(((error: unknown, connection: PoolConnection) => {
      try {
        queue.delete(wait)
        const duration = performance.now() - start

        if (duration > slowThresholdMs) {
          const kind = opened ? 'new connection' : 'existing connection'
          const failed = error ? `, failed: ${codeOf(error)}` : ''
          report(`connection ${Math.round(duration)} ms, ${kind}, ${wait.peak} queries waiting${failed}`)
        }
      } catch {
        // The query matters more than its line.
      }

      callback(error, connection)
    }) as Parameters<typeof getConnection>[0])

    // The driver has queued the request or started a connection by now.
    opened = (lists._allConnections?.length ?? 0) > before

    if (!opened && (lists._connectionQueue?.length ?? 0) > 0) {
      queue.add(wait)

      for (const each of queue) {
        each.peak = Math.max(each.peak, queue.size)
      }
    }
  }) as typeof core.getConnection

  core.on('connection', (connection: PoolConnection) => measureConnection(connection, report))
}

/** Times the queries of one connection, those of a transaction too. */
function measureConnection(connection: PoolConnection, report: (message: string) => void) {
  const target = connection as unknown as Record<'execute' | 'query', (...args: unknown[]) => unknown>

  for (const method of ['query', 'execute'] as const) {
    const run = target[method].bind(connection)

    target[method] = (...args) => {
      try {
        timeCall(args, report)
      } catch {
        // Run the query unmeasured.
      }

      return run(...args)
    }
  }
}

/** Puts a timer around the callback of one call of `query` or `execute`, in place. */
function timeCall(args: unknown[], report: (message: string) => void) {
  const start = performance.now()
  const [first] = args
  // `pool.query` passes a command that holds its own callback; other callers pass it last.
  const command = typeof first === 'object' && first !== null ? (first as { onResult?: Callback; sql?: string }) : null
  const sql = typeof first === 'string' ? first : command?.sql

  const timed = (callback: Callback): Callback =>
    function (this: unknown, error, ...rest) {
      try {
        const duration = performance.now() - start

        if (duration > slowThresholdMs) {
          const failed = error ? `, failed: ${codeOf(error)}` : ''
          report(`query ${Math.round(duration)} ms, ${describeStatement(sql ?? '')}${failed}`)
        }
      } catch {
        // The result matters more than its line.
      }

      callback.call(this, error, ...rest)
    }

  if (typeof command?.onResult === 'function') {
    command.onResult = timed(command.onResult)

    return
  }

  const last = args.length - 1

  if (typeof args[last] === 'function') {
    args[last] = timed(args[last] as Callback)
  }
}

const statements = new Set(
  'alter begin call commit create delete drop insert release rename replace rollback savepoint select set show start update with'.split(
    ' ',
  ),
)

const tableNames = new Set(
  Object.values(schema as Record<string, unknown>).flatMap((value) =>
    is(value, MySqlTable) ? [getTableName(value)] : [],
  ),
)

/**
 * The kind of a statement and the tables it names, such as `select stories, sources`. Only
 * words from our own lists come out, so nothing of the text of the query can.
 */
export function describeStatement(sql: string) {
  const first = /^[\s(]*([a-z]+)/i.exec(sql)?.[1]?.toLowerCase() ?? ''
  const kind = statements.has(first) ? first : 'other'
  const names = new Set<string>()

  for (const [, name] of sql.matchAll(/\b(?:from|join|into|update)\s+`?(\w+)/gi)) {
    if (name !== undefined && tableNames.has(name)) {
      names.add(name)
    }
  }

  return names.size === 0 ? kind : `${kind} ${[...names].join(', ')}`
}

/** The code of an error, such as `ER_NO_SUCH_TABLE`. Its message can hold values. */
function codeOf(error: unknown) {
  const code = (error as null | { code?: unknown })?.code

  return typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : 'unknown'
}
