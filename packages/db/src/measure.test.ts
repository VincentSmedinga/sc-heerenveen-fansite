import { type AddressInfo, createServer, type Socket } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { PoolSettings } from './env.ts'
import type { TestDatabase } from './test-database.ts'

import { connect } from './client.ts'
import { describeStatement } from './measure.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase({ migrate: false })
  const { close, pool } = connect(database.url)
  await pool.query('CREATE TABLE sources (id int primary key, name varchar(100))')
  await pool.query("INSERT INTO sources VALUES (1, 'een')")
  await close()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const settings = (overrides: Partial<PoolSettings> = {}): PoolSettings => ({
  acquireTimeoutMs: 10_000,
  connectionLimit: 1,
  connectTimeoutMs: 3000,
  idleTimeoutMs: 30_000,
  queueLimit: 8,
  ...overrides,
})

function measured(overrides: Partial<PoolSettings> = {}, url = database.url) {
  const messages: string[] = []
  const connection = connect(url, settings(overrides), (message) => messages.push(message))

  return { ...connection, messages }
}

/** The messages with their durations left out, after checking that each is above a second. */
const withoutDurations = (messages: string[]) =>
  messages.map((message) =>
    message.replace(/(\d+) ms/, (_, duration: string) => {
      expect(Number(duration)).toBeGreaterThan(1000)

      return 'N ms'
    }),
  )

describe('a measured pool', () => {
  it('writes nothing when everything is quick', async () => {
    const { close, messages, pool } = measured()

    try {
      await pool.query('SELECT * FROM sources')
      await pool.execute('SELECT * FROM sources WHERE id = ?', [1])

      expect(messages).toEqual([])
    } finally {
      await close()
    }
  })

  it('names the kind and the tables of a slow query, and nothing else of it', async () => {
    const { close, messages, pool } = measured()

    try {
      await pool.query('SELECT SLEEP(1.1), ? AS term FROM sources', ['geheim-zoekterm'])

      expect(withoutDurations(messages)).toEqual(['query N ms, select sources'])
      expect(messages.join()).not.toContain('geheim')
    } finally {
      await close()
    }
  })

  it('measures a prepared statement and a query in a transaction', async () => {
    const { close, db, messages, pool } = measured()

    try {
      await pool.execute('SELECT SLEEP(?) FROM sources', [1.1])
      await db.transaction(async (tx) => {
        await tx.execute('UPDATE sources SET name = SLEEP(1.1) WHERE id = 1')
      })

      expect(withoutDurations(messages)).toEqual(['query N ms, select sources', 'query N ms, update sources'])
    } finally {
      await close()
    }
  })

  it('writes the code of a slow query that fails, never its message', async () => {
    const holder = connect(database.url)
    const { close, messages, pool } = measured()

    try {
      const lock = await holder.pool.getConnection()
      await lock.query('START TRANSACTION')
      await lock.query('SELECT * FROM sources WHERE id = 1 FOR UPDATE')
      await pool.query('SET SESSION innodb_lock_wait_timeout = 2')

      await expect(pool.query("UPDATE sources SET name = 'geheim-zoekterm' WHERE id = 1")).rejects.toThrow()

      await lock.query('ROLLBACK')
      lock.release()

      expect(withoutDurations(messages)).toEqual(['query N ms, update sources, failed: ER_LOCK_WAIT_TIMEOUT'])
    } finally {
      await close()
      await holder.close()
    }
  })

  it('says how long a query waited for the one connection, and how many waited', async () => {
    const { close, messages, pool } = measured()

    try {
      await pool.query('SELECT 1')

      const busy = pool.query('SELECT SLEEP(1.3)')
      await sleep(20)
      await Promise.all([busy, pool.query('SELECT 1'), pool.query('SELECT 2')])

      expect(withoutDurations(messages).filter((message) => message.startsWith('connection'))).toEqual([
        'connection N ms, existing connection, 2 queries waiting',
        'connection N ms, existing connection, 2 queries waiting',
      ])
    } finally {
      await close()
    }
  })

  it('says it was a new connection, with the code, when connecting fails', async () => {
    const sockets: Socket[] = []
    // A server that takes the connection and never says a word.
    const silent = createServer((socket) => sockets.push(socket))
    await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve))
    const { port } = silent.address() as AddressInfo
    const url = `mysql://gebruiker:geheim@127.0.0.1:${port}/fansite`
    const { close, messages, pool } = measured({ connectTimeoutMs: 1200 }, url)

    try {
      await expect(pool.query('SELECT 1')).rejects.toThrow()

      expect(withoutDurations(messages)).toEqual([
        'connection N ms, new connection, 0 queries waiting, failed: ETIMEDOUT',
      ])
    } finally {
      sockets.forEach((socket) => socket.destroy())
      silent.close()
      await close().catch(() => undefined)
    }
  })

  it('writes a line when the wait for a connection gives up', async () => {
    const { close, messages, pool } = measured({ acquireTimeoutMs: 1100 })

    try {
      const busy = pool.query('SELECT SLEEP(1.5)')
      await sleep(20)

      await expect(pool.query('SELECT 1')).rejects.toThrow()
      await busy

      expect(withoutDurations(messages)[0]).toBe(
        'connection N ms, existing connection, 1 queries waiting, failed: POOL_ACQUIRE_TIMEOUT',
      )
    } finally {
      await close()
    }
  })

  it('lets the query go on when measuring goes wrong', async () => {
    const { close, pool } = connect(database.url, settings(), () => {
      throw new Error('broken')
    })

    try {
      const [rows] = await pool.query('SELECT SLEEP(1.1) AS slept')

      expect(rows).toEqual([{ slept: 0 }])
    } finally {
      await close()
    }
  })
})

describe('describeStatement', () => {
  it.each([
    ['select `id` from `items` inner join `sources` on 1', 'select items, sources'],
    ['insert into `audit_log` (`a`) values (?)', 'insert audit_log'],
    ['(select 1 from items) union (select 2 from items)', 'select items'],
    ["select * from items where name = 'from geheim'", 'select items'],
    ['geheim from nergens', 'other'],
    ['', 'other'],
  ])('%s', (sql, described) => {
    expect(describeStatement(sql)).toBe(described)
  })
})
