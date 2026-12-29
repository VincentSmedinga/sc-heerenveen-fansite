import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'

import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { migrationsBeforeTheRename } from './before-the-rename.testing.ts'
import { prepareDatabase } from './prepare.ts'
import { createTestDatabase } from './test-database.ts'

// Up to the rename of the tables (#2919), which this test doesn't know about.
let migrationsFolder: string

const migration = '0123_half_grades'

let database: TestDatabase
let oldFolder: string

beforeEach(async () => {
  migrationsFolder = await migrationsBeforeTheRename()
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
  await rm(migrationsFolder, { force: true, recursive: true })
  await rm(oldFolder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeEach has already reported.
  await database?.drop()
})

/** A played match with three of our players in its record, a head coach, three supporters. */
async function addMatch() {
  await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")

  const [match] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO matches (competition, round, season, match_date, kickoff_at, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2026/27', '2026-08-08', '2026-08-08 16:45:00', 'NEC', (SELECT id FROM clubs WHERE slug = 'nec'), 1, 'played', 1, 0)",
  )
  // These rows say nothing about `place` (#1937), which the schema of today requires.
  await database.pool.query('ALTER TABLE match_appearances ALTER COLUMN IF EXISTS place SET DEFAULT 1')
  await database.pool.query("INSERT INTO match_reports (match_id, status) VALUES (?, 'klaar')", [match.insertId])

  const [coach] = await database.pool.query<ResultSetHeader>(
    "INSERT INTO staff (role, name, start_date, start_precision) VALUES ('coach', 'Test Trainer', '2026-01-01', 'day')",
  )
  const supporters: number[] = []
  const appearances: number[] = []

  for (const name of ['Tjalle', 'Pompebled', 'Sjoerd']) {
    const [supporter] = await database.pool.query<ResultSetHeader>(
      'INSERT INTO supporters (screen_name, screen_name_key, email) VALUES (?, ?, ?)',
      [name, name.toLowerCase(), `${name.toLowerCase()}@example.test`],
    )
    const [appearance] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO match_appearances (match_id, ours, name, starter) VALUES (?, 1, 'Test Speler', 1)",
      [match.insertId],
    )

    supporters.push(supporter.insertId)
    appearances.push(appearance.insertId)
  }

  return { appearances, matchId: match.insertId, staffId: coach.insertId, supporters }
}

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

describe(`the migration ${migration}`, () => {
  it('keeps the grades given before, and moves one under 3 or above 9.5 to the nearest end', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })

    const { appearances, matchId, staffId, supporters } = await addMatch()

    for (const [index, grade] of [1, 7, 10].entries()) {
      await database.pool.query('INSERT INTO player_ratings (supporter_id, appearance_id, grade) VALUES (?, ?, ?)', [
        supporters[0],
        appearances[index],
        grade,
      ])
      await database.pool.query(
        'INSERT INTO coach_ratings (supporter_id, match_id, staff_id, grade) VALUES (?, ?, ?, ?)',
        [supporters[index], matchId, staffId, grade],
      )
    }

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await rows('SELECT grade FROM player_ratings ORDER BY id')).toEqual([
      { grade: '3.0' },
      { grade: '7.0' },
      { grade: '9.5' },
    ])
    expect(await rows('SELECT grade FROM coach_ratings ORDER BY id')).toEqual([
      { grade: '3.0' },
      { grade: '7.0' },
      { grade: '9.5' },
    ])
  })

  it('takes a grade from 3 to 9.5 in halves, and refuses anything else', async () => {
    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    const { appearances, matchId, staffId, supporters } = await addMatch()
    const ratePlayer = (grade: number) =>
      database.pool.query('INSERT INTO player_ratings (supporter_id, appearance_id, grade) VALUES (?, ?, ?)', [
        supporters[0],
        appearances[0],
        grade,
      ])
    const rateCoach = (grade: number) =>
      database.pool.query('INSERT INTO coach_ratings (supporter_id, match_id, staff_id, grade) VALUES (?, ?, ?, ?)', [
        supporters[0],
        matchId,
        staffId,
        grade,
      ])

    for (const grade of [2.5, 10, 7.3]) {
      await expect(ratePlayer(grade)).rejects.toThrow(/player_ratings_grade_in_range/)
      await expect(rateCoach(grade)).rejects.toThrow(/coach_ratings_grade_in_range/)
    }

    await ratePlayer(7.5)
    await rateCoach(3)
    expect(await rows('SELECT grade FROM player_ratings')).toEqual([{ grade: '7.5' }])
    expect(await rows('SELECT grade FROM coach_ratings')).toEqual([{ grade: '3.0' }])
  })
})
