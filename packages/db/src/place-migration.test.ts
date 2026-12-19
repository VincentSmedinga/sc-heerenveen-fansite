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

const migration = '0133_add_appearance_place'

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

/** A played match with a report: two players of each team, added in a mixed order. */
async function insertReport() {
  await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('Testdorp FC', 'testdorp-fc')")
  await database.pool.query(
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2026/27', 'KNVB Beker', 'Tweede ronde', 'Testdorp FC', 1, 1, 'played', 1, 1, '2026-10-28', 'x')",
  )
  await database.pool.query("INSERT INTO match_reports (match_id, status) VALUES (1, 'bezig')")
  await database.pool.query(
    "INSERT INTO match_appearances (match_id, ours, name, starter) VALUES (1, 1, 'Eerste', 1), (1, 0, 'Ander', 1), (1, 1, 'Tweede', 1), (1, 0, 'Nog een', 1)",
  )
}

const places = async () => {
  const [rows] = await database.pool.query<RowDataPacket[]>(
    'SELECT name, place FROM match_appearances ORDER BY ours DESC, place',
  )

  return rows.map((row) => [row['name'], row['place']])
}

const wanted = [
  ['Eerste', 1],
  ['Tweede', 2],
  ['Ander', 1],
  ['Nog een', 2],
]

describe(`the migration ${migration}`, () => {
  it('numbers the players of each team in the order of their ids', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await insertReport()

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await places()).toEqual(wanted)
  })

  it('can run twice, and keeps a place that was given since', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await insertReport()
    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })
    await database.pool.query("UPDATE match_appearances SET place = 3 WHERE name = 'Eerste'")

    // The journal keeps the migration from running again, so run the statements themselves.
    const sql = await readFile(join(migrationsFolder, `${migration}.sql`), 'utf8')

    for (const statement of sql.split('--> statement-breakpoint')) {
      await database.pool.query(statement)
    }

    expect(await places()).toEqual([['Tweede', 2], ['Eerste', 3], ...wanted.slice(2)])
  })
})
