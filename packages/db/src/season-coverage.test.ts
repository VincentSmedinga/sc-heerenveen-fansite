import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewMatch } from './schema.ts'
import type { SeasonCoverage } from './season-coverage.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { matches, matchGoals, matchRecords, players, squadCompleteness, standings } from './schema.ts'
import { readSeasonCoverage, seasonCoverageColumns, seasonsBetween } from './season-coverage.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

const now = new Date('1992-10-01T12:00:00Z')

const base: Omit<NewMatch, 'clubId'> = {
  competition: 'Eredivisie',
  dataSource: 'oude-fansite',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  matchDate: '1990-09-01',
  opponent: 'Testdorp FC',
  round: '1',
  season: '1990/91',
  status: 'played',
}

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM standings')
  await database.pool.query('DELETE FROM squad_completeness')
})

describe('seasonsBetween', () => {
  it('counts the seasons across the turn of the century', () => {
    expect(seasonsBetween('1998/99', '2000/01')).toEqual(['1998/99', '1999/00', '2000/01'])
  })
})

describe('the coverage per season', () => {
  it('lists every season since 1990/91, also one without matches, with zeros', async () => {
    const [first, second] = await withClubs(database.db, [
      { ...base, attendance: 12_000, referee: 'Test Scheids' },
      { ...base, goalsAgainst: 0, goalsFor: 1, matchDate: '1990-09-08', round: '2' },
    ])
    const [{ insertId }] = await database.db.insert(matches).values(first!)
    const [{ insertId: secondId }] = await database.db.insert(matches).values(second!)

    await database.db.insert(matchGoals).values([
      { matchId: insertId, ours: true, sourceName: 'Onbekend' },
      { matchId: insertId, ours: false, sourceName: 'Tegen' },
    ])
    await database.db.insert(matchRecords).values({ matchId: insertId, status: 'klaar' })
    await database.db.insert(players).values({ searchTerm: 'Speler', season: '1990/91', sourceName: 'A Speler' })
    await database.db.insert(squadCompleteness).values({
      bestSource: 'wedstrijdgegevens',
      calculatedAt: new Date('2026-01-01T00:00:00Z'),
      checks: [],
      level: 'deels',
      playerCount: 1,
      probability: 50,
      season: '1990/91',
    })
    await database.db.insert(standings).values({
      club: 'sc Heerenveen',
      drawn: 0,
      goalDifference: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      lost: 0,
      played: 0,
      points: 0,
      position: 1,
      season: '1990/91',
      validOn: '1991-06-01',
      won: 0,
    })

    const coverage = await readSeasonCoverage(database.db, now)

    expect(coverage.map((row) => row.season)).toEqual(['1990/91', '1991/92', '1992/93'])
    expect(coverage[0]).toEqual({
      goalsWithoutPlayer: 1,
      hasStanding: true,
      matchesBySource: { jubileumboek: 0, 'oude-fansite': 2, redactie: 0, wikipedia: 0 },
      matchesTotal: 2,
      played: 2,
      playedWithoutGoalList: 1,
      playerCount: 1,
      records: 1,
      recordsDone: 1,
      season: '1990/91',
      squad: { bestSource: 'wedstrijdgegevens', level: 'deels' },
      withAttendance: 1,
      withReferee: 1,
    })
    expect(secondId).toBeGreaterThan(insertId)
    expect(coverage[1]).toEqual({
      goalsWithoutPlayer: 0,
      hasStanding: false,
      matchesBySource: { jubileumboek: 0, 'oude-fansite': 0, redactie: 0, wikipedia: 0 },
      matchesTotal: 0,
      played: 0,
      playedWithoutGoalList: 0,
      playerCount: 0,
      records: 0,
      recordsDone: 0,
      season: '1991/92',
      squad: null,
      withAttendance: 0,
      withReferee: 0,
    })
  })
})

describe('the columns', () => {
  it('counts the matches of the centenary book with those of the old fansite', () => {
    const old = seasonCoverageColumns.find((column) => column.header === 'old')
    const row = { matchesBySource: { jubileumboek: 3, 'oude-fansite': 2, redactie: 1, wikipedia: 4 } }

    expect(old?.cell(row as unknown as SeasonCoverage)).toBe('5')
  })
})
