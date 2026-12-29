import type { RowDataPacket } from 'mysql2/promise'

import { type AddressInfo, createServer, type Socket } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PoolSettings } from './env.ts'
import type { TestDatabase } from './test-database.ts'

import { connect } from './client.ts'
import { poolSettingsFor, readPoolEnv } from './env.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase({ migrate: false })
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const settings = (overrides: Partial<PoolSettings> = {}): PoolSettings => ({
  acquireTimeoutMs: 3000,
  connectionLimit: 2,
  connectTimeoutMs: 3000,
  idleTimeoutMs: 30_000,
  queueLimit: 8,
  ...overrides,
})

/** The connections the pool has open now, free or not. */
const openConnections = (pool: ReturnType<typeof connect>['pool']) =>
  (pool.pool as unknown as { _allConnections: { length: number } })._allConnections.length

/** A query that takes `seconds` and says on which connection it ran. */
const slowQuery = async (pool: ReturnType<typeof connect>['pool'], seconds: number) => {
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT CONNECTION_ID() AS id, SLEEP(${seconds})`)

  return rows[0]?.['id'] as number
}

describe('connect with settings', () => {
  it('keeps to the size of the pool: six queries at once run on two connections', async () => {
    const { close, pool } = connect(database.url, settings({ connectionLimit: 2 }))

    try {
      const ids = await Promise.all(Array.from({ length: 6 }, () => slowQuery(pool, 0.1)))

      expect(new Set(ids).size).toBeLessThanOrEqual(2)
      expect(openConnections(pool)).toBeLessThanOrEqual(2)
    } finally {
      await close()
    }
  })

  it('fails at once when the queue is full', async () => {
    const { close, pool } = connect(database.url, settings({ connectionLimit: 1, queueLimit: 1 }))

    try {
      const running = slowQuery(pool, 0.5)
      const queued = slowQuery(pool, 0.1)
      const started = Date.now()

      await expect(slowQuery(pool, 0.1)).rejects.toMatchObject({ code: 'POOL_ENQUEUELIMIT' })
      expect(Date.now() - started).toBeLessThan(200)
      await Promise.all([running, queued])
    } finally {
      await close()
    }
  })

  it('fails a query that waits longer than the time for a free connection', async () => {
    const { close, pool } = connect(database.url, settings({ acquireTimeoutMs: 200, connectionLimit: 1 }))

    try {
      const running = slowQuery(pool, 1)
      const started = Date.now()

      await expect(pool.query('SELECT 1')).rejects.toMatchObject({ code: 'POOL_ACQUIRE_TIMEOUT' })
      expect(Date.now() - started).toBeGreaterThanOrEqual(190)
      expect(Date.now() - started).toBeLessThan(800)
      await running

      // The pool works again, and the request that gave up took no connection for itself.
      await expect(pool.query('SELECT 1')).resolves.toBeDefined()
      expect(openConnections(pool)).toBe(1)
    } finally {
      await close()
    }
  })

  it('does not time a query out that gets its connection in time', async () => {
    const { close, pool } = connect(database.url, settings({ acquireTimeoutMs: 2000, connectionLimit: 1 }))

    try {
      await expect(Promise.all([slowQuery(pool, 0.2), slowQuery(pool, 0.2)])).resolves.toHaveLength(2)
    } finally {
      await close()
    }
  })

  // Three rounds of two: the last two queries wait about 4 seconds for a connection (#2849).
  it('lets a burst of slow queries wait for the site, with its default settings', async () => {
    const { close, pool } = connect(database.url, poolSettingsFor('site', readPoolEnv({})))

    try {
      await expect(Promise.all(Array.from({ length: 6 }, () => slowQuery(pool, 2)))).resolves.toHaveLength(6)
    } finally {
      await close()
    }
  })

  it('fails when the database does not answer within the time for connecting', async () => {
    const sockets = new Set<Socket>()
    // Accepts the connection and never says a word, like a database that is stuck.
    const server = createServer((socket) => {
      sockets.add(socket)
    })

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

    const { port } = server.address() as AddressInfo
    const { close, pool } = connect(`mysql://nobody@127.0.0.1:${port}/fansite`, settings({ connectTimeoutMs: 300 }))
    const started = Date.now()

    try {
      await expect(pool.query('SELECT 1')).rejects.toMatchObject({ code: 'ETIMEDOUT' })
      expect(Date.now() - started).toBeLessThan(1500)
    } finally {
      await close().catch(() => undefined)

      for (const socket of sockets) {
        socket.destroy()
      }

      server.close()
    }
  })

  it('closes a connection that does nothing, so an app without work holds none', async () => {
    const { close, pool } = connect(database.url, settings({ connectionLimit: 2, idleTimeoutMs: 1000 }))

    try {
      await Promise.all([slowQuery(pool, 0.1), slowQuery(pool, 0.1)])

      expect(openConnections(pool)).toBe(2)

      // All but one connection go at once, the last one when it has done nothing for the time.
      await sleep(1600)

      expect(openConnections(pool)).toBeLessThanOrEqual(1)

      await sleep(1600)

      expect(openConnections(pool)).toBe(0)

      // The next query opens a connection again.
      await expect(pool.query('SELECT 1')).resolves.toBeDefined()
    } finally {
      await close()
    }
  })

  it('has no limits of its own without settings, for tests and scripts', async () => {
    const { close, pool } = connect(database.url)

    try {
      const ids = await Promise.all(Array.from({ length: 4 }, () => slowQuery(pool, 0.1)))

      expect(new Set(ids).size).toBe(4)
    } finally {
      await close()
    }
  })
})

