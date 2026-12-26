import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matchCoachRatings, matches, matchPlayerRatings, players, staff } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadHighestGrades, placesOfHighest, readHighestGradeRows } from './highest-grades'

const { getReportAddresses } = vi.hoisted(() => ({ getReportAddresses: vi.fn() }))

vi.mock('#src/report-data', async (importOriginal) => ({ ...(await importOriginal<object>()), getReportAddresses }))

const row = (name: string, average: number, count: number, matchDate = '2003-11-22') => ({
  average,
  clubSlug: 'fc-twente',
  competition: 'Eredivisie',
  count,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  matchDate,
  name,
  neutral: false,
  opponent: 'FC Twente',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season: '2003/04',
})

const namesAndPlaces = (rows: readonly { name: string; place: number }[]) =>
  rows.map(({ name, place }) => [place, name])

describe('the places of the highest grades', () => {
  it('puts the highest first, and with an equal average the one with more ratings', () => {
    const rows = [row('Laag', 7, 30), row('Weinig', 9, 5), row('Veel', 9, 20), row('Hoog', 9.5, 6)]

    expect(namesAndPlaces(placesOfHighest(rows))).toEqual([
      [1, 'Hoog'],
      [2, 'Veel'],
      [3, 'Weinig'],
      [4, 'Laag'],
    ])
  })

  it('shares a place on an equal average and as many ratings, and keeps the order of the calendar', () => {
    const rows = [row('Later', 9, 10, '2004-01-01'), row('Eerder', 9, 10), row('Derde', 8, 10)]

    expect(namesAndPlaces(placesOfHighest(rows))).toEqual([
      [1, 'Eerder'],
      [1, 'Later'],
      [3, 'Derde'],
    ])
  })

  it('has five places, and all who share the fifth', () => {
    const rows = [
      ...[9.9, 9.8, 9.7, 9.6].map((average, index) => row(`Top ${index}`, average, 10)),
      row('Vijfde A', 9, 10),
      row('Vijfde B', 9, 10),
      row('Zesde', 9, 9),
    ]

    expect(namesAndPlaces(placesOfHighest(rows)).slice(4)).toEqual([
      [5, 'Vijfde A'],
      [5, 'Vijfde B'],
    ])
  })
})

describe('the highest grades in the database', () => {
  let database: TestDatabase
  let clubId: number

  beforeAll(async () => {
    database = await createTestDatabase()
    const [club] = await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' }).$returningId()
    clubId = club!.id
  })

  afterAll(async () => {
    await database?.drop()
  })

  beforeEach(async () => {
    await database.db.delete(matchCoachRatings)
    await database.db.delete(matchPlayerRatings)
    await database.db.delete(staff)
    await database.db.delete(matches)
    await database.db.delete(players)
    getReportAddresses.mockResolvedValue(new Map())
  })

  async function newMatch(matchDate: string, season: string, round: string) {
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId,
        competition: 'Eredivisie',
        dataSource: 'oude-fansite',
        goalsAgainst: 1,
        goalsFor: 2,
        home: true,
        kickoffAt: new Date(`${matchDate}T19:00:00Z`),
        matchDate,
        opponent: 'FC Twente',
        round,
        season,
        status: 'played',
      })
      .$returningId()

    return match!.id
  }

  async function ratePlayer(
    matchId: number,
    name: string,
    average: string,
    ratingCount: number,
    source: 'fans' | 'oude-fansite' = 'oude-fansite',
  ) {
    const [player] = await database.db
      .insert(players)
      .values({ inSquad: true, searchTerm: name, season: '2003/04', sourceName: name })
      .$returningId()

    await database.db
      .insert(matchPlayerRatings)
      .values({ average, matchId, playerId: player!.id, ratingCount, source, spread: '1.00' })
  }

  async function rateCoach(matchId: number, average: string, ratingCount: number) {
    const [coach] = await database.db
      .insert(staff)
      .values({ name: 'Robin Veldman', role: 'coach', startDate: '2000-01-01', startPrecision: 'day' })
      .$returningId()

    await database.db
      .insert(matchCoachRatings)
      .values({ average, matchId, ratingCount, source: 'oude-fansite', spread: '1.00', staffId: coach!.id })
  }

  it('puts the archive, the new game and the head coaches in one list, from five ratings', async () => {
    const old = await newMatch('2003-11-22', '2003/04', 'Speelronde 1')
    const recent = await newMatch('2027-01-09', '2026/27', 'Speelronde 18')

    await ratePlayer(old, 'Uit het archief', '8.50', 5)
    await ratePlayer(old, 'Te weinig', '10.00', 4)
    await ratePlayer(recent, 'Uit het spel', '9.10', 30, 'fans')
    await rateCoach(old, '8.80', 12)

    const grades = await loadHighestGrades(database.db)

    expect(grades.map(({ average, name, place }) => [place, name, average])).toEqual([
      [1, 'Uit het spel', 9.1],
      [2, 'Robin Veldman (trainer)', 8.8],
      [3, 'Uit het archief', 8.5],
    ])
  })

  it('leaves a head coach with fewer than five ratings out', async () => {
    const old = await newMatch('2003-11-22', '2003/04', 'Speelronde 1')

    await rateCoach(old, '9.50', 4)

    expect(await loadHighestGrades(database.db)).toEqual([])
  })

  it('gives each row its name and the page of its match, where there is one', async () => {
    const withPage = await newMatch('2003-11-22', '2003/04', 'Speelronde 1')
    const without = await newMatch('2003-11-29', '2003/04', 'Speelronde 2')

    await ratePlayer(withPage, 'Eerste Speler', '9.00', 10)
    await rateCoach(without, '8.00', 10)
    getReportAddresses.mockResolvedValue(new Map([['Eredivisie|Speelronde 1', '/wedstrijden/a']]))

    const rows = await readHighestGradeRows(database.db)

    expect(rows.map(({ href }) => href)).toEqual(['/wedstrijden/a', undefined])
    expect(rows.map(({ playerName }) => `${playerName.givenName ?? ''} ${playerName.surname}`.trim())).toEqual([
      'Eerste Speler',
      'Robin Veldman (trainer)',
    ])
    expect(getReportAddresses).toHaveBeenCalledExactlyOnceWith('2003/04')
  })
})
