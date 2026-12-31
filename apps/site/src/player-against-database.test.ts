import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matchAppearances, matchCards, matches, matchGoals, matchRecords, persons } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { readAgainstMatches } from './player-against'

let database: TestDatabase
let personId: number

vi.mock('./database', () => ({ getDatabase: () => ({ db: database.db }) }))

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['match_goals', 'match_appearances', 'match_records', 'matches', 'persons']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries' }).$returningId()

  personId = person?.id ?? 0
})

async function match(
  day: number,
  status: 'bezig' | 'geen' | 'klaar' = 'klaar',
  {
    competition = 'Eredivisie' as 'Eredivisie' | 'KNVB Beker',
    extraTime = false,
    goalsAgainst = 1,
    goalsFor = 2,
    home = true,
  } = {},
) {
  const [{ insertId }] = await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition,
        extraTime,
        goalsAgainst,
        goalsFor,
        home,
        kickoffAt: new Date(`2026-09-${String(day).padStart(2, '0')}T12:30:00Z`),
        matchDate: `2026-09-${String(day).padStart(2, '0')}`,
        opponent: 'Oefenstad AZ',
        round: `Speelronde ${day}`,
        season: '2026/27',
        status: 'played' as const,
      },
    ]),
  )

  if (status !== 'geen') {
    await database.db.insert(matchRecords).values({ matchId: insertId, status })
  }

  return insertId
}

const appearance = async (matchId: number, values: Partial<typeof matchAppearances.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(matchAppearances)
    .values({
      matchId,
      ours: false,
      personId,
      place: 1,
      shirtNumber: 9,
      sourceName: 'De Vries',
      starter: true,
      ...values,
    })
    .$returningId()

  return added?.id ?? 0
}

const goal = (matchId: number, values: Partial<typeof matchGoals.$inferInsert> = {}) => ({
  matchId,
  ours: false,
  sourceName: 'De Vries',
  ...values,
})

