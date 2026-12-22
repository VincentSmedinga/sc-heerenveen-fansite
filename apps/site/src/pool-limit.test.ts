import type { TestDatabase } from '@fansite/db/test-database'

import { connect } from '@fansite/db/client'
import { poolSettingsFor, readPoolEnv } from '@fansite/db/env'
import {
  adminUsers,
  clubs,
  fantasyPicks,
  matchAppearances,
  matchCards,
  matches,
  matchReports,
  players,
  supporters,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { listAdminMatches } from './beheer/match-entries'
import { countReportsToCheck, listReportsToCheck } from './beheer/match-reports'
import { seasonPoints, supporterFours } from './fans/fjouwer-points'
import { loadSeasonRanking } from './fans/fjouwer-ranking'

// The pages that read many reports, on a pool with the limits of the site (#2406): at most 2
// connections and 50 queries waiting for one, after which the next query fails. A number of
// queries that grows with the number of reports would go over that. The other tests use one
// report and a pool without a limit, so they can't see it.

const connection = vi.hoisted(() => ({ current: undefined as unknown }))

vi.mock('./database', () => ({ getDatabase: () => connection.current }))

/** More reports than the queries that fit in the queue. */
const many = 60
const few = 3
const day = 24 * 60 * 60 * 1000
const now = new Date()

let database: TestDatabase
let limited: ReturnType<typeof connect>
let userId: number
let clubId: number
let queries = 0

type Season = { matchIds: number[]; oddId: number; season: string; supporterId: number }

beforeAll(async () => {
  database = await createTestDatabase()
  limited = connect(database.url, poolSettingsFor('site', readPoolEnv({})))
  countQueries(limited)
  connection.current = limited
  await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' })
  clubId = (await database.db.select().from(clubs).where(eq(clubs.slug, 'fc-twente')))[0]?.id ?? 0

  const [user] = await database.db
    .insert(adminUsers)
    .values({ email: 'redactie@example.test', role: 'editor' })
    .$returningId()

  userId = user?.id ?? 0
})

afterAll(async () => {
  await limited?.close()
  await database?.drop()
})

/**
 * A season with `count` played matches, each with a finished report that an editor saved and a
 * supporter who had a four for every one of them. The reports have one player, so the rules of
 * a report find them wrong. The second match is the odd one: its report has a whole line-up, so
 * it is right, and a yellow card. Data of one match that ends up with another shows.
 */
async function addSeason(season: string, count: number): Promise<Season> {
  const four: number[] = []

  for (const name of ['Noppert', 'Hilgers', 'Proper', 'Vente']) {
    const [added] = await database.db
      .insert(players)
      .values({ position: 'doelman', searchTerm: name, season, source: 'selectie', sourceName: name })
      .$returningId()

    four.push(added?.id ?? 0)
  }

  const [supporter] = await database.db
    .insert(supporters)
    .values({ email: `fan-${count}@example.test`, screenName: `Fan ${count}`, screenNameKey: `fan-${count}` })
    .$returningId()
  const supporterId = supporter?.id ?? 0
  const matchIds: number[] = []

  for (let index = 0; index < count; index++) {
    const kickoffAt = new Date(now.getTime() - (count - index) * day)
    const [added] = await database.db.insert(matches).values({
      clubId,
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 0,
      home: true,
      kickoffAt,
      matchDate: kickoffAt.toISOString().slice(0, 10),
      opponent: 'FC Twente',
      round: `Speelronde ${index + 1}`,
      season,
      status: 'played',
    })
    const matchId = added.insertId

    matchIds.push(matchId)
    await database.db.insert(matchReports).values({ matchId, savedAt: now, savedBy: userId, status: 'klaar' })
    await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: true, place: 1, playerId: four[0], sourceName: 'Noppert', starter: true })
    await database.db.insert(fantasyPicks).values({
      matchId,
      player1Id: four[0] ?? 0,
      player2Id: four[1] ?? 0,
      player3Id: four[2] ?? 0,
      player4Id: four[3] ?? 0,
      supporterId,
    })
  }

  const oddId = matchIds[1] ?? 0

  await database.db.insert(matchAppearances).values(
    Array.from({ length: 10 }, (_, index) => ({
      matchId: oddId,
      ours: true,
      place: index + 2,
      sourceName: `Speler ${index + 2}`,
      starter: true,
    })),
  )

  // The card is for Noppert, who is in the four, so the points of this match differ.
  const [first] = await database.db
    .select()
    .from(matchAppearances)
    .where(and(eq(matchAppearances.matchId, oddId), eq(matchAppearances.place, 1)))

  await database.db
    .insert(matchCards)
    .values({ appearanceId: first?.id ?? 0, kind: 'geel', matchId: oddId, ours: true })

  return { matchIds, oddId, season, supporterId }
}

