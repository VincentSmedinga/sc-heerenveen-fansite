import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matches, matchGoals } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { updateHalfTimes } from './update-half-times.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
})

async function playedWithOneGoal(extra: { halfTimeSource?: 'redactie' } = {}) {
  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'played',
      ...(extra.halfTimeSource === undefined
        ? {}
        : { halfTimeAgainst: 0, halfTimeFor: 0, halfTimeSource: extra.halfTimeSource }),
    },
  ])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()
  const id = inserted?.id ?? 0

  await database.db.insert(matchGoals).values({ matchId: id, minute: 10, ours: true, sourceName: 'Speler' })

  return id
}

describe('updateHalfTimes', () => {
  it('says how many scores it filled, refreshed and emptied, and nothing when none changed', async () => {
    const id = await playedWithOneGoal()

    expect(await updateHalfTimes(database.db)).toEqual([
      'Scores at half-time from the goals: 1 filled, 0 refreshed, 0 emptied.',
    ])
    expect(await updateHalfTimes(database.db)).toEqual([])

    await database.db.delete(matchGoals).where(eq(matchGoals.matchId, id))

    expect(await updateHalfTimes(database.db)).toEqual([
      'Scores at half-time from the goals: 0 filled, 0 refreshed, 1 emptied.',
    ])
  })

  it('leaves the score of the editors alone', async () => {
    await playedWithOneGoal({ halfTimeSource: 'redactie' })

    expect(await updateHalfTimes(database.db)).toEqual([])
  })
})
