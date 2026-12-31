import type { TestDatabase } from '@fansite/db/test-database'

import { feeds, items, matchImports, sources, squadImports } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestServer } from './test-server.ts'

import { runImport } from './import-feeds.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

const script = fileURLToPath(new URL('./import.ts', import.meta.url))

const recording = readFileSync(new URL('./fixtures/lc-sc-heerenveen.xml', import.meta.url), 'utf8')

let database: TestDatabase
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM sources')
  // The command reads the real clock and would ask the real Wikipedia for the matches and the
  // squad. An import that waits for its hour does not.
  const waiting = {
    lastOutcome: 'imported',
    retryAt: new Date('2099-01-01T00:00:00Z'),
    season: seasonOf(new Date()),
  } as const

  await database.db
    .insert(matchImports)
    .values(waiting)
    .onDuplicateKeyUpdate({ set: { retryAt: waiting.retryAt } })
  await database.db
    .insert(squadImports)
    .values(waiting)
    .onDuplicateKeyUpdate({ set: { retryAt: waiting.retryAt } })
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/**
 * Starts a web server on this computer with a feed at `/rss/`, and puts the feed in the
 * register.
 */
async function addFeed(domain: string, answer: ReturnType<typeof reply>) {
  const server = await startServer({ '/rss/': answer })

  servers.push(server)

  const [source] = await database.db.insert(sources).values({ domain, kind: 'news', name: domain }).$returningId()

  await database.db.insert(feeds).values({ sourceId: source?.id ?? 0, url: `${server.origin}/rss/` })

  return server
}

/**
 * Runs the import as the command does, with a fetcher that may reach the test servers. The
 * command itself refuses them: they are on this computer. Returns the exit code and what the
 * command would print.
 */
async function importFromTestServers() {
  const lines: string[] = []
  const code = await runImport(database.url, {
    makeFetcher: (robots) => fetcherFor(servers, { robots }),
    wikipediaOrigin: null,
    write: (line) => lines.push(line),
  })

  return { code, stdout: `${lines.join('\n')}\n` }
}

/**
 * Runs `pnpm run import` the way it starts: as its own process, with the database from the
 * environment.
 */
async function runCommand(
  env: Record<string, string | undefined> = { DATABASE_URL: database.url },
  args: string[] = [],
) {
  try {
    const { stderr, stdout } = await promisify(execFile)(process.execPath, [script, ...args], {
      env: { ...process.env, ...env },
    })

    return { code: 0, stderr, stdout }
  } catch (error) {
    const { code, stderr, stdout } = error as { code: number; stderr: string; stdout: string }

    return { code, stderr, stdout }
  }
}

// A command that holds the process open after its work was the bug of #1313: it never ended.
// Each runs as its own process, against a database with nothing to do, and must end by itself
// with code 0 within the time-out, without a `process.exit`.
describe.each([['--country-facts'], ['--stadiums'], ['--fill-stadiums'], ['--completeness'], ['--item-clubs']])(
  'the command %s',
  (option) => {
    it('ends by itself when it is done', async () => {
      try {
        await promisify(execFile)(process.execPath, [script, option], {
          env: { ...process.env, DATABASE_URL: database.url },
          timeout: 30_000,
        })
      } catch (error) {
        const { code, killed, stderr, stdout } = error as {
          code: number
          killed: boolean
          stderr: string
          stdout: string
        }

        expect({ code, killed, stderr, stdout }).toEqual({ code: 0, killed: false, stderr: '', stdout: '' })
      }
    }, 40_000)
  },
)

