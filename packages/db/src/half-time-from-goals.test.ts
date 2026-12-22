import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewMatch } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { updateHalfTimeFromGoals } from './half-time-from-goals.ts'
import { dropHalfTimeThatNoLongerFits } from './match-edits.ts'
import { matches, matchGoals } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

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

let counter = 0

/** A played match with the given goals (minute, ours) and stored half-time score and source. */
async function played(
  result: [number, number],
  goals: [null | number, boolean][],
  stored: null | { against: number; for: number; source: 'doelpunten' | 'oude-fansite' | 'redactie' } = null,
  extra: Partial<NewMatch> = {},
) {
  counter += 1

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: result[1],
      goalsFor: result[0],
      halfTimeAgainst: stored?.against ?? null,
      halfTimeFor: stored?.for ?? null,
      halfTimeSource: stored?.source ?? null,
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: `Speelronde ${counter}`,
      season: '2026/27',
      status: 'played',
      ...extra,
    },
  ])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()
  const id = inserted?.id ?? 0

  for (const [minute, ours] of goals) {
    await database.db.insert(matchGoals).values({ matchId: id, minute, ours, sourceName: 'Speler' })
  }

  return id
}

async function stored(id: number) {
  const [row] = await database.db.select().from(matches).where(eq(matches.id, id))

  return [row?.halfTimeFor, row?.halfTimeAgainst, row?.halfTimeSource]
}

describe('updateHalfTimeFromGoals', () => {
  it('fills an empty score, also for 0-0 without goals', async () => {
    const one = await played(
      [1, 1],
      [
        [10, true],
        [60, false],
      ],
    )
    const none = await played([0, 0], [])

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 2, refreshed: 0 })
    expect(await stored(one)).toEqual([1, 0, 'doelpunten'])
    expect(await stored(none)).toEqual([0, 0, 'doelpunten'])
  })

  it('leaves a match whose goals do not fit empty', async () => {
    const id = await played([2, 0], [[10, true]])

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 0, refreshed: 0 })
    expect(await stored(id)).toEqual([null, null, null])
  })

  it('refreshes its own score and empties it when the goals no longer fit', async () => {
    const id = await played([1, 0], [[10, true]], { against: 0, for: 0, source: 'doelpunten' })

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 0, refreshed: 1 })
    expect(await stored(id)).toEqual([1, 0, 'doelpunten'])

    await database.db.update(matchGoals).set({ minute: null }).where(eq(matchGoals.matchId, id))

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 1, filled: 0, refreshed: 0 })
    expect(await stored(id)).toEqual([null, null, null])
  })

  it('never changes a score of the editors or of the old fansite, whatever the goals say', async () => {
    const editors = await played([1, 0], [[10, true]], { against: 0, for: 0, source: 'redactie' })
    const old = await played([1, 0], [[10, true]], { against: 0, for: 0, source: 'oude-fansite' })
    const oldWithoutGoals = await played([1, 0], [], { against: 0, for: 1, source: 'oude-fansite' })

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 0, refreshed: 0 })
    expect(await stored(editors)).toEqual([0, 0, 'redactie'])
    expect(await stored(old)).toEqual([0, 0, 'oude-fansite'])
    expect(await stored(oldWithoutGoals)).toEqual([1, 0, 'oude-fansite'])
  })

  it('changes nothing on a second run', async () => {
    await played(
      [1, 1],
      [
        [10, true],
        [60, false],
      ],
    )
    await updateHalfTimeFromGoals(database.db)

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 0, refreshed: 0 })
  })

  it('works for one match only when asked', async () => {
    const one = await played([1, 0], [[10, true]])
    const other = await played([1, 0], [[10, true]])

    expect(await updateHalfTimeFromGoals(database.db, { matchId: one })).toEqual({
      cleared: 0,
      filled: 1,
      refreshed: 0,
    })
    expect(await stored(one)).toEqual([1, 0, 'doelpunten'])
    expect(await stored(other)).toEqual([null, null, null])
  })

  it('skips a match that is not played', async () => {
    const [values] = await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        home: true,
        kickoffAt: new Date('2026-11-07T17:45:00Z'),
        matchDate: '2026-11-07',
        opponent: 'Ajax',
        round: 'Speelronde 99',
        season: '2026/27',
        status: 'scheduled',
      },
    ])

    await database.db.insert(matches).values(values!)

    expect(await updateHalfTimeFromGoals(database.db)).toEqual({ cleared: 0, filled: 0, refreshed: 0 })
  })

  it('lets a changed result empty the score of the goals, and the next run work it out again', async () => {
    const id = await played([1, 0], [[10, true]])

    await updateHalfTimeFromGoals(database.db)

    const [before] = await database.db.select().from(matches).where(eq(matches.id, id))
    const next = { ...before!, goalsFor: 0 }

    await database.db
      .update(matches)
      .set({ goalsFor: 0, ...dropHalfTimeThatNoLongerFits(before!, next) })
      .where(eq(matches.id, id))
    expect(await stored(id)).toEqual([null, null, null])

    await database.db.update(matches).set({ goalsFor: 1 }).where(eq(matches.id, id))
    await updateHalfTimeFromGoals(database.db)
    expect(await stored(id)).toEqual([1, 0, 'doelpunten'])
  })
})
