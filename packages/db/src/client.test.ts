import type { RowDataPacket } from 'mysql2/promise'

import { type AddressInfo, createServer, type Socket } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PoolSettings } from './env.ts'
import type { TestDatabase } from './test-database.ts'

import { connect } from './client.ts'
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

describe('connect, the isolation of a transaction', () => {
  it('throws a connection away when turning the setting off fails', async () => {
    const { close, pool } = connect(database.url, settings())
    const destroy = vi.fn<() => void>()

    pool.pool.emit('connection', {
      destroy,
      query: (_sql: string, callback: (error: Error) => void) => callback(new Error('refused')),
    })

    expect(destroy).toHaveBeenCalledOnce()

    await close()
  })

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
