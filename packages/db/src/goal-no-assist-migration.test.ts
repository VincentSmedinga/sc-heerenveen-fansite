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

const migration = '0147_add_goal_no_assist'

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

/** A played match with one goal, as the database holds it before the migration. */
async function insertGoal() {
  await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('Testdorp FC', 'testdorp-fc')")
  await database.pool.query(
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2026/27', 'KNVB Beker', 'Tweede ronde', 'Testdorp FC', 1, 1, 'played', 1, 0, '2026-10-28', 'x')",
  )
  await database.pool.query("INSERT INTO match_goals (match_id, ours, minute, player) VALUES (1, 1, 10, 'Scorer')")
}

const marks = async () => {
  const [rows] = await database.pool.query<RowDataPacket[]>('SELECT no_assist FROM match_goals')

  return rows.map((row) => row['no_assist'])
}

describe(`the migration ${migration}`, () => {
  it('leaves every stored goal without the mark', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await insertGoal()

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await marks()).toEqual([0])
  })

  it('finishes when the column is there already, as after a run that stopped', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await insertGoal()
    await database.pool.query('ALTER TABLE match_goals ADD COLUMN no_assist boolean DEFAULT false NOT NULL')

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await marks()).toEqual([0])
  })
})
