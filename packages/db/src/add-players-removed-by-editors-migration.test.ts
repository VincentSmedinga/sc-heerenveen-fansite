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

const migration = '0160_add_players_removed_by_editors'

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

const marked = async () =>
  (await rows('SELECT name FROM players WHERE removed_by_editors = 1 ORDER BY id')).map((row) => row['name'] as string)

describe(`the migration ${migration}`, () => {
  it('marks who the editors took out and did not put back', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await database.pool.query(
      `INSERT INTO players (id, season, name, search_term, in_squad) VALUES
        (1, '2026/27', 'Testspeler Eruit', 'Eruit', 0),
        (2, '2026/27', 'Testspeler Vertrokken', 'Vertrokken', 0),
        (3, '2026/27', 'Testspeler Terug', 'Terug', 0),
        (4, '2026/27', 'Testspeler Weer Eruit', 'Eruit', 0),
        (5, '2026/27', 'Testspeler Erin', 'Erin', 1)`,
    )
    await database.pool.query(
      `INSERT INTO audit_log (created_at, action, item_id, detail) VALUES
        ('2026-12-30 10:00:00', 'player.remove', 1, 'Uit de selectie gehaald'),
        ('2026-12-30 10:00:00', 'player.remove', 3, 'Uit de selectie gehaald'),
        ('2026-12-30 11:00:00', 'player.edit', 3, 'Weer in de selectie gezet: Testspeler Terug'),
        ('2026-12-30 10:00:00', 'player.remove', 4, 'Uit de selectie gehaald'),
        ('2026-12-30 11:00:00', 'player.edit', 4, 'Weer in de selectie gezet: Testspeler Weer Eruit'),
        ('2026-12-30 12:00:00', 'player.remove', 4, 'Uit de selectie gehaald'),
        ('2026-12-30 10:00:00', 'player.remove', 5, 'Uit de selectie gehaald')`,
    )

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await marked()).toEqual(['Testspeler Eruit', 'Testspeler Weer Eruit'])
  })

  it('can run again after it stopped halfway', async () => {
    // The database is empty before this, so this is also the run on an empty database.
    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    const file = await readFile(join(migrationsFolder, `${migration}.sql`), 'utf8')

    for (const statement of file.split('--> statement-breakpoint')) {
      await database.pool.query(statement)
    }

    expect(await marked()).toEqual([])
  })
})
