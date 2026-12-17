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

const migration = '0130_add_match_neutral'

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

describe(`the migration ${migration} (#1855)`, () => {
  it('marks the final of the cup and the Johan Cruijff Schaal, and no other match', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('FC Twente', 'fc-twente')")

    const insert = (season: string, competition: string, round: string, home: number) =>
      database.pool.query(
        "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, match_date, kickoff_at, data_source) SELECT ?, ?, ?, 'FC Twente', id, ?, 'scheduled', '2026-05-20', '2026-05-20 17:45:00', 'wikipedia' FROM clubs LIMIT 1",
        [season, competition, round, home],
      )

    await insert('2008/09', 'KNVB Beker', 'Finale', 1)
    await insert('2009/10', 'Johan Cruijff Schaal', 'Wedstrijd', 0)
    await insert('2008/09', 'KNVB Beker', 'Halve finale', 1)
    await insert('1997/98', 'KNVB Beker', 'Verliezersfinale', 1)
    await insert('2008/09', 'Eredivisie', 'Finale', 1)
    await insert('2014/15', 'Play-offs Europa League', 'Halve finale, wedstrijd 1', 1)

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await rows('SELECT competition, round, home, neutral FROM matches ORDER BY id')).toMatchObject([
      { competition: 'KNVB Beker', home: 1, neutral: 1, round: 'Finale' },
      { competition: 'Johan Cruijff Schaal', home: 0, neutral: 1 },
      { neutral: 0, round: 'Halve finale' },
      { neutral: 0, round: 'Verliezersfinale' },
      { competition: 'Eredivisie', neutral: 0 },
      { neutral: 0 },
    ])
  })

  it('does nothing the second time', async () => {
    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })
    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    expect(await rows("SHOW COLUMNS FROM matches LIKE 'neutral'")).toMatchObject([{ Default: '0', Null: 'NO' }])
  })
})
