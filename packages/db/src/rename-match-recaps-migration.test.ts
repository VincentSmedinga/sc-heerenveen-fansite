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

const migration = '0153_rename_match_recaps'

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

/**
 * A database from before the migration, with a hidden and a visible report and lines in the log
 * of the admin: the two actions that get a new name, and one that keeps its own.
 */
async function fill() {
  await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

  for (const sql of [
    "INSERT INTO clubs (name, slug) VALUES ('Testdorp FC', 'testdorp-fc')",
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2001/02', 'Eredivisie', 'Speelronde 1', 'Testdorp FC', 1, 1, 'played', 1, 1, '2001-08-18', 'x')",
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2001/02', 'Eredivisie', 'Speelronde 2', 'Testdorp FC', 1, 0, 'played', 0, 2, '2001-08-25', 'x')",
    "INSERT INTO match_recaps (match_id, summary, hidden_at) VALUES (1, 'Een verzinsel.', '2026-12-29 10:00:00')",
    "INSERT INTO match_recaps (match_id, first_half, second_half, reactions, conclusion) VALUES (2, 'Een.', 'Twee.', 'Drie.', 'Vier.')",
    "INSERT INTO admin_users (email, role, first_name, created_at) VALUES ('redactie@example.test', 'editor', 'Demo', '2026-12-01 00:00:00')",
    "INSERT INTO audit_log (created_at, user_id, action, item_id) VALUES ('2026-12-29 10:00:00', 1, 'recap.hide', 1)",
    "INSERT INTO audit_log (created_at, user_id, action, item_id) VALUES ('2026-12-29 10:05:00', 1, 'recap.show', 2)",
    "INSERT INTO audit_log (created_at, user_id, action, item_id, reason, detail) VALUES ('2026-12-29 11:00:00', NULL, 'item.hide', 3, 'reden', 'toelichting')",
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

const reports = 'SELECT match_id, summary, first_half, second_half, reactions, conclusion, hidden_at FROM'
const log = 'SELECT id, created_at, user_id, action, item_id, reason, detail FROM audit_log ORDER BY id'

async function expectRenamed(before: Awaited<ReturnType<typeof read>>) {
  expect(await rows(`${reports} match_reports ORDER BY match_id`)).toEqual(before.reports)
  expect(await rows("SHOW TABLES LIKE 'match_recaps'")).toEqual([])

  const newNames: Record<string, string> = { 'recap.hide': 'report.hide', 'recap.show': 'report.show' }

  // Only the name of the action changes: the rest of each line is as it was.
  expect(await rows(log)).toEqual(
    before.log.map((line) => ({ ...line, action: newNames[String(line['action'])] ?? line['action'] })),
  )
  await expect(
    database.pool.query(
      "INSERT INTO audit_log (created_at, action, item_id) VALUES ('2026-12-30 10:00:00', 'recap.hide', 1)",
    ),
  ).rejects.toThrow()

  const names = await rows(
    `SELECT constraint_name AS name FROM information_schema.table_constraints
      WHERE table_schema = DATABASE() AND table_name = 'match_reports'`,
  )

  expect(names.map((row) => String(row['name'])).toSorted()).toEqual([
    'PRIMARY',
    'match_reports_has_text',
    'match_reports_match_id_matches_id_fk',
  ])

  await database.pool.query('DELETE FROM matches WHERE id = 1')
  expect(await rows('SELECT match_id FROM match_reports')).toEqual([{ match_id: 2 }])
}

/** What the tables hold before the migration, as they should hold it after. */
async function read() {
  return { log: await rows(log), reports: await rows(`${reports} match_recaps ORDER BY match_id`) }
}

describe(`the migration ${migration}`, () => {
  it('renames the table and the actions of the log, and keeps every report and line', async () => {
    await fill()
    const before = await read()

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    await expectRenamed(before)
  })

  it('finishes after it stopped after any of its statements, and can run twice', async () => {
    await fill()
    const before = await read()
    const all = await statements()

    // Each time it stops one statement later and starts again from the first one.
    for (let stop = 1; stop <= all.length; stop++) {
      for (const statement of all.slice(0, stop)) {
        await database.pool.query(statement)
      }
    }

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    await expectRenamed(before)
  })
})