describe('the import', () => {
  it('reads the feeds, stores their items, and prints a line for each feed', async () => {
    const server = await addFeed('krant.test', reply(200, recording, { 'Content-Type': 'text/xml' }))

    const { code, stdout } = await importFromTestServers()

    expect(code).toBe(0)
    expect(stdout.trim().split('\n')).toEqual([
      `${server.origin}/rss/: 50 new, 0 updated, 0 unchanged, 0 skipped; 50 relevant, 0 doubtful, 0 irrelevant`,
    ])
    expect(await database.db.select().from(items)).toHaveLength(50)
  })

  it('makes no duplicates when it runs again', async () => {
    const server = await addFeed('krant.test', reply(200, recording, { 'Content-Type': 'text/xml' }))

    await importFromTestServers()

    const { code, stdout } = await importFromTestServers()

    expect(code).toBe(0)
    expect(stdout.trim()).toBe(
      `${server.origin}/rss/: 0 new, 0 updated, 50 unchanged, 0 skipped; 50 relevant, 0 doubtful, 0 irrelevant`,
    )
    expect(await database.db.select().from(items)).toHaveLength(50)
  })

  it('exits with 1 when a feed fails, and still reads the other feeds', async () => {
    const down = await addFeed('kapot.test', reply(500, 'Kapot'))

    await addFeed('krant.test', reply(200, recording, { 'Content-Type': 'text/xml' }))

    const { code, stdout } = await importFromTestServers()
    const lines = stdout.trim().split('\n')

    expect(code).toBe(1)
    expect(lines[0]).toBe(`${down.origin}/rss/: failed, HTTP 500`)
    expect(lines[1]).toMatch(/: 50 new, 0 updated, 0 unchanged, 0 skipped; 50 relevant, 0 doubtful, 0 irrelevant$/u)
    expect(await database.db.select().from(items)).toHaveLength(50)
  })

  it('exits with 0 when the source asks us to wait or does not allow the feed: that is no failure of ours', async () => {
    await addFeed('druk.test', reply(429, 'Te druk', { 'Retry-After': '60' }))

    const { code, stdout } = await importFromTestServers()

    expect(code).toBe(0)
    expect(stdout).toContain('the source asks us to wait 60 seconds')
  })
})

describe('the import command', () => {
  it('says so when no source has a feed', async () => {
    const { code, stdout } = await runCommand()

    expect(code).toBe(0)
    expect(stdout).toContain('There are no feeds to read')
  })

  it('refuses a feed on this computer, and exits with 1', async () => {
    const server = await addFeed('lokaal.test', reply(200, recording, { 'Content-Type': 'text/xml' }))

    const { code, stdout } = await runCommand()

    expect(code).toBe(1)
    expect(stdout.trim()).toBe(`${server.origin}/rss/: failed, robots.txt: 127.0.0.1 is not on the public internet`)
    expect(server.requests).toEqual([])
    expect(await database.db.select().from(items)).toHaveLength(0)
  })

  it('stops with a clear message when there is no DATABASE_URL', async () => {
    const { code, stderr } = await runCommand({ DATABASE_URL: undefined })

    expect(code).not.toBe(0)
    expect(stderr).toContain('DATABASE_URL')
  })

  it('shows the health of the feeds with --status, and exits with 1 when a feed is unhealthy', async () => {
    const server = await addFeed('kapot.test', reply(500, 'Kapot'))

    await database.db.update(feeds).set({ failuresInARow: 3, lastError: 'HTTP 500' })

    const { code, stdout } = await runCommand(undefined, ['--status'])

    expect(code).toBe(1)
    expect(stdout).toContain('kapot.test: unhealthy')
    expect(server.requests).toEqual([])
  })

  it('stops before it does anything with an option it does not know', async () => {
    const server = await addFeed('krant.test', reply(200, recording, { 'Content-Type': 'text/xml' }))

    const { code, stderr } = await runCommand(undefined, ['--stats'])

    expect(code).not.toBe(0)
    expect(stderr).toContain("Unknown option '--stats'")
    expect(server.requests).toEqual([])
  })
})

