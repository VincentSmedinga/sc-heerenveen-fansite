import type { TestDatabase } from '@fansite/db/test-database'

import { matches, squadCompleteness, type SquadCompletenessLevel } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { addQualitySeason } from '../quality-fixtures'
import { readDataSummary } from './data'

// Seventeen seasons, 1990/91 to 2006/07, with the seven played matches of the fixtures.
const now = new Date('2006-10-01T12:00:00Z')

let database: TestDatabase

const squad = (season: string, level: SquadCompletenessLevel) => ({
  bestSource: 'selectie' as const,
  calculatedAt: now,
  checks: [],
  level,
  playerCount: 20,
  probability: 50,
  season,
})

beforeAll(async () => {
  database = await createTestDatabase()
  const ids = await addQualitySeason(database.db)

  await database.db
    .insert(squadCompleteness)
    .values([squad('2003/04', 'compleet'), squad('2004/05', 'compleet'), squad('2005/06', 'bijna')])
  await database.db.update(matches).set({ attendance: 20_000 }).where(eq(matches.id, ids.complete))
  await database.db.update(matches).set({ attendance: 15_000 }).where(eq(matches.id, ids.goalless))
})

afterAll(async () => {
  await database.drop()
})

describe('readDataSummary', () => {
  it('counts the squads of each kind, and the matches with and without a line-up and attendance', async () => {
    expect(await readDataSummary(database.db, now)).toEqual({
      attendance: { missing: 5, present: 2 },
      lineUps: { missing: 7, present: 0 },
      squads: { bijna: 1, compleet: 2, deels: 14 },
    })
  })
})
