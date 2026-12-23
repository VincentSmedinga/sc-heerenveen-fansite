import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { describeContents, hasFanInput, needsConfirmation, readMatchContents } from './match-contents.ts'
import {
  coachRatings,
  matchAppearances,
  matches,
  matchPlayerRatings,
  matchPredictionCounts,
  matchReports,
  players,
  staff,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase
let matchId: number
let playerId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['matches', 'players', 'staff']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie' as const,
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'scheduled' as const,
    },
  ])

  matchId = (await database.db.insert(matches).values(values!).$returningId())[0]!.id
  playerId = (
    await database.db
      .insert(players)
      .values({ searchTerm: 'Speler', season: '2026/27', source: 'selectie', sourceName: 'Speler' })
      .$returningId()
  )[0]!.id
})

const contents = async () => (await readMatchContents(database.db, [matchId])).get(matchId)!

const average = (source: 'fans' | 'oude-fansite', ratingCount: number) =>
  database.db
    .insert(matchPlayerRatings)
    .values({ average: '7.00', matchId, playerId, ratingCount, source, spread: '1.00' })

describe('what goes with a match (#2431)', () => {
  it('counts nothing for a match nobody filled anything in at', async () => {
    expect(needsConfirmation(await contents())).toBe(false)
    expect(describeContents(await contents())).toBe('')
  })

  it('sees a match with only a grade as one with input of fans', async () => {
    const [{ insertId: staffId }] = await database.db
      .insert(staff)
      .values({ name: 'Verzonnen Coach', role: 'coach', startDate: '2020-01-01', startPrecision: 'day' })

    await database.db.insert(coachRatings).values({ grade: 6, matchId, staffId, supporterId: null })

    expect(hasFanInput(await contents())).toBe(true)
    expect(describeContents(await contents())).toBe('1 cijfer')
  })

  it('counts the grades of the archive, and the fans’ grades once: live or as an average', async () => {
    await database.db.insert(matchReports).values({ matchId, opponentComplete: true, status: 'klaar' })

    const [appearance] = await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: true, place: 1, playerId, shirtNumber: 1, sourceName: 'Speler', starter: true })
      .$returningId()

    await average('oude-fansite', 40)
    await average('fans', 3)

    expect(await contents()).toMatchObject({ grades: 43 })

    await database.pool.query(
      `INSERT INTO player_ratings (appearance_id, grade) VALUES (${appearance!.id}, 6), (${appearance!.id}, 8)`,
    )

    expect(await contents()).toMatchObject({ grades: 43 })
  })

  it('counts the predictions of the archive by the larger of half-time and full-time', async () => {
    await database.db.insert(matchPredictionCounts).values([
      { away: 0, home: 1, kind: 'half_time', matchId, predictionCount: 4, source: 'oude-fansite' },
      { away: 0, home: 2, kind: 'full_time', matchId, predictionCount: 5, source: 'oude-fansite' },
      { away: 1, home: 1, kind: 'full_time', matchId, predictionCount: 2, source: 'oude-fansite' },
    ])

    expect(await contents()).toMatchObject({ predictions: 7 })
    expect(hasFanInput(await contents())).toBe(true)
  })
})
