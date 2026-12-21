import type { TestDatabase } from '@fansite/db/test-database'

import {
  clubs,
  fantasyPicks,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  matchPredictionCounts,
  matchReports,
  playerRatings,
  players,
  predictions,
  quizzes,
  staff,
  supporters,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  archivePredictions,
  archiveQuizzes,
  archiveRatings,
  fourFans,
  predictionFans,
  ratingFans,
} from './game-figures'

let database: TestDatabase
let clubId: number
let playerId: number

beforeAll(async () => {
  database = await createTestDatabase()

  const [club] = await database.db.insert(clubs).values({ name: 'Testclub', slug: 'testclub' })
  const [player] = await database.db
    .insert(players)
    .values({ position: 'middenvelder', searchTerm: 'Proefman', season: '2026/27', sourceName: 'Proefman' })

  clubId = club.insertId
  playerId = player.insertId
})

afterAll(async () => {
  await database?.drop()
})

async function addMatch(season: string, day: number) {
  const [{ insertId }] = await database.db.insert(matches).values({
    clubId,
    competition: 'Eredivisie',
    home: true,
    kickoffAt: new Date(`2026-11-${10 + day}T19:00:00Z`),
    matchDate: `2026-11-${10 + day}`,
    opponent: 'Testclub',
    round: `Speelronde ${day}`,
    season,
    status: 'scheduled',
  })

  return insertId
}

async function addSupporter(screenName: string, disabledAt: Date | null = null) {
  const [{ insertId }] = await database.db.insert(supporters).values({
    createdAt: new Date('2026-09-01T00:00:00Z'),
    disabledAt,
    email: `${screenName.toLowerCase()}@example.test`,
    screenName,
    screenNameKey: screenName.toLowerCase(),
  })

  return insertId
}

const guess = (matchId: number, supporterId: null | number) => ({
  fullTimeAway: 0,
  fullTimeHome: 1,
  halftimeAway: 0,
  halftimeHome: 0,
  matchId,
  supporterId,
})

describe('the fans of the card In cijfers', () => {
  it('counts each fan once for the season, and not a blocked fan or another season', async () => {
    const first = await addMatch('2026/27', 1)
    const second = await addMatch('2026/27', 2)
    const earlier = await addMatch('2025/26', 3)
    const known = await addSupporter('Pompebled')
    const other = await addSupporter('Tjalle99')
    const blocked = await addSupporter('Dicht', new Date('2026-11-03T00:00:00Z'))

    await database.db
      .insert(predictions)
      .values([
        guess(first, known),
        guess(second, known),
        guess(first, other),
        guess(first, blocked),
        guess(earlier, await addSupporter('Eerder')),
        guess(first, null),
      ])

    expect(await predictionFans(database.db, '2026/27')).toBe(2)
    expect(await predictionFans(database.db, '2025/26')).toBe(1)
    expect(await predictionFans(database.db, '2024/25')).toBe(0)
  })

  it('counts the fans with a four, once each', async () => {
    const first = await addMatch('2027/28', 1)
    const second = await addMatch('2027/28', 2)
    const known = await addSupporter('Fjouwerfan')
    const pick = (matchId: number, supporterId: number) => ({
      matchId,
      player1Id: playerId,
      player2Id: playerId,
      player3Id: playerId,
      player4Id: playerId,
      supporterId,
    })

    await database.db
      .insert(fantasyPicks)
      .values([
        pick(first, known),
        pick(second, known),
        pick(first, await addSupporter('Dichtfan', new Date('2026-11-03T00:00:00Z'))),
      ])

    expect(await fourFans(database.db, '2027/28')).toBe(1)
  })

  it('counts the fans who graded a player, once each, and not a blocked grade', async () => {
    const matchId = await addMatch('2028/29', 1)

    await database.db.insert(matchReports).values({ matchId, status: 'klaar' })

    const [{ insertId: appearanceId }] = await database.db.insert(matchAppearances).values({
      matchId,
      ours: true,
      place: 1,
      playerId,
      sourceName: 'Proefman',
      starter: true,
    })
    const known = await addSupporter('Cijferfan')
    const grade = (supporterId: number, blocked = false) => ({ appearanceId, blocked, grade: 7, supporterId })

    await database.db
      .insert(playerRatings)
      .values([grade(known), grade(await addSupporter('Geblokkeerd cijfer'), true)])

    expect(await ratingFans(database.db, '2028/29')).toBe(1)
  })
})

describe('the archive of the card In cijfers', () => {
  it('adds the full-time predictions of the old fansite, and no half-time ones', async () => {
    const matchId = await addMatch('2001/02', 1)
    const count = (kind: 'full_time' | 'half_time', home: number, predictionCount: number) => ({
      away: 0,
      home,
      kind,
      matchId,
      predictionCount,
      source: 'oude-fansite' as const,
    })

    await database.db
      .insert(matchPredictionCounts)
      .values([count('full_time', 1, 100), count('full_time', 2, 20), count('half_time', 0, 500)])

    expect(await archivePredictions(database.db)).toBe(120)
  })

  it('adds the grades of players and of trainers of the old fansite, and not those of fans', async () => {
    const matchId = await addMatch('2002/03', 1)
    const [{ insertId: staffId }] = await database.db
      .insert(staff)
      .values({ name: 'Proeftrainer', role: 'coach', startDate: '2020-01-01', startPrecision: 'day' })
    const rating = (source: 'fans' | 'oude-fansite', ratingCount: number) => ({
      average: '7.00',
      matchId,
      ratingCount,
      source,
      spread: '1.00',
    })

    await database.db.insert(matchPlayerRatings).values([
      { ...rating('oude-fansite', 40), playerId },
      { ...rating('fans', 7), playerId },
    ])
    await database.db.insert(matchCoachRatings).values({ ...rating('oude-fansite', 2), staffId })

    expect(await archiveRatings(database.db)).toBe(42)
  })

  it('counts the quizzes of the old fansite and how often they were played', async () => {
    await database.db.insert(quizzes).values([
      { month: 1, participants: 50, source: 'oude-fansite', status: 'published', year: 2003 },
      { month: 2, participants: 25, source: 'oude-fansite', status: 'published', year: 2003 },
      { month: 11, participants: 900, source: 'redactie', status: 'published', year: 2026 },
    ])

    expect(await archiveQuizzes(database.db)).toEqual({ played: 75, quizzes: 2 })
  })
})
