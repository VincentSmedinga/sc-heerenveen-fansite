import { createConnection } from 'mysql2/promise'
import { randomBytes } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'

import { connect } from './client.ts'
import { readDatabaseEnv } from './env.ts'
import { migrateDatabase } from './migrate.ts'

export type TestDatabase = Awaited<ReturnType<typeof createTestDatabase>>

/**
 * Connects to the server in `DATABASE_URL`, without choosing a database. Stops with a clear
 * message when the server isn't there, so a missing database never looks like a failing test.
 */
export async function connectToServer(databaseUrl: string = readDatabaseEnv().DATABASE_URL) {
  const url = new URL(databaseUrl)

  url.pathname = ''

  try {
    return await createConnection({ uri: url.href })
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String(error.code) : 'unknown error'

    throw new Error(
      `Can't connect to MariaDB at ${url.host} (${code}). The database tests need a server: start it with ` +
        '`docker compose up -d --wait` and run them again, or point DATABASE_URL at another MariaDB 11.8. ' +
        'See packages/db/README.md.',
      { cause: error },
    )
  }
}

/**
 * Makes a database of its own on the server in `DATABASE_URL`, with the migrations run, and
 * leaves the development database alone. Call `drop()` when the tests are done. With `migrate:
 * false` the database stays empty, for a test that runs the migrations itself.
 *
 * The database starts with the character set latin1, which a server can have as its default, as
 * the image of MariaDB 10.11 did. Our tables must come out as utf8mb4 anyway.
 */
export async function createTestDatabase({ migrate = true }: { migrate?: boolean } = {}) {
  const server = await connectToServer()
  const name = scratchDatabaseName('test', readDatabaseEnv().DATABASE_URL)

  async function drop() {
    await server.query('DROP DATABASE IF EXISTS ??', [name])
    await server.end()
  }

  await server.query('CREATE DATABASE ?? CHARACTER SET latin1', [name])

  const url = new URL(readDatabaseEnv().DATABASE_URL)

  url.pathname = `/${name}`

  const { close, db, pool } = connect(url.href)

  try {
    if (migrate) {
      await migrateDatabase(db)
    }
  } catch (error) {
    await close()
    await drop()

    throw error
  }

  return {
    db,
    async drop() {
      await close()
      await drop()
    },
    pool,
    url: url.href,
  }
}

/**
 * The name of a database that a test or the smoke test makes for one run:
 * `fansite_<kind>_<hex>`, with the name of the worktree between them when `databaseUrl` holds
 * the database of one (`fansite_<name>`, see scripts/worktree-env.js). So the databases of two
 * runs never collide, in one worktree or in two. The name stays under the 64 characters that
 * MariaDB allows.
 */
export function scratchDatabaseName(kind: 'smoke' | 'test', databaseUrl: string) {
  const worktree = /^\/fansite_([a-z0-9_]+)$/.exec(new URL(databaseUrl).pathname)?.[1]
  const middle = worktree === undefined ? '' : `${worktree.slice(0, 32)}_`

  return `fansite_${kind}_${middle}${randomBytes(6).toString('hex')}`
}

/**
 * Waits until a transaction on the database of this pool waits for a lock that another one
 * holds, for a test of two things that happen at the same moment. With `count`, until that
 * many wait.
 */
export async function untilOneWaits(pool: TestDatabase['pool'], count = 1) {
  const deadline = Date.now() + 5000

  // The database renews what it shows of its transactions at most ten times a second, and only
  // when nobody read it just before. So this waits before the first look too, which could
  // otherwise show the wait of an earlier test.
  do {
    await setTimeout(200)

    const [rows] = await pool.query(
      `SELECT COUNT(*) AS waiting FROM information_schema.INNODB_TRX t
       JOIN information_schema.PROCESSLIST p ON p.ID = t.trx_mysql_thread_id
       WHERE p.DB = DATABASE() AND t.trx_state = 'LOCK WAIT'`,
    )

    if ((rows as { waiting: number }[])[0]!.waiting >= count) {
      return
    }
  } while (Date.now() < deadline)

  throw new Error(`Fewer than ${count} transactions on this database waited for a lock`)
}
