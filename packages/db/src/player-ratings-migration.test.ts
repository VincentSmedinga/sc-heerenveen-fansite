import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'

import { rm } from 'node:fs/promises'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { migrationsBeforeTheRename } from './before-the-rename.testing.ts'
import { prepareDatabase } from './prepare.ts'
import { createTestDatabase } from './test-database.ts'

// Up to the rename of the tables (#2919), which this test doesn't know about.
let migrationsFolder: string

const migration = '0104_add_player_ratings'

let database: TestDatabase

beforeEach(async () => {
  migrationsFolder = await migrationsBeforeTheRename()
  database = await createTestDatabase({ migrate: false })
  await prepareDatabase({ migrationsFolder, seed: false, url: database.url })
})

afterEach(async () => {
  await rm(migrationsFolder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeEach has already reported.
  await database?.drop()
})

async function addAppearanceAndSupporter() {
  await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")

  const [match] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO matches (competition, round, season, match_date, kickoff_at, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2026/27', '2026-08-08', '2026-08-08 16:45:00', 'NEC', (SELECT id FROM clubs WHERE slug = 'nec'), 1, 'played', 1, 0)",
  )

  // These rows say nothing about `place` (#1937), which the schema of today requires.
  await database.pool.query('ALTER TABLE match_appearances ALTER COLUMN IF EXISTS place SET DEFAULT 1')
  await database.pool.query("INSERT INTO match_reports (match_id, status) VALUES (?, 'klaar')", [match.insertId])

  const [appearance] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO match_appearances (match_id, ours, name, starter) VALUES (?, 1, 'Test Speler', 1)",
    [match.insertId],
  )
  const [supporter] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO supporters (screen_name, screen_name_key, email) VALUES ('Tjalle', 'tjalle', 'tjalle@example.test')",
  )

  return { appearanceId: appearance.insertId, supporterId: supporter.insertId }
}

const rate = (supporterId: null | number, appearanceId: number, grade: number) =>
  database.pool.query('INSERT INTO player_ratings (supporter_id, appearance_id, grade) VALUES (?, ?, ?)', [
    supporterId,
    appearanceId,
    grade,
  ])

const total = async () => {
  const [rows] = await database.pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM player_ratings')

  return rows
}

describe(`the migration ${migration}`, () => {
  it('makes the table in utf8mb4, empty', async () => {
    const [collation] = await database.pool.query<RowDataPacket[]>(
      "SELECT TABLE_COLLATION AS collation FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'player_ratings'",
    )

    expect(await total()).toEqual([{ total: 0 }])
    expect(collation).toEqual([{ collation: 'utf8mb4_unicode_ci' }])
  })

  it('accepts a grade in the range of today, 3 to 9.5 since 0123_half_grades, one for each supporter and player, and refuses another grade', async () => {
    const { appearanceId, supporterId } = await addAppearanceAndSupporter()

    await expect(rate(supporterId, appearanceId, 2.5)).rejects.toThrow()
    await expect(rate(supporterId, appearanceId, 10)).rejects.toThrow()
    await expect(rate(supporterId, appearanceId, 3)).resolves.toBeDefined()
    await expect(rate(supporterId, appearanceId, 9.5)).rejects.toThrow(/Duplicate entry/)
  })

  it('keeps the grade without a link when the account goes, and loses it with the player of the record', async () => {
    const { appearanceId, supporterId } = await addAppearanceAndSupporter()

    await rate(supporterId, appearanceId, 7)
    await database.pool.query('DELETE FROM supporters WHERE id = ?', [supporterId])

    const [kept] = await database.pool.query<RowDataPacket[]>('SELECT supporter_id, grade FROM player_ratings')

    // A decimal since 0123_half_grades, which the pool reads as text.
    expect(kept).toEqual([{ grade: '7.0', supporter_id: null }])

    await database.pool.query('DELETE FROM match_appearances WHERE id = ?', [appearanceId])

    expect(await total()).toEqual([{ total: 0 }])
  })
})
