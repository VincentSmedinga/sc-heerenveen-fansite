import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { listSeasonAnnouncements } from './queries.ts'
import { matchAnnouncements } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

const announcement = {
  competition: 'KNVB Beker',
  dateText: '12, 13 of 14 januari 2027',
  home: true,
  kickoffAt: null,
  matchDate: '2027-01-12',
  opponent: "Excelsior '31 of N.E.C.",
  round: 'Achtste finale',
  season: '2026/27',
  stadium: null,
} as const

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

describe('the migration of the announced matches (#1980)', () => {
  it('keeps one announcement for a season, competition and round', async () => {
    await database.db.insert(matchAnnouncements).values(announcement)

    await expect(database.db.insert(matchAnnouncements).values(announcement)).rejects.toMatchObject({
      cause: { code: 'ER_DUP_ENTRY' },
    })
    await database.db.insert(matchAnnouncements).values({ ...announcement, season: '2027/28' })
  })

  it('gives the announcements of one season, the earliest first', async () => {
    const later = { ...announcement, dateText: '2 maart 2027', matchDate: '2027-03-02', round: 'Kwartfinale' }

    await database.db.insert(matchAnnouncements).values([later, announcement, { ...announcement, season: '2027/28' }])

    expect((await listSeasonAnnouncements(database.db, '2026/27')).map(({ round }) => round)).toEqual([
      'Achtste finale',
      'Kwartfinale',
    ])
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(
      path.join(import.meta.dirname, '../drizzle/0128_add_match_announcements.sql'),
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
