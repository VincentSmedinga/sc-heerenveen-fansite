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

const migration = '0140_drop_visit_tables'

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

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

const prepare = (folder: string) => prepareDatabase({ migrationsFolder: folder, seed: false, url: database.url })

const tables = [
  'browser_visitors',
  'daily_visitors',
  'page_transitions',
  'page_views',
  'visit_exclusions',
  'visitor_hashes',
  'visitor_salts',
]

describe('the migration that drops the tables of the visit counter', () => {
  it('drops the seven tables, with their rows, and does nothing the second time', async () => {
    await prepare(oldFolder)
    await database.pool.query("INSERT INTO page_views (day, path, views) VALUES ('2026-12-01', '/', 3)")
    await database.pool.query("INSERT INTO daily_visitors (day, visitors) VALUES ('2026-12-01', 2)")
    await database.pool.query("INSERT INTO visitor_salts (day, salt) VALUES ('2026-12-01', REPEAT('a', 64))")

    for (const table of tables) {
      expect(await rows(`SHOW TABLES LIKE '${table}'`), table).toHaveLength(1)
    }

    await prepare(migrationsFolder)

    for (const table of tables) {
      expect(await rows(`SHOW TABLES LIKE '${table}'`), table).toEqual([])
    }

    await prepare(migrationsFolder)
    expect(await rows("SHOW TABLES LIKE 'page_views'")).toEqual([])
  })

  it('leaves the other tables alone', async () => {
    await prepare(oldFolder)
    await prepare(migrationsFolder)
    expect(await rows("SHOW TABLES LIKE 'supporters'")).toHaveLength(1)
  })
})
