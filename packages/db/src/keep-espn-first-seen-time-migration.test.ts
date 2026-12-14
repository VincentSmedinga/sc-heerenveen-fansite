import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'

import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { prepareDatabase } from './prepare.ts'
import { createTestDatabase } from './test-database.ts'

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

const migration = '0126_keep_espn_first_seen_time'

let database: TestDatabase
let oldFolder: string

beforeEach(async () => {
  database = await createTestDatabase({ migrate: false })

  // The migrations as they were before this one: the same files, without it and the ones after
  // it in the journal.
  oldFolder = await mkdtemp(join(tmpdir(), 'fansite-migrations-'))
  await cp(migrationsFolder, oldFolder, { recursive: true })

  const journalPath = join(oldFolder, 'meta', '_journal.json')
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as { entries: { tag: string }[] }

  journal.entries = journal.entries.slice(
    0,
    journal.entries.findIndex((entry) => entry.tag === migration),
  )
  await writeFile(journalPath, JSON.stringify(journal))
})

afterEach(async () => {
  await rm(oldFolder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeEach has already reported.
  await database?.drop()
})

async function addItem(source: { feedId: number; sourceId: number }, key: string, publishedAt: string) {
  await database.pool.query(
    "INSERT INTO items (source_id, feed_id, item_key, title, url, published_at, first_seen_at, last_seen_at) VALUES (?, ?, ?, 'Een kop', 'https://example.test/', ?, '2026-12-01 10:00:00', '2026-12-12 10:00:00')",
    [source.sourceId, source.feedId, key, publishedAt],
  )
}

/** A source with one feed, and the ids of both. */
async function addSource(domain: string) {
  const [source] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO sources (name, domain, kind) VALUES (?, ?, 'news')",
    [domain, domain],
  )
  const [feed] = await database.pool.query<ResultSetHeader>('INSERT INTO feeds (source_id, url) VALUES (?, ?)', [
    source.insertId,
    `https://${domain}/rss`,
  ])

  return { feedId: feed.insertId, sourceId: source.insertId }
}

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

describe(`the migration ${migration}`, () => {
  it('sets a later time of an item of ESPN NL back to the time first seen, hidden or not, and changes nothing else', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

    const espn = await addSource('www.espn.nl')
    const other = await addSource('krant.test')

    await addItem(espn, 'later', '2026-12-05 10:00:00')
    await addItem(espn, 'earlier', '2026-11-30 10:00:00')
    await addItem(espn, 'equal', '2026-12-01 10:00:00')
    await addItem(espn, 'hidden', '2026-12-05 10:00:00')
    await addItem(other, 'other', '2026-12-05 10:00:00')

    const [user] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO admin_users (email, role) VALUES ('sanne@example.test', 'editor')",
    )

    await database.pool.query(
      "UPDATE items SET hidden_at = '2026-12-02 10:00:00', hidden_by = ?, hidden_reason = 'dubbel' WHERE item_key = 'hidden'",
      [user.insertId],
    )

    const before = await rows('SELECT * FROM items ORDER BY id')

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await rows('SELECT * FROM items ORDER BY id')).toMatchObject(
      before.map((row) =>
        row['item_key'] === 'later' || row['item_key'] === 'hidden'
          ? { ...row, published_at: row['first_seen_at'] as Date }
          : row,
      ),
    )
  })
})