describe('the check of the migrations', () => {
  let behind: TestDatabase

  beforeAll(async () => {
    behind = await createTestDatabase()
    // As if the deploy hadn't run its newest migration yet.
    await behind.pool.query('DELETE FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1')
    await behind.pool.query("INSERT INTO sources (domain, kind, name) VALUES ('wacht.test', 'news', 'wacht.test')")
  })

  afterAll(async () => {
    await behind?.drop()
  })

  async function countRows() {
    const [rows] = await behind.pool.query(
      'SELECT (SELECT COUNT(*) FROM sources) AS sources, (SELECT COUNT(*) FROM match_imports) AS matchImports, (SELECT COUNT(*) FROM squad_imports) AS squadImports',
    )

    return rows
  }

  it.each([
    [],
    ['--season', '2024/25'],
    ['--from-season', '2024/25'],
    ['--squad', '2024/25'],
    ['--from-squad', '2024/25'],
    ['--tables'],
    ['--old-site'],
  ])('stops with one line and exit code 1, and writes nothing: %s', async (...args) => {
    const before = await countRows()
    const { code, stderr, stdout } = await runCommand({ DATABASE_URL: behind.url }, args)

    expect(code).toBe(1)
    expect(stdout).toBe('')
    expect(stderr.trim().split('\n')).toHaveLength(1)
    expect(stderr).toMatch(/The database lacks the migration \d{4}_\w+\. Wait until the deploy has finished/)
    expect(await countRows()).toEqual(before)
  })

  it('says it in a line with --status and carries on', async () => {
    const { code, stderr, stdout } = await runCommand({ DATABASE_URL: behind.url }, ['--status'])

    expect(code).toBe(0)
    expect(stderr).toContain('The database lacks the migration')
    expect(stdout).toContain('Last run: none yet')
  })

  it('carries on without a word on a database that is up to date', async () => {
    const { code, stderr } = await runCommand({ DATABASE_URL: database.url }, ['--status'])

    expect(code).toBe(0)
    expect(stderr).toBe('')
  })

  it('warns and carries on with a database that is newer', async () => {
    await database.pool.query('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)', ['newer', 9e15])

    try {
      const { code, stderr } = await runCommand({ DATABASE_URL: database.url }, ['--status'])

      expect(code).toBe(0)
      expect(stderr).toContain('is newer')
    } finally {
      await database.pool.query('DELETE FROM __drizzle_migrations WHERE hash = ?', ['newer'])
    }
  })
})

describe('the option --no-wikipedia', () => {
  // Refuses every connection that leaves this computer, and says which one was tried.
  const guard = `data:text/javascript,${encodeURIComponent(`
    import net from 'node:net'
    const connect = net.Socket.prototype.connect
    net.Socket.prototype.connect = function (...args) {
      const [options] = Array.isArray(args[0]) ? args[0] : args
      const host = options?.host ?? (typeof args[1] === 'string' ? args[1] : 'localhost')
      if (!['localhost', '127.0.0.1', '::1'].includes(host) && options?.path === undefined) {
        process.stderr.write('ASKED ' + host + '\\n')
        process.nextTick(() => this.destroy(new Error('blocked by the test')))
        return this
      }
      return connect.apply(this, args)
    }
  `)}`

  it('runs the import of a new database without asking Wikipedia or Wikidata (#2863)', async () => {
    await database.pool.query('DELETE FROM match_imports')
    await database.pool.query('DELETE FROM squad_imports')

    const { stderr, stdout } = await promisify(execFile)(
      process.execPath,
      ['--import', guard, script, '--no-wikipedia'],
      { env: { ...process.env, DATABASE_URL: database.url }, timeout: 30_000 },
    )

    expect(stderr).not.toContain('ASKED')
    expect(stdout).toContain('There are no feeds to read')
    expect(await database.db.select().from(matchImports)).toEqual([])
    expect(await database.db.select().from(squadImports)).toEqual([])
  })

  it('goes with no other option', async () => {
    const { code, stderr } = await runCommand({ DATABASE_URL: database.url }, ['--no-wikipedia', '--status'])

    expect(code).toBe(2)
    expect(stderr).toContain('Wrong arguments')
  })
})

describe('the option --book-list', () => {
  it.each([[['--book-list']], [['--old-site', '--report', '--book-list']]])(
    'is refused without the import of the old site, and with its report: %j',
    async (args) => {
      const { code, stderr } = await runCommand({ DATABASE_URL: database.url }, args)

      expect(code).toBe(2)
      expect(stderr).toContain('Wrong arguments')
    },
  )
})
