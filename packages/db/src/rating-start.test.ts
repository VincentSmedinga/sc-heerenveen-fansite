import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { NewMatch } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import {
  closeRatingWindows,
  findOwnRatings,
  findRatingWindow,
  ratingStartDate,
  ratingWindowOf,
  saveRatings,
} from './rating-window.ts'
import {
  matchAppearances,
  matches,
  matchPlayerRatings,
  matchReports,
  playerRatings,
  players,
  supporters,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

// The tests of the other files stand in an earlier start (see `rating-start.testing.ts`); here
// the real date holds.
vi.mock('./rating-start.ts', () => ({ ratingStartDate: '2027-01-01' }))

let database: TestDatabase
let rounds = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM supporters')
})

async function match(values: Partial<NewMatch>) {
  const [row] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      matchDate: '2026-12-19',
      opponent: 'FC Utrecht',
      round: `Speelronde ${++rounds}`,
      season: '2026/27',
      status: 'played',
      ...values,
    },
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  return inserted!.id
}

/** A played match with a finished report and one player of 90 minutes, to be rated. */
async function playedMatch(matchDate: string, kickoffAt: Date) {
  const matchId = await match({ kickoffAt, matchDate })
  await database.db.insert(matchReports).values({ matchId, opponentComplete: true, status: 'klaar' })
  const [player] = await database.db
    .insert(players)
    .values({
      position: 'doelman',
      searchTerm: 'Zeno Keeper',
      season: '2026/27',
      source: 'selectie',
      sourceName: 'Zeno Keeper',
    })
    .$returningId()
  const [appearance] = await database.db
    .insert(matchAppearances)
    .values({
      matchId,
      ours: true,
      place: 1,
      playerId: player!.id,
      shirtNumber: 1,
      sourceName: 'Zeno Keeper',
      starter: true,
    })
    .$returningId()

  return { appearanceId: appearance!.id, matchId }
}

const scheduled = (matchDate: string, kickoffAt: Date) =>
  match({ goalsAgainst: null, goalsFor: null, kickoffAt, matchDate, opponent: 'AZ', status: 'scheduled' })

const fan = async () => {
  const [inserted] = await database.db
    .insert(supporters)
    .values({
      createdAt: new Date('2026-10-01T00:00:00Z'),
      email: 'fan@example.test',
      screenName: 'Fan',
      screenNameKey: 'fan',
    })
    .$returningId()

  return inserted!.id
}

describe('Útblinker counts only matches from 1 January 2027', () => {
  it('starts on 1 January 2027', () => {
    expect(ratingStartDate).toBe('2027-01-01')
  })

  it('has no open match before the first match of 2027, and names that match as the next', async () => {
    await playedMatch('2026-12-19', new Date('2026-12-19T19:45:00Z'))

    const first = await scheduled('2027-01-09', new Date('2027-01-09T19:45:00Z'))
    const window = await findRatingWindow(database.db, new Date('2026-12-22T12:00:00Z'))

    expect(window).toMatchObject({ beforeStart: true, next: { id: first }, state: 'none' })
  })

  it('gives no window to a match of 31 December 2026, and one to a match of 1 January 2027', async () => {
    const before = await playedMatch('2026-12-31', new Date('2026-12-31T19:45:00Z'))

    expect(
      await ratingWindowOf(database.db, { ...(await readMatch(before.matchId)) }, new Date('2027-01-01T12:00:00Z')),
    ).toMatchObject({
      state: 'none',
    })
    expect((await findRatingWindow(database.db, new Date('2027-01-01T12:00:00Z'))).state).toBe('none')

    await database.pool.query('DELETE FROM matches')
    await database.pool.query('DELETE FROM players')

    await playedMatch('2027-01-01', new Date('2027-01-01T19:45:00Z'))

    const window = await findRatingWindow(database.db, new Date('2027-01-02T12:00:00Z'))

    expect(window.state).toBe('open')
  })

  it('refuses grades for a match before the start, with an old form, and writes nothing', async () => {
    const { appearanceId, matchId } = await playedMatch('2026-12-19', new Date('2026-12-19T19:45:00Z'))
    const supporterId = await fan()
    const now = new Date('2026-12-22T12:00:00Z')
    const result = await saveRatings(database.db, { grades: new Map([[appearanceId, 8]]), matchId, supporterId }, now)

    expect(result.answer).toBe('closed')
    expect(await findOwnRatings(database.db, supporterId, matchId)).toEqual(new Map())
    expect(await database.db.select().from(playerRatings)).toHaveLength(0)
  })

  it('does not close the window of a match before the start', async () => {
    const { appearanceId, matchId } = await playedMatch('2026-12-19', new Date('2026-12-19T19:45:00Z'))
    const supporterId = await fan()

    // A grade from before the rule, as on acceptance, put in directly.
    await database.db.insert(playerRatings).values({ appearanceId, grade: 7, supporterId })

    const report = await closeRatingWindows(database.db, new Date('2027-02-01T12:00:00Z'))

    expect(report).toEqual({ closed: 0 })
    expect(await database.db.select().from(matchPlayerRatings)).toHaveLength(0)
    expect(matchId).toBeGreaterThan(0)
  })
})

async function readMatch(matchId: number) {
  const [row] = await database.db
    .select()
    .from(matches)
    .where((await import('drizzle-orm')).eq(matches.id, matchId))
  const [withClub] = await withClubsRead(row!.id)

  return withClub!
}

async function withClubsRead(matchId: number) {
  const { clubs } = await import('./schema.ts')
  const { eq } = await import('drizzle-orm')

  return database.db
    .select({
      clubSlug: clubs.slug,
      competition: matches.competition,
      dateText: matches.dateText,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      opponent: matches.opponent,
      round: matches.round,
      season: matches.season,
      status: matches.status,
    })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(eq(matches.id, matchId))
}
