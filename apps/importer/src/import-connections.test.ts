import type { TestDatabase } from '@fansite/db/test-database'
import type { Connection } from 'mysql2/promise'

import { feeds, items, sources } from '@fansite/db/schema'
import { connectToServer, createTestDatabase } from '@fansite/db/test-database'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { TestServer } from './test-server.ts'

import { connect } from './connect.ts'
import { runImport } from './import-feeds.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

// The importer has to stay within the connections of the host (#2365): a command opens no
// more than the size of its pool, however many feeds it reads next to each other.

const feedXml = (name: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${name}</title>` +
  `<item><title>Kop van ${name}</title><link>https://${name}.test/kop</link><guid isPermaLink="false">${name}</guid>` +
  '<pubDate>Tue, 20 Oct 2026 11:58:00 GMT</pubDate></item></channel></rss>'

let database: TestDatabase
let sampler: Connection | undefined
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
  sampler = await connectToServer()
})

afterAll(async () => {
  await sampler?.end()
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/** Runs the import over 8 feeds and says the most connections the command had open. */
async function mostConnectionsOfARun() {
  await database.pool.query('DELETE FROM sources')

  for (let feed = 0; feed < 8; feed++) {
    const name = `krant${feed}`
    const server = await startServer({ '/rss/': reply(200, feedXml(name), { 'Content-Type': 'text/xml' }) })

    servers.push(server)

    const [source] = await database.db
      .insert(sources)
      .values({ domain: `${name}.test`, kind: 'news', name })
      .$returningId()

    await database.db.insert(feeds).values({ sourceId: source?.id ?? 0, url: `${server.origin}/rss/` })
  }

  // What the pool of the test itself holds, which is not the command.
  const before = await openConnections()
  let most = 0
  let running = true
  const watching = (async () => {
    while (running) {
      most = Math.max(most, await openConnections())
      await sleep(5)
    }
  })()

  try {
    const code = await runImport(database.url, {
      makeFetcher: (robots) => fetcherFor(servers, { robots }),
      wikipediaOrigin: null,
      write: () => undefined,
    })

    expect(code).toBe(0)
  } finally {
    running = false
    await watching
  }

  expect(await database.db.select().from(items)).toHaveLength(8)

  return most - before
}

/** How many connections to the database of the test are open, apart from the one that asks. */
async function openConnections() {
  const [rows] = await sampler!.query(
    'SELECT COUNT(*) AS open FROM information_schema.PROCESSLIST WHERE DB = ? AND ID <> CONNECTION_ID()',
    [new URL(database.url).pathname.slice(1)],
  )

  return Number((rows as { open: number }[])[0]?.open)
}

describe('the connections of an importer command', () => {
  it('opens at most 3 while it reads 8 feeds, with the standard settings', async () => {
    const most = await mostConnectionsOfARun()

    expect(most).toBeGreaterThan(0)
    expect(most).toBeLessThanOrEqual(3)
  })

  it('opens at most as many as DATABASE_IMPORTER_POOL_SIZE says, and still finishes', async () => {
    vi.stubEnv('DATABASE_IMPORTER_POOL_SIZE', '2')

    expect(await mostConnectionsOfARun()).toBeLessThanOrEqual(2)
  })
})

describe('connect of the importer', () => {
  it('stops on an invalid setting, with a message that names it', () => {
    vi.stubEnv('DATABASE_IMPORTER_POOL_SIZE', 'veel')

    expect(() => connect(database.url)).toThrow(/- DATABASE_IMPORTER_POOL_SIZE: /)
  })
})
