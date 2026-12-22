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

const migration = '0138_add_match_statistics_source_and_numbers'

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

const prepare = (folder: string) => prepareDatabase({ migrationsFolder: folder, seed: false, url: database.url })

describe('the migration that adds the source and the numbers of TheStatsAPI to match_statistics', () => {
  it('keeps the rows of the old fansite, gives them that source and leaves the new numbers empty', async () => {
    await prepare(oldFolder)
    await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")
    await database.pool.query(
      "INSERT INTO matches (competition, round, season, match_date, kickoff_at, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2001/02', '2001-09-01', '2001-09-01 18:00:00', 'NEC', (SELECT id FROM clubs WHERE slug = 'nec'), 1, 'played', 1, 0)",
    )
    await database.pool.query(
      'INSERT INTO match_statistics (match_id, corners_for, corners_against, offsides_for, offsides_against, fouls_for, fouls_against) SELECT id, 5, 0, 2, 3, 9, 0 FROM matches',
    )

    await prepare(migrationsFolder)

    expect(
      await rows(
        'SELECT source, corners_for, corners_against, offsides_for, offsides_against, fouls_for, fouls_against, possession_for, shots_against, big_chances_for, expected_goals_for FROM match_statistics',
      ),
    ).toEqual([
      {
        big_chances_for: null,
        corners_against: 0,
        corners_for: 5,
        expected_goals_for: null,
        fouls_against: 0,
        fouls_for: 9,
        offsides_against: 3,
        offsides_for: 2,
        possession_for: null,
        shots_against: null,
        source: 'Oude fansite',
      },
    ])
  })

  it('works on an empty table, allows empty numbers, and wants a source', async () => {
    await prepare(migrationsFolder)
    await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")
    await database.pool.query(
      "INSERT INTO matches (competition, round, season, match_date, kickoff_at, opponent, club_id, home, status, goals_for, goals_against) VALUES ('Eredivisie', 'Speelronde 1', '2026/27', '2026-08-08', '2026-08-08 16:45:00', 'NEC', (SELECT id FROM clubs WHERE slug = 'nec'), 1, 'played', 1, 0)",
    )
    await database.pool.query(
      "INSERT INTO match_statistics (match_id, source, possession_for, expected_goals_for) SELECT id, 'TheStatsAPI', 48, 1.25 FROM matches",
    )

    expect(await rows('SELECT corners_for, possession_for, expected_goals_for FROM match_statistics')).toEqual([
      { corners_for: null, expected_goals_for: '1.25', possession_for: 48 },
    ])
    await database.pool.query('DELETE FROM match_statistics')
    await expect(database.pool.query('INSERT INTO match_statistics (match_id) SELECT id FROM matches')).rejects.toThrow(
      /source/,
    )
    await expect(
      database.pool.query("INSERT INTO match_statistics (match_id, source) SELECT id, 'Iets anders' FROM matches"),
    ).rejects.toThrow(/match_statistics_source_known/)
  })

  it('can run again', async () => {
    await prepare(migrationsFolder)
    await database.pool.query('DELETE FROM __drizzle_migrations ORDER BY id DESC LIMIT 1')
    await prepare(migrationsFolder)

    expect(await rows("SHOW COLUMNS FROM match_statistics LIKE 'source'")).toHaveLength(1)
  })
})