describe('readAgainstMatches (#1545)', () => {
  it('says whether the match went to extra time (#2644)', async () => {
    const id = await match(1, 'klaar', { competition: 'KNVB Beker', extraTime: true })
    await appearance(id)

    expect((await readAgainstMatches(personId))[0]?.extraTime).toBe(true)
  })

  it('has the minutes and the goals of the match, without own goals', async () => {
    const id = await match(1, 'klaar', { goalsAgainst: 2, goalsFor: 1 })
    const row = await appearance(id)

    await database.db
      .insert(matchGoals)
      .values([
        goal(id, { appearanceId: row, minute: 20 }),
        goal(id, { appearanceId: row, minute: 10, penalty: true }),
        goal(id, { appearanceId: row, minute: 30, ours: true, ownGoal: true }),
      ])

    expect(await readAgainstMatches(personId)).toEqual([
      {
        club: 'Oefenstad AZ',
        competition: 'Eredivisie',
        day: '2026-09-01',
        extraTime: false,
        goals: [
          { minute: 10, penalty: true, score: { away: 1, home: 0 } },
          { minute: 20, penalty: false, score: { away: 2, home: 0 } },
        ],
        goalsAgainst: 2,
        goalsFor: 1,
        home: true,
        id,
        minutes: 90,
        neutral: false,
        round: 'Speelronde 1',
        season: '2026/27',
        stadium: null,
      },
    ])
  })

  it('has a match with a goal of his without a line-up, or with a record that is not finished, once and without minutes', async () => {
    const without = await match(1, 'geen', { goalsAgainst: 2, goalsFor: 0, home: false })
    const busy = await match(2, 'bezig')
    const row = await appearance(busy)

    await database.db.insert(matchGoals).values([
      goal(without, { minute: 5, personId }),
      goal(without, { minute: 59, personId }),
      // Linked both ways: one goal.
      goal(busy, { appearanceId: row, minute: 30, personId }),
    ])

    const found = (await readAgainstMatches(personId)).toSorted((a, b) => a.id - b.id)

    expect(found.map(({ id, minutes }) => ({ id, minutes }))).toEqual([
      { id: without, minutes: undefined },
      { id: busy, minutes: undefined },
    ])
    // Away, so the home club is the opponent, and its goals come first.
    expect(found[0]?.goals).toEqual([
      { minute: 5, penalty: false, score: { away: 0, home: 1 } },
      { minute: 59, penalty: false, score: { away: 0, home: 2 } },
    ])
    expect(found[1]?.goals).toHaveLength(1)
  })

  it('has a match with a red card of his without a minute, without minutes', async () => {
    const id = await match(1)
    const row = await appearance(id)

    await database.db
      .insert(matchCards)
      .values({ appearanceId: row, kind: 'rood', matchId: id, minute: null, ours: false })

    expect((await readAgainstMatches(personId)).map((one) => [one.id, one.minutes])).toEqual([[id, undefined]])
  })

  it('has the shoot-out of a match that had one, won or lost', async () => {
    const won = await match(1, 'geen', { goalsAgainst: 2, goalsFor: 2, home: false })
    const lost = await match(2, 'geen', { goalsAgainst: 1, goalsFor: 1 })

    // A shoot-out needs a cup tie after extra time.
    const shootOut = (id: number, penaltiesFor: number, penaltiesAgainst: number) =>
      database.db
        .update(matches)
        .set({ competition: 'KNVB Beker', extraTime: true, penaltiesAgainst, penaltiesFor })
        .where(eq(matches.id, id))

    await shootOut(won, 5, 4)
    await shootOut(lost, 2, 3)
    await database.db
      .insert(matchGoals)
      .values([goal(won, { minute: 5, personId }), goal(lost, { minute: 5, personId })])

    const found = (await readAgainstMatches(personId)).toSorted((a, b) => a.id - b.id)

    expect(found.map(({ penaltiesAgainst, penaltiesFor }) => [penaltiesFor, penaltiesAgainst])).toEqual([
      [5, 4],
      [2, 3],
    ])
  })

  it('counts a goal that is his by the row of the line-up only, or by the person only, in one match', async () => {
    const id = await match(1, 'klaar', { goalsAgainst: 2 })
    const row = await appearance(id)

    await database.db
      .insert(matchGoals)
      .values([goal(id, { appearanceId: row, minute: 10 }), goal(id, { minute: 20, personId })])

    const found = await readAgainstMatches(personId)

    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ minutes: 90 })
    expect(found[0]?.goals.map(({ minute }) => minute)).toEqual([10, 20])
  })

  it('has no score when the goals of both clubs do not add up to the result, or one has no minute', async () => {
    const short = await match(1, 'geen', { goalsAgainst: 1, goalsFor: 2 })
    const loose = await match(2, 'geen', { goalsAgainst: 2, goalsFor: 0 })

    await database.db
      .insert(matchGoals)
      .values([goal(short, { minute: 10, personId }), goal(loose, { minute: 20, personId }), goal(loose, {})])

    const found = (await readAgainstMatches(personId)).toSorted((a, b) => a.id - b.id)

    expect(found.map(({ goals }) => goals)).toEqual([
      [{ minute: 10, penalty: false }],
      [{ minute: 20, penalty: false }],
    ])
  })

  it('leaves out a match without a goal of his when its record is not finished, and a row of ours', async () => {
    await appearance(await match(1, 'bezig'))
    await appearance(await match(3), { ours: true })

    expect(await readAgainstMatches(personId)).toEqual([])
  })

  it('leaves out an own goal, a goal for us and the goal of another in a match without a line-up of his', async () => {
    const id = await match(1, 'geen')
    const [other] = await database.db.insert(persons).values({ name: 'Piet Ander' }).$returningId()

    await database.db
      .insert(matchGoals)
      .values([
        goal(id, { minute: 1, ownGoal: true, personId }),
        goal(id, { minute: 2, ours: true, personId }),
        goal(id, { minute: 3, personId: other?.id }),
      ])

    expect(await readAgainstMatches(personId)).toEqual([])
  })

  it('leaves out a match in which he stayed on the bench, and has nothing for another person', async () => {
    const id = await match(1)

    await appearance(id, { starter: false })

    expect(await readAgainstMatches(personId)).toEqual([])

    await appearance(await match(2), { personId: null })

    expect(await readAgainstMatches(personId)).toEqual([])
  })
})
