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

const migration = '0139_add_half_time_source_doelpunten'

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

const insertMatch = (extra: string) =>
  database.pool.query(
    `INSERT INTO matches (competition, round, season, match_date, kickoff_at, opponent, club_id, home, status, goals_for, goals_against, ${extra.split('|')[0]}) VALUES ('Eredivisie', 'Speelronde 1', '2026/27', '2026-08-08', '2026-08-08 16:45:00', 'NEC', (SELECT id FROM clubs WHERE slug = 'nec'), 1, 'played', 1, 0, ${extra.split('|')[1]})`,
  )

describe('the migration that adds the source doelpunten to the score at half-time (#2360)', () => {
  it('keeps a stored score and its source, and accepts the new source', async () => {
    await prepare(oldFolder)
    await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")
    await insertMatch("half_time_for, half_time_against, half_time_source|1, 0, 'oude-fansite'")

    await prepare(migrationsFolder)

    expect(await rows('SELECT half_time_for, half_time_against, half_time_source FROM matches')).toEqual([
      { half_time_against: 0, half_time_for: 1, half_time_source: 'oude-fansite' },
    ])
    await database.pool.query("UPDATE matches SET half_time_source = 'doelpunten'")
    expect(await rows('SELECT half_time_source FROM matches')).toEqual([{ half_time_source: 'doelpunten' }])
  })

  it('still wants a source with a score, and a score with a source', async () => {
    await prepare(migrationsFolder)
    await database.pool.query("INSERT IGNORE INTO clubs (slug, name) VALUES ('nec', 'NEC')")

    await expect(insertMatch('half_time_for, half_time_against|1, 0')).rejects.toThrow(
      /matches_half_time_source_with_the_score/,
    )
    await expect(insertMatch("half_time_source|'doelpunten'")).rejects.toThrow(
      /matches_half_time_source_with_the_score/,
    )
  })

  it('can run again', async () => {
    await prepare(migrationsFolder)
    await database.pool.query('DELETE FROM __drizzle_migrations ORDER BY id DESC LIMIT 1')
    await prepare(migrationsFolder)

    expect(await rows("SHOW COLUMNS FROM matches LIKE 'half_time_source'")).toHaveLength(1)
  })
})