/** What `read` gives, and how many queries it took. */
async function counted<T>(read: () => Promise<T>) {
  const before = queries
  const result = await read()

  return { queries: queries - before, result }
}

/**
 * Counts each query of the pool: the driver asks itself for a connection once per query. Its
 * event `acquire` leaves out a query that had to wait.
 */
function countQueries(database: ReturnType<typeof connect>) {
  const pool = database.pool.pool
  const getConnection = pool.getConnection.bind(pool)

  pool.getConnection = (callback) => {
    queries += 1
    getConnection(callback)
  }
}

const finishedOf = (matchIds: number[]) => matchIds.map((id) => ({ id, reportStatus: 'klaar' }))

describe('with the pool of the site and more reports than its queue holds (#2406)', () => {
  let small: Season
  let large: Season
  let countedSmall: number

  beforeAll(async () => {
    small = await addSeason('2025/26', few)
    countedSmall = (await counted(() => countReportsToCheck(limited.db))).queries
    large = await addSeason('2026/27', many)
  })

  it('finds the reports to check with as many queries for 60 reports as for 3', async () => {
    const first = await counted(() => listReportsToCheck(limited.db, finishedOf(small.matchIds)))
    const second = await counted(() => listReportsToCheck(limited.db, finishedOf(large.matchIds)))

    expect([...second.result].sort()).toEqual(large.matchIds.filter((id) => id !== large.oddId).sort())
    expect(second.queries).toBe(first.queries)
  })

  it('lists the matches of a season in the admin', async () => {
    const { rows } = await listAdminMatches(limited.db, large.season, now)

    expect(rows.filter((row) => !row.reportToCheck).map((row) => row.id)).toEqual([large.oddId])
  })

  it('counts the reports to check of all seasons', async () => {
    const all = await counted(() => countReportsToCheck(limited.db))

    expect(all.result).toEqual({ seasons: ['2026/27', '2025/26'], total: few + many - 2 })
    expect(all.queries).toBe(countedSmall)
  })

  it('works out the points of a season of Fjouwer', async () => {
    const first = await counted(() => seasonPoints(limited.db, small.season))
    const second = await counted(() => seasonPoints(limited.db, large.season))

    expect(second.result.size).toBe(1)
    expect(second.queries).toBe(first.queries)
  })

  it('reads the fours of a supporter', async () => {
    // A season of its own for each, so nothing comes from the cache of an earlier test.
    const third = await addSeason('2024/25', few + 1)
    const fourth = await addSeason('2023/24', many + 1)
    const first = await counted(() => supporterFours(limited.db, third.supporterId, now))
    const second = await counted(() => supporterFours(limited.db, fourth.supporterId, now))

    expect(second.result).toHaveLength(many + 1)
    expect(second.result.every((match) => match.ready)).toBe(true)

    // The first ten matches count (after that a player was chosen too often), so compare there.
    const totalOf = (id: number | undefined) => second.result.find((match) => match.match.id === id)?.total
    const [before, , after] = fourth.matchIds

    expect(totalOf(before)).toBe(totalOf(after))
    expect(totalOf(fourth.oddId)).not.toBe(totalOf(before))
    expect(second.queries).toBe(first.queries)
  })

  it('ranks a season of Fjouwer', async () => {
    const third = await addSeason('2022/23', few + 2)
    const fourth = await addSeason('2021/22', many + 2)
    const first = await counted(() => loadSeasonRanking(limited.db, third.season))
    const second = await counted(() => loadSeasonRanking(limited.db, fourth.season))

    expect(second.result.matchCount).toBe(many + 2)
    expect(second.queries).toBe(first.queries)
  })
})
