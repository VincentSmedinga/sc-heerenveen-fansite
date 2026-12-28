import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { readPlayerReportStats } from '@fansite/db/match-reports'
import {
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchReports,
  matchSubstitutions,
  type NewMatch,
  players,
  statsApiReportSource,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { fillLineUp, fillLineUps } from '@fansite/db/test-line-ups'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { figureRows, rankedPlaces } from './report-figures'
import { getSeasonReportFigures, seasonHasReports } from './season-report-figures'

vi.mock('./database', () => ({ getDatabase: () => database }))
// Nothing is kept between the tests: each one makes its own season.
vi.mock('./cache', () => ({
  cacheForKey:
    <T>(_milliseconds: number, load: (key: string) => PromiseLike<T>) =>
    (key: string) =>
      Promise.resolve(load(key)),
}))

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const season = '2026/27'
const otherSeason = '2025/26'

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM standings')
  await database.pool.query('DELETE FROM league_results')
})

async function appearance(matchId: number, name: string, playerId: number, starter = true) {
  const [inserted] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: true, place: 1, playerId, shirtNumber: playerId + 20, sourceName: name, starter })
    .$returningId()

  return inserted!.id
}

/**
 * A season of five played matches: two in the league and one in the cup with a report that
 * counts, one in the league whose report has one starter of ours, and one in the league
 * without a report. Oyen scores in the first with an assist of Vos, who goes off at 60 for
 * Bank, who is booked; in the cup Oyen gets a yellow and a yellow-red card; in the third match
 * Oyen scores again, which does not count.
 */
async function aSeason() {
  const oyen = await player('Luca Oyen', 9)
  const vos = await player('Sander Vos', 10)
  const bank = await player('Jan Bank', 14)
  const reserve = await player('Kees Reserve', 15)
  const first = await match({ round: 'Speelronde 1' })
  const second = await match({ competition: 'KNVB Beker', matchDate: '2026-08-15', round: 'Eerste ronde' })
  const third = await match({ matchDate: '2026-08-22', round: 'Speelronde 3' })
  const fourth = await match({ matchDate: '2026-08-29', round: 'Speelronde 4' })

  await match({ matchDate: '2026-09-05', round: 'Speelronde 5' })

  for (const [matchId, status] of [
    [first, 'klaar'],
    [second, 'klaar'],
    [third, 'bezig'],
  ] as const) {
    await database.db.insert(matchReports).values({ matchId, status })
  }

  const o1 = await appearance(first, 'Luca Oyen', oyen)
  const v1 = await appearance(first, 'Sander Vos', vos)
  const b1 = await appearance(first, 'Jan Bank', bank, false)

  await appearance(first, 'Kees Reserve', reserve, false)
  await database.db
    .insert(matchSubstitutions)
    .values({ appearanceInId: b1, appearanceOutId: v1, matchId: first, minute: 60, ours: true })
  await database.db
    .insert(matchCards)
    .values({ appearanceId: b1, kind: 'geel', matchId: first, minute: 70, ours: true })
  await database.db
    .insert(matchGoals)
    .values({ appearanceId: o1, assistAppearanceId: v1, matchId: first, minute: 12, ours: true, sourceName: 'Oyen' })

  const o2 = await appearance(second, 'Luca Oyen', oyen)

  await database.db.insert(matchCards).values([
    { appearanceId: o2, kind: 'geel', matchId: second, minute: 20, ours: true },
    { appearanceId: o2, kind: 'geel-rood', matchId: second, minute: 70, ours: true },
  ])

  const o3 = await appearance(third, 'Luca Oyen', oyen)

  await database.db
    .insert(matchGoals)
    .values({ appearanceId: o3, matchId: third, minute: 5, ours: true, sourceName: 'Oyen' })
  await fillLineUps(database.db, [third])

  return { bank, fourth, oyen, reserve, vos }
}

async function match(values: Partial<NewMatch>) {
  const [row] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-08-08T16:45:00Z'),
      matchDate: '2026-08-08',
      opponent: 'Testdorp FC',
      round: 'Speelronde 1',
      season,
      status: 'played',
      ...values,
    },
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  return inserted!.id
}

async function player(name: string, shirtNumber: number) {
  const [inserted] = await database.db
    .insert(players)
    .values({ searchTerm: name, season, shirtNumber, source: 'selectie', sourceName: name })
    .$returningId()

  return inserted!.id
}

