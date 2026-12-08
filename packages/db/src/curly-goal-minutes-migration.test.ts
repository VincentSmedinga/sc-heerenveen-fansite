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

const migration = '0125_curly_goal_minutes'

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

const change = (part: null | string, oldValue: string, newValue: null | string) =>
  database.pool.query(
    "INSERT INTO match_changes (season, competition, round, changed, part, class, reason, old_value, new_value, status, first_seen_at, last_seen_at) VALUES ('2026/27', 'Eredivisie', 'Speelronde 1', 'doelpunten', ?, 'suspicious', 'reden', ?, ?, 'pending', NOW(), NOW())",
    [part, oldValue, newValue],
  )

describe(`the migration ${migration}`, () => {
  it('writes the minutes of the stored lists of goals with a curly apostrophe, and leaves names and other parts alone', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

    await change('goals', "12' Oyen, 45+1' O'Neill (tegenstander, eigen doelpunt)", "12' Oyen")
    await change('goals', 'geen doelpunten', null)
    await change(null, "home FC Twente: 1-0; 45+2' Van Bergen (ours)", null)

    await database.pool.query("INSERT INTO clubs (slug, name) VALUES ('fc-twente', 'FC Twente')")
    const [match] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO matches (competition, round, season, match_date, date_text, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2026/27', '2026-08-11', 'dag', 'FC Twente', (SELECT id FROM clubs WHERE slug = 'fc-twente'), 1, 'played', 1, 0)",
    )
    const [user] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO admin_users (email, role) VALUES ('sanne@example.test', 'editor')",
    )

    await database.pool.query(
      "INSERT INTO match_edits (match_id, goals_edited, edited_by, edited_at, before_match, before_goals, reported_goals) VALUES (?, 1, ?, NOW(), '{}', '[]', ?)",
      [match.insertId, user.insertId, "80' D'Arcy (strafschop)"],
    )

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await rows('SELECT old_value, new_value FROM match_changes ORDER BY id')).toEqual([
      { new_value: '12’ Oyen', old_value: "12’ Oyen, 45+1’ O'Neill (tegenstander, eigen doelpunt)" },
      { new_value: null, old_value: 'geen doelpunten' },
      { new_value: null, old_value: "home FC Twente: 1-0; 45+2' Van Bergen (ours)" },
    ])
    expect(await rows('SELECT reported_goals FROM match_edits')).toEqual([
      { reported_goals: "80’ D'Arcy (strafschop)" },
    ])
  })
})
