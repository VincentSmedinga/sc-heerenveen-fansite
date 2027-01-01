import type { RowDataPacket } from 'mysql2/promise'

import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { prepareDatabase } from './prepare.ts'
import { playerSources, playerStatSources } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

const migration = '0154_rename_record_values'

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
 * A database from before the migration, with every old value in its column, and beside them the
 * values and the typed reasons that must stay as they are.
 */
async function fill() {
  await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

  for (const sql of [
    "INSERT INTO clubs (name, slug) VALUES ('Testdorp FC', 'testdorp-fc')",
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, date_text) VALUES ('2001/02', 'Eredivisie', 'Speelronde 1', 'Testdorp FC', 1, 1, 'played', 1, 1, '2001-08-18', 'x')",
    "INSERT INTO admin_users (email, role, first_name, created_at) VALUES ('redactie@example.test', 'editor', 'Demo', '2026-12-01 00:00:00')",
    "INSERT INTO players (season, name, search_term, source) VALUES ('2001/02', 'Piet Proef', 'Proef', 'verslag'), ('2001/02', 'Kees Test', 'Test', 'selectie')",
    "INSERT INTO squad_completeness (season, probability, level, player_count, best_source, checks, calculated_at) VALUES ('2000/01', 40, 'deels', 24, 'verslag', '[]', '2026-12-29 09:00:00'), ('2001/02', 95, 'compleet', 28, 'selectie', '[]', '2026-12-29 09:00:00')",
    "INSERT INTO player_stat_differences (player_id, season, competition, compared_with, table_goals, other_goals, status, first_seen_at, last_seen_at) VALUES (1, '2001/02', 'Eredivisie', 'reports', 1, 2, 'pending', '2026-12-29 09:00:00', '2026-12-29 09:00:00'), (2, '2001/02', 'Eredivisie', 'matches', 1, 2, 'pending', '2026-12-29 09:00:00', '2026-12-29 09:00:00')",
    "INSERT INTO match_edits (match_id, kickoff_edited, result_edited, goals_edited, facts_edited, edited_by, edited_at, reason, before_match, before_goals) VALUES (1, 0, 1, 0, 0, 1, '2026-12-29 10:00:00', 'Verslag van de wedstrijd', '{}', '[]')",
    ...[
      ['Verslag van de wedstrijd', 'Verslag (klaar), 11 spelers'],
      ['Verslag van de wedstrijd', 'Verslag (bezig), 1 speler'],
      ['Verslag bijgehouden tijdens de wedstrijd', 'Uitslag: 1-1'],
      // Older texts of the code: taking a record away, and a difference in the goals.
      ['een reden van een redacteur', 'Verslag weggehaald'],
      ['nog een reden', 'Verslag weggehaald; doelpunten teruggezet'],
      ['', 'Doelpunten Eredivisie 2001/02: selectietabel 1, verslagen 2'],
      // Typed by an editor: the same words, but not the text of the code.
      ['verslag van de wedstrijd', 'verslag (klaar), getypt'],
      ['Ik zag het in het Verslag van de wedstrijd', 'Verslag (half), iets anders'],
    ].map(
      ([reason, detail]) =>
        `INSERT INTO audit_log (created_at, user_id, action, item_id, reason, detail) VALUES ('2026-12-29 11:00:00', 1, 'match.edit', 1, '${reason}', '${detail}')`,
    ),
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

const queries = {
  differences: 'SELECT * FROM player_stat_differences ORDER BY id',
  edits: 'SELECT * FROM match_edits ORDER BY match_id',
  log: 'SELECT * FROM audit_log ORDER BY id',
  players: 'SELECT * FROM players ORDER BY id',
  squads: 'SELECT * FROM squad_completeness ORDER BY season',
}

/** Every row of the tables the migration touches. */
async function read() {
  return {
    differences: await rows(queries.differences),
    edits: await rows(queries.edits),
    log: await rows(queries.log),
    players: await rows(queries.players),
    squads: await rows(queries.squads),
  }
}

/** The new value of each old one. */
const renamed: Record<string, string> = {
  'Doelpunten Eredivisie 2001/02: selectietabel 1, verslagen 2':
    'Doelpunten Eredivisie 2001/02: selectietabel 1, wedstrijdgegevens 2',
  reports: 'records',
  verslag: 'wedstrijdgegevens',
  'Verslag (bezig), 1 speler': 'Wedstrijdgegevens (bezig), 1 speler',
  'Verslag (klaar), 11 spelers': 'Wedstrijdgegevens (klaar), 11 spelers',
  'Verslag bijgehouden tijdens de wedstrijd': 'Wedstrijdgegevens bijgehouden tijdens de wedstrijd',
  'Verslag van de wedstrijd': 'Wedstrijdgegevens',
  'Verslag weggehaald': 'Wedstrijdgegevens weggehaald',
  'Verslag weggehaald; doelpunten teruggezet': 'Wedstrijdgegevens weggehaald; doelpunten teruggezet',
}

async function expectRenamed(before: Awaited<ReturnType<typeof read>>) {
  const after = (table: RowDataPacket[], ...columns: string[]) =>
    table.map((row) => ({
      ...row,
      ...Object.fromEntries(columns.map((column) => [column, renamed[String(row[column])] ?? row[column]])),
    }))

  expect(await read()).toEqual({
    differences: after(before.differences, 'compared_with'),
    edits: after(before.edits, 'reason'),
    log: after(before.log, 'reason', 'detail'),
    // A later migration adds `removed_by_editors`, off for every row here (#3041).
    players: after(before.players, 'source').map((row) => ({ ...row, removed_by_editors: 0 })),
    squads: after(before.squads, 'best_source'),
  })

  const type = (values: readonly string[]) => `enum(${values.map((value) => `'${value}'`).join(',')})`

  expect(await rows("SHOW COLUMNS FROM players LIKE 'source'")).toMatchObject([{ Type: type(playerSources) }])
  expect(await rows("SHOW COLUMNS FROM squad_completeness LIKE 'best_source'")).toMatchObject([
    { Type: type(playerSources) },
  ])
  expect(await rows("SHOW COLUMNS FROM player_stat_differences LIKE 'compared_with'")).toMatchObject([
    { Type: type(playerStatSources) },
  ])
}

describe(`the migration ${migration}`, () => {
  it('renames the stored values, and keeps every row and every typed reason', async () => {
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
