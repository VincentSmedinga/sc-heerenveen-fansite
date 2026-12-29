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

const migration = '0152_rename_match_record_tables'

let database: TestDatabase
let oldFolder: string
let newFolder: string

/** A copy of the migrations whose journal stops after the first `count` of them. */
async function migrationsUntil(count: (tags: string[]) => number) {
  const folder = await mkdtemp(join(tmpdir(), 'fansite-migrations-'))
  await cp(migrationsFolder, folder, { recursive: true })

  const journalPath = join(folder, 'meta', '_journal.json')
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as { entries: { tag: string }[] }

  journal.entries = journal.entries.slice(0, count(journal.entries.map((entry) => entry.tag)))
  await writeFile(journalPath, JSON.stringify(journal))

  return folder
}

beforeEach(async () => {
  database = await createTestDatabase({ migrate: false })

  // The migrations as they were before this one, and as they were with it: a later one gives
  // one of the old names to another table.
  oldFolder = await migrationsUntil((tags) => tags.indexOf(migration))
  newFolder = await migrationsUntil((tags) => tags.indexOf(migration) + 1)
})

afterEach(async () => {
  await rm(oldFolder, { force: true, recursive: true })
  await rm(newFolder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeEach has already reported.
  await database?.drop()
})

/** A database from before the migration, with a match that has a row in each table involved. */
async function fill() {
  await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

  for (const sql of [
    "INSERT INTO clubs (name, slug) VALUES ('Testdorp FC', 'testdorp-fc')",
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2026/27', 'Eredivisie', 'Speelronde 1', 'Testdorp FC', 1, 1, 'played', 1, 1, '2026-08-08', 'x')",
    "INSERT INTO match_reports (match_id, status, source, formation_ours) VALUES (1, 'klaar', 'wedstrijdformulier', '4-3-3')",
    "INSERT INTO match_appearances (match_id, ours, name, starter, place) VALUES (1, 1, 'Demo', 1, 1)",
    "INSERT INTO match_shootout_kicks (match_id, ours, round, appearance_id, outcome) VALUES (1, 1, 1, 1, 'raak')",
    "INSERT INTO match_unreported_cards (match_id, ours, name, kind, created_at) VALUES (1, 1, 'Demo', 'geel', '2026-08-08 20:00:00')",
    "INSERT INTO players (season, source, name, search_term) VALUES ('2026/27', 'selectie', 'Demo', 'Demo')",
    'INSERT INTO match_reported_assists (match_id, player_id, assists) VALUES (1, 1, 1)',
  ]) {
    await database.pool.query(sql)
  }
}

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

async function statements() {
  const file = await readFile(join(migrationsFolder, `${migration}.sql`), 'utf8')

  return file
    .split('--> statement-breakpoint')
    .map((statement) => statement.trim())
    .filter((statement) => statement !== '')
}

const tables = [
  'match_records',
  'match_appearances',
  'match_shootout_kicks',
  'match_unrecorded_cards',
  'match_source_assists',
]

async function expectDeletedWithMatch() {
  await database.pool.query('DELETE FROM matches WHERE id = 1')

  for (const table of tables) {
    expect(await rows(`SELECT match_id FROM ${table}`)).toEqual([])
  }
}

async function expectRenamed() {
  for (const table of tables) {
    expect(await rows(`SELECT match_id FROM ${table}`)).toEqual([{ match_id: 1 }])
  }

  expect(await rows('SELECT status, source, formation_ours FROM match_records')).toEqual([
    { formation_ours: '4-3-3', source: 'wedstrijdformulier', status: 'klaar' },
  ])
  expect(await rows("SHOW TABLES LIKE 'match_reports'")).toEqual([])
  expect(await rows("SHOW TABLES LIKE 'match_unreported_cards'")).toEqual([])
  expect(await rows("SHOW TABLES LIKE 'match_reported_assists'")).toEqual([])

  const names = await rows(
    `SELECT constraint_name AS name FROM information_schema.table_constraints
      WHERE table_schema = DATABASE() AND table_name IN ('${tables.join("', '")}')
     UNION SELECT index_name FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name IN ('${tables.join("', '")}')`,
  )
  const all = names.map((row) => String(row['name']))

  expect(all.filter((name) => /report/i.test(name))).toEqual([])
  expect(all).toEqual(
    expect.arrayContaining([
      'match_records_match_id_matches_id_fk',
      'match_records_saved_by_admin_users_id_fk',
      'match_records_source_not_empty',
      'match_records_formation_ours_shape',
      'match_records_formation_opponent_shape',
      'match_appearances_match_id_match_records_match_id_fk',
      'match_shootout_kicks_match_id_match_records_match_id_fk',
      'match_unrecorded_cards_match_fk',
      'match_unrecorded_cards_person_fk',
      'match_unrecorded_cards_stoppage_needs_minute',
      'match_unrecorded_cards_match_id_idx',
      'match_unrecorded_cards_person_id_idx',
      'match_source_assists_match_fk',
      'match_source_assists_player_fk',
      'match_source_assists_given',
      'match_source_assists_player_id_idx',
    ]),
  )
}

describe(`the migration ${migration}`, () => {
  it('renames the tables and what carries their names, keeps the rows and still deletes with the match', async () => {
    await fill()
    await prepareDatabase({ migrationsFolder: newFolder, seed: false, url: database.url })

    await expectRenamed()
    await expectDeletedWithMatch()
  })

  it('finishes after it stopped after any of its statements, and can run twice', async () => {
    await fill()

    const all = await statements()

    // Each time it stops one statement later and starts again from the first one.
    for (let stop = 1; stop <= all.length; stop++) {
      for (const statement of all.slice(0, stop)) {
        await database.pool.query(statement)
      }
    }

    await prepareDatabase({ migrationsFolder: newFolder, seed: false, url: database.url })

    await expectRenamed()
    await expectDeletedWithMatch()
  })
})
