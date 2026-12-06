import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'

import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { prepareDatabase } from './prepare.ts'
import { headCoaches } from './staff-seed.ts'
import { createTestDatabase } from './test-database.ts'

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

const migration = '0124_set_van_basten_start'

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

const vanBasten = () =>
  rows(
    "SELECT id, DATE_FORMAT(start_date, '%Y-%m-%d') AS start, start_precision, note FROM staff WHERE name = 'Marco van Basten'",
  )

describe(`the migration ${migration}`, () => {
  it('moves the begin of Van Basten to July 2012 in his own row, which keeps its grades and gets no twin from the seed', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    // His row as the seed had it before #1973, with a grade of the old fansite for a match.
    const [coach] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO staff (role, name, start_date, start_precision, end_date, end_precision, note) VALUES ('coach', 'Marco van Basten', '2012-06-01', 'month', '2014-07-01', 'month', 'oud')",
    )

    await database.pool.query("INSERT INTO clubs (slug, name) VALUES ('nac-breda', 'NAC Breda')")

    const [match] = await database.pool.query<ResultSetHeader>(
      "INSERT INTO matches (competition, round, season, match_date, date_text, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2012/13', '2012-08-11', 'dag', 'NAC Breda', (SELECT id FROM clubs WHERE slug = 'nac-breda'), 1, 'played', 2, 1)",
    )

    await database.pool.query(
      "INSERT INTO match_coach_ratings (match_id, staff_id, source, average, rating_count, spread) VALUES (?, ?, 'oude-fansite', 6.5, 12, 1.2)",
      [match.insertId, coach.insertId],
    )

    // The migrations, then the seed of the head coaches, as on acceptance and production.
    await prepareDatabase({ migrationsFolder, seed: 'production', url: database.url })

    expect(await vanBasten()).toEqual([
      {
        id: coach.insertId,
        note: expect.stringContaining('2012/13'),
        start: '2012-07-01',
        start_precision: 'month',
      },
    ])
    expect(await rows('SELECT staff_id FROM match_coach_ratings')).toEqual([{ staff_id: coach.insertId }])
    expect(await rows("SELECT COUNT(*) AS total FROM staff WHERE role = 'coach'")).toEqual([
      { total: headCoaches.length },
    ])

    // The statement can run again, and changes nothing.
    const sql = (await readFile(join(migrationsFolder, `${migration}.sql`), 'utf8')).replaceAll('\r', '')

    await database.pool.query(sql)
    expect(await vanBasten()).toMatchObject([{ id: coach.insertId, start: '2012-07-01' }])
  })
})