describe('getSeasonReportFigures', () => {
  it('gives the figures of the reports that count, the same as the reading function of the database', async () => {
    const { bank, oyen, reserve, vos } = await aSeason()
    const figures = await getSeasonReportFigures(season, 'all')

    expect(figures.players).toEqual(await readPlayerReportStats(database.db, season))

    const byId = new Map(figures.players.map((stats) => [stats.playerId, stats]))

    // Oyen: a goal in the first match, in the second a yellow and a yellow-red card, and his
    // goal in the match without eleven does not count. He played 90 + 70 minutes.
    expect(byId.get(oyen)).toMatchObject({
      goals: 1,
      matches: 2,
      minutes: 160,
      redCards: 1,
      starts: 2,
      yellowCards: 1,
    })
    // Vos gave the assist and went off at 60; Bank came on, with 30 minutes and a yellow card.
    expect(byId.get(vos)).toMatchObject({ assists: 1, matches: 1, minutes: 60, starts: 1 })
    expect(byId.get(bank)).toMatchObject({ matches: 1, minutes: 30, substitutions: 1, yellowCards: 1 })
    // A player of the bench who did not come on is there, with zeros.
    expect(byId.get(reserve)).toMatchObject({ matches: 0, minutes: 0, starts: 0 })
  })

  it('counts the Johan Cruijff Schaal, with its line-ups and goals, in the figures of the choice Beker', async () => {
    const { oyen } = await aSeason()
    const shield = await match({ competition: 'Johan Cruijff Schaal', matchDate: '2026-08-01', round: 'Finale' })

    await database.db.insert(matchReports).values({ matchId: shield, status: 'klaar' })

    const scored = await appearance(shield, 'Luca Oyen', oyen)

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: scored, matchId: shield, minute: 30, ours: true, sourceName: 'Oyen' })
    await fillLineUp(database.db, shield)

    // The card of the cup season page and the page behind "Alle cijfers" both read these.
    const cup = await getSeasonReportFigures(season, 'cup')

    expect(cup).toMatchObject({ known: 2, played: 2 })
    expect(cup.players.find((stats) => stats.playerId === oyen)).toMatchObject({ goals: 1, matches: 2 })
  })

  it('says how many of the played matches it rests on', async () => {
    await aSeason()

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ known: 2, played: 5, seasonHasReports: true })
  })

  it('adds up the goals of the matches it rests on, for the card of the substitutes', async () => {
    await aSeason()
    await database.pool.query("UPDATE matches SET goals_for = 3 WHERE competition = 'KNVB Beker'")

    // The third match has one starter and the last two no report: their goals don't count.
    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ goalsFor: 1 + 3, known: 2 })
    expect(await getSeasonReportFigures(season, 'league')).toMatchObject({ goalsFor: 1, known: 1 })
  })

  it('has the most minutes a player can have: 90 for each match with a report, 120 after extra time', async () => {
    await aSeason()
    await database.pool.query("UPDATE matches SET extra_time = 1 WHERE competition = 'KNVB Beker'")

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ known: 2, maxMinutes: 90 + 120 })
    expect(await getSeasonReportFigures(season, 'league')).toMatchObject({ known: 1, maxMinutes: 90 })
  })

  it('counts the league alone for the choice of the Eredivisie, and all the competitions for the other', async () => {
    const { oyen } = await aSeason()
    const all = await getSeasonReportFigures(season, 'all')
    const league = await getSeasonReportFigures(season, 'league')

    expect(league).toMatchObject({ known: 1, played: 4, seasonHasReports: true })
    expect(league.players.find((stats) => stats.playerId === oyen)).toMatchObject({
      matches: 1,
      minutes: 90,
      redCards: 0,
      yellowCards: 0,
    })
    expect(all.players.find((stats) => stats.playerId === oyen)).toMatchObject({ matches: 2, minutes: 160 })
  })

  it('shows what the cards show: the places of the assists and the minutes and the rows of the table', async () => {
    const { vos } = await aSeason()
    const { players: found } = await getSeasonReportFigures(season, 'all')

    expect(rankedPlaces(found, 'assists', true).rows).toMatchObject([{ goals: 1, players: [{ id: vos }], position: 1 }])
    expect(rankedPlaces(found, 'minutes', true).rows.map((row) => row.goals)).toEqual([160, 60, 30])
    // A yellow and a yellow-red card in one match are 1 yellow and 1 red in the table.
    expect(
      figureRows(found, true).find((row) => row.surname === 'Luca Oyen' || row.givenName === 'Luca Oyen'),
    ).toMatchObject({
      red: 1,
      yellow: 1,
    })
    expect(figureRows(found, true).map((row) => row.givenName)).toEqual(['Luca Oyen', 'Sander Vos', 'Jan Bank'])
  })

  it('has none for a season whose reports have fewer than eleven of ours', async () => {
    const matchId = await match({})

    await database.db.insert(matchReports).values({ matchId, status: 'klaar' })

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({
      known: 0,
      played: 1,
      players: [],
      seasonHasReports: false,
    })
    expect(await seasonHasReports(season)).toBe(false)
  })

  it('counts a report that is bezig and has our eleven, but not a match being played', async () => {
    const played = await match({})
    const live = await match({
      goalsAgainst: null,
      goalsFor: null,
      matchDate: '2026-08-15',
      round: 'Speelronde 2',
      status: 'scheduled',
    })

    await database.db.insert(matchReports).values([
      { matchId: played, status: 'bezig' },
      { matchId: live, status: 'bezig' },
    ])
    await fillLineUps(database.db)

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ known: 1, played: 1 })
  })

  it('says whether a report of TheStatsAPI is among the reports it counts', async () => {
    const own = await match({})
    const other = await match({ competition: 'KNVB Beker', matchDate: '2026-08-15', round: 'Eerste ronde' })
    const bezig = await match({ matchDate: '2026-08-22', round: 'Speelronde 3' })

    await database.db.insert(matchReports).values({ matchId: own, source: 'Oude fansite', status: 'klaar' })
    await fillLineUps(database.db)

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ fromStatsApi: false })

    await database.db.insert(matchReports).values({ matchId: other, source: statsApiReportSource, status: 'klaar' })
    await database.db.insert(matchReports).values({ matchId: bezig, source: statsApiReportSource, status: 'bezig' })
    await fillLineUps(database.db, [bezig])

    expect(await getSeasonReportFigures(season, 'all')).toMatchObject({ fromStatsApi: true })
    // The league counts neither the cup match nor the report without our eleven.
    expect(await getSeasonReportFigures(season, 'league')).toMatchObject({ fromStatsApi: false })
  })

  it('has no report in an earlier season that has none, and does not mix seasons', async () => {
    await aSeason()
    await match({ matchDate: '2025-08-08', round: 'Speelronde 1', season: otherSeason })

    expect(await getSeasonReportFigures(otherSeason, 'all')).toMatchObject({
      known: 0,
      played: 1,
      players: [],
      seasonHasReports: false,
    })
    expect(await seasonHasReports(season)).toBe(true)
    expect(await seasonHasReports(otherSeason)).toBe(false)
  })
})