/**
 * Runs `change` on each new connection of the pool before `connect` sets it up: for a test that
 * needs a server that differs, on its own connections only.
 */
const beforeSetUp = (
  pool: ReturnType<typeof connect>['pool'],
  change: Parameters<ReturnType<typeof connect>['pool']['pool']['prependListener']>[1],
) => pool.pool.prependListener('connection', change)

describe('connect, the SQL mode', () => {
  it('is strict on a server that is not: a value that is too long is an error', async () => {
    const { close, pool } = connect(database.url, settings())

    // The session starts as on the server of the host, whatever the server of this test has.
    beforeSetUp(pool, (connection) => {
      connection.query("SET SESSION sql_mode = 'ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION'")
    })

    try {
      await pool.query('CREATE TABLE short (value varchar(3))')

      await expect(pool.query("INSERT INTO short VALUES ('abcd')")).rejects.toMatchObject({ code: 'ER_DATA_TOO_LONG' })

      const [rows] = await pool.query<RowDataPacket[]>('SELECT @@SESSION.sql_mode AS mode')

      expect(rows[0]?.['mode']).toBe(
        'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION',
      )
    } finally {
      await close()
    }
  })

  it('runs no query on a connection where setting it up fails', async () => {
    const { close, pool } = connect(database.url, settings())

    await pool.query('CREATE TABLE untouched (value int)')

    const failing = connect(database.url, settings())

    // The server refuses the settings: the statement gets a variable it doesn't know.
    beforeSetUp(failing.pool, (connection) => {
      const query = connection.query.bind(connection) as (...args: unknown[]) => unknown

      // The pool gives the caller's own query as an object, so only text is changed.
      connection.query = ((sql: unknown, ...rest: unknown[]) =>
        query(
          typeof sql === 'string' && sql.startsWith('SET SESSION sql_mode')
            ? `${sql}, SESSION unknown_variable = 1`
            : sql,
          ...rest,
        )) as typeof connection.query
    })

    try {
      // The driver refuses to send it, because the connection is closed by then.
      await expect(failing.pool.query('INSERT INTO untouched VALUES (1)')).rejects.toMatchObject({
        code: 'ERR_STREAM_WRITE_AFTER_END',
      })

      const [rows] = await pool.query<RowDataPacket[]>('SELECT value FROM untouched')

      expect(rows).toHaveLength(0)
    } finally {
      await failing.close()
      await close()
    }
  })

  it('throws a connection away when setting it up fails', async () => {
    const { close, pool } = connect(database.url, settings())
    const destroy = vi.fn<() => void>()

    pool.pool.emit('connection', {
      destroy,
      query: (_sql: string, callback: (error: Error) => void) => callback(new Error('refused')),
    })

    expect(destroy).toHaveBeenCalledOnce()

    await close()
  })
})

describe('connect, the isolation of a transaction', () => {
  it('lets a transaction update a row that another one changed after its first read', async () => {
    const { close, pool } = connect(database.url, settings())
    const first = await pool.getConnection()

    try {
      await pool.query('CREATE TABLE counter (value int) ENGINE=InnoDB')
      await pool.query('INSERT INTO counter VALUES (0)')
      await first.beginTransaction()
      await first.query('SELECT value FROM counter')
      await pool.query('UPDATE counter SET value = 10')
      // With `innodb_snapshot_isolation` on, MariaDB fails this with error 1020.
      await first.query('UPDATE counter SET value = value + 1')
      await first.commit()

      const [rows] = await pool.query<RowDataPacket[]>('SELECT value FROM counter')

      expect(rows[0]?.['value']).toBe(11)
    } finally {
      first.release()
      await close()
    }
  })
})
