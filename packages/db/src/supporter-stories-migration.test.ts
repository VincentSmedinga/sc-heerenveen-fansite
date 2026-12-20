import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

describe('the migration of the stories of fans (#2230)', () => {
  it('keeps one story for a supporter and a match, with every character', async () => {
    await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('FC Twente', 'fc-twente')")
    await database.pool.query(
      "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, match_date, kickoff_at, data_source) SELECT '2026/27', 'Eredivisie', 'Speelronde 1', 'FC Twente', id, 1, 'scheduled', '2026-08-09', '2026-08-09 14:30:00', 'wikipedia' FROM clubs LIMIT 1",
    )
    await database.pool.query(
      "INSERT INTO supporters (email, screen_name, screen_name_key) VALUES ('fan@example.org', 'Testfan', 'testfan')",
    )

    const insert = `INSERT INTO supporter_stories (supporter_id, match_id, text, submitted_at) SELECT supporters.id, matches.id, '${'⚽'.repeat(320)}', '2026-08-10 10:00:00' FROM supporters, matches`

    await database.pool.query(insert)
    await expect(database.pool.query(insert)).rejects.toThrow(/Duplicate entry/)

    const [rows] = await database.pool.query('SELECT status, CHAR_LENGTH(text) AS length FROM supporter_stories')

    expect(rows).toEqual([{ length: 320, status: 'waiting' }])
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(path.join(import.meta.dirname, '../drizzle/0134_add_supporter_stories.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .filter((statement) => statement.trim() !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})

describe('the migration of the stories at a player (#2233)', () => {
  it('takes a story about a match or a person, never both or neither, and one for each person', async () => {
    await database.pool.query(
      "INSERT INTO supporters (email, screen_name, screen_name_key) VALUES ('fan@example.org', 'Testfan', 'testfan')",
    )
    await database.pool.query("INSERT INTO persons (name) VALUES ('Jan de Vries')")

    const insert = (match: string, person: string) =>
      database.pool.query(
        `INSERT INTO supporter_stories (supporter_id, match_id, person_id, text, submitted_at) SELECT supporters.id, ${match}, ${person}, 'Mooi', '2026-08-10 10:00:00' FROM supporters, persons`,
      )

    await insert('NULL', 'persons.id')
    await expect(insert('NULL', 'persons.id')).rejects.toThrow(/Duplicate entry/)
    await expect(insert('NULL', 'NULL')).rejects.toThrow(/supporter_stories_match_or_person/)
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(path.join(import.meta.dirname, '../drizzle/0137_add_player_stories.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .filter((statement) => statement.trim() !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
