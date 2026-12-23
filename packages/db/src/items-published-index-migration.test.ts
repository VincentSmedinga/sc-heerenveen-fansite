import type { RowDataPacket } from 'mysql2/promise'

import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { prepareDatabase } from './prepare.ts'
import { createTestDatabase } from './test-database.ts'

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

const migration = '0144_index_items_published_at'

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

const prepare = (folder: string) => prepareDatabase({ migrationsFolder: folder, seed: false, url: database.url })

async function expectTheNewIndexes() {
  expect((await indexes('items'))['items_published_at_id_idx']).toEqual(['published_at', 'id'])

  // Each foreign key to a line-up keeps its own index, which starts with the same column.
  for (const table of ['match_incidents', 'match_shootout_kicks']) {
    const found = await indexes(table)

    expect(found[`${table}_appearance_id_idx`]).toBeUndefined()
    expect(found[`${table}_appearance_fk`]).toEqual(['appearance_id', 'match_id', 'ours'])
  }
}

// The columns of every index of a table, in order, by the name of the index.
async function indexes(table: string) {
  const [rows] = await database.pool.query<RowDataPacket[]>(`SHOW INDEX FROM ${table}`)
  const columns: Record<string, string[]> = {}
  for (const row of rows) {
    ;(columns[String(row['Key_name'])] ??= []).push(String(row['Column_name']))
  }

  return columns
}

describe('the migration that adds the index on the date of the items', () => {
  it('adds it, removes the two double indexes and keeps the items', async () => {
    await prepare(oldFolder)
    await database.pool.query("INSERT INTO sources (name, domain, kind) VALUES ('Krant', 'krant.example', 'news')")
    await database.pool.query("INSERT INTO feeds (source_id, url) VALUES (1, 'https://krant.example/rss')")
    await database.pool.query(
      "INSERT INTO items (source_id, feed_id, item_key, title, url, published_at) VALUES (1, 1, 'a', 'Kop', 'https://krant.example/a', '2026-12-01 12:00:00')",
    )
    expect((await indexes('items'))['items_published_at_id_idx']).toBeUndefined()
    expect((await indexes('match_incidents'))['match_incidents_appearance_id_idx']).toBeDefined()

    await prepare(migrationsFolder)

    await expectTheNewIndexes()
    const [rows] = await database.pool.query<RowDataPacket[]>('SELECT title FROM items')
    expect(rows).toEqual([{ title: 'Kop' }])
  })

  it('finishes a run that stopped halfway', async () => {
    await prepare(oldFolder)
    await database.pool.query('CREATE INDEX items_published_at_id_idx ON items (published_at, id)')
    await database.pool.query('DROP INDEX match_incidents_appearance_id_idx ON match_incidents')

    await prepare(migrationsFolder)

    await expectTheNewIndexes()
  })
})
