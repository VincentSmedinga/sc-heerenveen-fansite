import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { readPlayerReportStats } from './match-reports.ts'
import { playerAssistSlugs } from './person-slugs.ts'
import { type AssistGoal, extraAssistsOf, readExtraAssists } from './reported-assists.ts'
import {
  matchAppearances,
  matches,
  matchGoals,
  matchReportedAssists,
  matchReports,
  persons,
  players,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

// Every name and number here is made up.

const goal = (values: Partial<AssistGoal> = {}): AssistGoal => ({
  assistAppearanceId: values.assistPlayerId ?? null,
  assistPlayerId: null,
  noAssist: false,
  ours: true,
  ownGoal: false,
  penalty: false,
  ...values,
})

describe('extraAssistsOf (#2840)', () => {
  const extra = (goals: AssistGoal[], ...reported: [number, number][]) => [
    ...extraAssistsOf(
      goals,
      reported.map(([playerId, assists]) => ({ assists, playerId })),
    ),
  ]

  it('counts a reported assist without a goal', () => {
    expect(extra([goal(), goal()], [1, 1])).toEqual([[1, 1]])
  })

  it('counts the highest of the goals and the report, and never both', () => {
    expect(extra([goal({ assistPlayerId: 1 }), goal()], [1, 1])).toEqual([])
    expect(extra([goal({ assistPlayerId: 1 }), goal()], [1, 2])).toEqual([[1, 1]])
  })

  it('counts only the goals when each has a player or "Geen assist"', () => {
    expect(extra([goal({ assistPlayerId: 2 }), goal({ noAssist: true })], [1, 2])).toEqual([])
  })

  it('leaves no room at a goal whose assist is by a row without a player', () => {
    expect(extra([goal({ assistAppearanceId: 7 })], [1, 1])).toEqual([])
  })

  it('leaves no room for an assist at a penalty, an own goal or a goal against us', () => {
    const goals = [goal({ penalty: true }), goal({ ownGoal: true }), goal({ ours: false })]

    expect(extra(goals, [1, 1])).toEqual([])
  })

  it('never counts more than the goals that can have an assist', () => {
    expect(extra([goal(), goal({ penalty: true })], [1, 3])).toEqual([[1, 1]])
  })

  it('counts nothing when more players have more than there are open goals', () => {
    expect(extra([goal({ assistPlayerId: 3 }), goal()], [1, 1], [2, 1])).toEqual([])
    expect(extra([goal(), goal()], [1, 1], [2, 1])).toEqual([
      [1, 1],
      [2, 1],
    ])
  })
})

describe('the reported assists in the database (#2840)', () => {
  let database: TestDatabase

  beforeAll(async () => {
    database = await createTestDatabase()
  })

  afterAll(async () => {
    await database?.drop()
  })

  beforeEach(async () => {
    await database.pool.query('DELETE FROM matches')
    await database.pool.query('DELETE FROM players')
    await database.pool.query('DELETE FROM persons')
  })

  const season = '2026/27'

  /** A match with eleven starters, two goals of ours and one reported assist of each. */
  async function addMatch(assists: number[]) {
    const [person] = await database.db.insert(persons).values({ name: 'Aap Fries', slug: 'aap-fries' }).$returningId()
    const ids: number[] = []

    for (let n = 0; n < 11; n += 1) {
      const [player] = await database.db
        .insert(players)
        .values({
          personId: n === 0 ? person!.id : null,
          searchTerm: `Speler ${n}`,
          season,
          source: 'selectie',
          sourceName: `Speler ${n}`,
        })
        .$returningId()

      ids.push(player!.id)
    }

    const [row] = await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 2,
        home: true,
        kickoffAt: new Date('2026-08-09T18:00:00Z'),
        matchDate: '2026-08-09',
        opponent: 'Testdorp FC',
        round: 'Speelronde 1',
        season,
        status: 'played',
      },
    ])
    const [match] = await database.db.insert(matches).values(row!).$returningId()
    const matchId = match!.id

    await database.db.insert(matchReports).values({ matchId, source: 'redactie', status: 'klaar' })

    for (const [n, playerId] of ids.entries()) {
      await database.db
        .insert(matchAppearances)
        .values({ matchId, ours: true, place: n + 1, playerId, sourceName: `Speler ${n}`, starter: true })
    }
    await database.db.insert(matchGoals).values([
      { matchId, minute: 10, ours: true, sourceName: 'Speler 1' },
      { matchId, minute: 20, ours: true, sourceName: 'Speler 2' },
    ])
    for (const [n, number] of assists.entries()) {
      await database.db.insert(matchReportedAssists).values({ assists: number, matchId, playerId: ids[n]! })
    }

    return { ids, matchId }
  }

  it('reads what counts beside the goals, and adds it to the figures and the pages', async () => {
    const { ids, matchId } = await addMatch([2])

    expect(await readExtraAssists(database.db)).toEqual([{ assists: 2, matchId, playerId: ids[0] }])

    const stats = await readPlayerReportStats(database.db, season)
    const found = stats.find((player) => player.playerId === ids[0])!

    expect(found.assists).toBe(2)
    expect(found.assistMatches).toMatchObject([{ unplaced: 2 }])
    expect(found.assistMatches[0]!.goals.every((one) => !one.assisted)).toBe(true)
    expect(await playerAssistSlugs(database.db)).toEqual(['aap-fries'])
  })

  it('counts nothing at a goal whose assist is by a row without a player', async () => {
    const { ids, matchId } = await addMatch([2])
    const rows = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))
    const nameless = rows.find((row) => row.playerId === ids[5])!

    await database.db.update(matchAppearances).set({ playerId: null }).where(eq(matchAppearances.id, nameless.id))
    await database.db.update(matchGoals).set({ assistAppearanceId: nameless.id }).where(eq(matchGoals.minute, 10))

    expect(await readExtraAssists(database.db)).toEqual([{ assists: 1, matchId, playerId: ids[0] }])
  })

  it('counts nothing for a player who is not in the report', async () => {
    const { ids, matchId } = await addMatch([1])

    await database.db.delete(matchAppearances).where(eq(matchAppearances.playerId, ids[0]!))

    expect(matchId).toBeGreaterThan(0)
    expect(await readExtraAssists(database.db)).toEqual([])
  })
})
