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

const migration = '0122_set_old_cup_round_names'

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

/** A match of the old fansite or another source, with the round it has before the migration. */
const insert = (values: {
  competition?: string
  date: string
  opponent: string
  round: string
  season: string
  source?: string
}) =>
  `INSERT INTO matches (competition, round, season, match_date, date_text, opponent, club_id, home, status, goals_for, goals_against, data_source) VALUES ('${values.competition ?? 'KNVB Beker'}', '${values.round}', '${values.season}', '${values.date}', 'dag', '${values.opponent}', (SELECT id FROM clubs WHERE slug = 'club'), 1, 'played', 2, 1, '${values.source ?? 'oude-fansite'}')`

const rounds = async () =>
  (
    await rows(
      'SELECT season, competition, opponent, DATE_FORMAT(match_date, "%Y-%m-%d") AS match_date, round FROM matches ORDER BY id',
    )
  ).map((row) => `${row['season']} ${row['competition']} ${row['opponent']} ${row['match_date']}: ${row['round']}`)

describe(`the migration ${migration}`, () => {
  it('names the 58 old cup matches, once each, and leaves every other match alone', async () => {
    await prepareDatabase({ migrationsFolder: oldFolder, seed: false, url: database.url })
    await database.pool.query("INSERT INTO clubs (slug, name) VALUES ('club', 'Club')")
    // Two matches against Cambuur in 1994/95: one in the group stage, one in the second round.
    await database.pool.query(
      insert({ date: '1994-08-23', opponent: 'Cambuur Lwd.', round: 'Wedstrijd 1', season: '1994/95' }),
    )
    await database.pool.query(
      insert({ date: '1994-10-05', opponent: 'Cambuur Lwd.', round: 'Wedstrijd 4', season: '1994/95' }),
    )
    // A date that the next import changes: the row is found on the date it has now.
    await database.pool.query(
      insert({ date: '1996-07-01', opponent: 'Sneek', round: 'Wedstrijd 1', season: '1996/97' }),
    )
    await database.pool.query(
      insert({ date: '1997-05-08', opponent: 'Roda JC', round: 'Wedstrijd 8', season: '1996/97' }),
    )
    // The same opponent and date in the league, in another source and in another season.
    await database.pool.query(
      insert({
        competition: 'Eredivisie',
        date: '1997-05-08',
        opponent: 'Roda JC',
        round: 'Wedstrijd 3',
        season: '1996/97',
      }),
    )
    await database.pool.query(
      insert({ date: '2008-09-21', opponent: 'Roda JC', round: 'Wedstrijd 1', season: '2008/09', source: 'wikipedia' }),
    )
    await database.pool.query(
      insert({ date: '2007-10-31', opponent: 'Argon', round: 'Tweede ronde', season: '2007/08', source: 'wikipedia' }),
    )
    // A match that has its name already, and one the list does not know.
    await database.pool.query(
      insert({ date: '1997-03-12', opponent: 'Feyenoord', round: 'Kwartfinale', season: '1996/97' }),
    )
    await database.pool.query(
      insert({ date: '1997-01-01', opponent: 'Onbekend', round: 'Wedstrijd 5', season: '1996/97' }),
    )

    const before = await rounds()

    await prepareDatabase({ migrationsFolder, seed: false, url: database.url })

    const after = await rounds()

    expect(after).toEqual([
      '1994/95 KNVB Beker Cambuur Lwd. 1994-08-23: Groepsfase, wedstrijd 1',
      '1994/95 KNVB Beker Cambuur Lwd. 1994-10-05: Tweede ronde',
      '1996/97 KNVB Beker Sneek 1996-07-01: Groepsfase, wedstrijd 3',
      '1996/97 KNVB Beker Roda JC 1997-05-08: Finale',
      '1996/97 Eredivisie Roda JC 1997-05-08: Wedstrijd 3',
      '2008/09 KNVB Beker Roda JC 2008-09-21: Wedstrijd 1',
      '2007/08 KNVB Beker Argon 2007-10-31: Tweede ronde',
      '1996/97 KNVB Beker Feyenoord 1997-03-12: Kwartfinale',
      '1996/97 KNVB Beker Onbekend 1997-01-01: Wedstrijd 5',
    ])
    expect(after).toHaveLength(before.length)
    // No row is added, and the key (season, competition, round) holds.
    expect(await rows('SELECT COUNT(*) AS total FROM matches')).toMatchObject([{ total: before.length }])

    // The statement can run again, and changes nothing.
    const sql = (await readFile(join(migrationsFolder, `${migration}.sql`), 'utf8')).replaceAll('\r', '')

    await database.pool.query(sql)
    expect(await rounds()).toEqual(after)
  })
})
