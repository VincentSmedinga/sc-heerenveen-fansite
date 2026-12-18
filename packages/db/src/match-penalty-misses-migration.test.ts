import type { RowDataPacket } from 'mysql2/promise'

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { matchPenaltyMisses } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

/** A club and a match, which a missed penalty needs. */
async function addMatch() {
  await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('FC Twente', 'fc-twente')")
  await database.pool.query(
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, match_date, kickoff_at, data_source) SELECT '2026/27', 'Eredivisie', 'Speelronde 1', 'FC Twente', id, 1, 'scheduled', '2026-08-09', '2026-08-09 14:30:00', 'wikipedia' FROM clubs LIMIT 1",
  )

  const [match] = await rows('SELECT id FROM matches')

  return match!['id'] as number
}

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

describe('the migration of the missed penalties of Wikipedia (#408)', () => {
  it('has a row with only what Wikipedia names for sure', async () => {
    const matchId = await addMatch()

    await database.db.insert(matchPenaltyMisses).values({
      createdAt: new Date('2026-12-18T10:00:00Z'),
      matchId,
      name: 'Testspeler',
      ours: true,
    })

    expect(await database.db.select().from(matchPenaltyMisses)).toMatchObject([
      { minute: null, ours: true, personId: null, reason: null, stoppageMinutes: null, wikipediaPage: null },
    ])
  })

  it('takes the rows of a match away with it', async () => {
    const matchId = await addMatch()

    await database.db.insert(matchPenaltyMisses).values({
      createdAt: new Date('2026-12-18T10:00:00Z'),
      matchId,
      minute: 88,
      name: 'Testspeler',
      ours: false,
      reason: 'gepakt',
    })
    await database.pool.query('DELETE FROM matches')

    expect(await database.db.select().from(matchPenaltyMisses)).toEqual([])
  })

  it('keeps a row when its person is gone', async () => {
    const matchId = await addMatch()

    await database.pool.query("INSERT INTO persons (name, wikipedia_page) VALUES ('Testspeler', 'Testspeler')")

    const [person] = await rows('SELECT id FROM persons')

    await database.db.insert(matchPenaltyMisses).values({
      createdAt: new Date('2026-12-18T10:00:00Z'),
      matchId,
      name: 'Testspeler',
      ours: true,
      personId: person!['id'] as number,
    })
    await database.pool.query('DELETE FROM persons')

    expect((await database.db.select().from(matchPenaltyMisses)).map((miss) => miss.personId)).toEqual([null])
  })

  it('refuses added time without a minute', async () => {
    const matchId = await addMatch()

    await expect(
      database.db.insert(matchPenaltyMisses).values({
        createdAt: new Date('2026-12-18T10:00:00Z'),
        matchId,
        name: 'Testspeler',
        ours: true,
        stoppageMinutes: 2,
      }),
    ).rejects.toThrow()
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(
      path.join(import.meta.dirname, '../drizzle/0132_add_match_penalty_misses.sql'),
      'utf8',
    )
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
