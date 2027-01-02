import type { RowDataPacket } from 'mysql2/promise'

import { checkMatchRecord } from '@fansite/shared/match-record'
import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { NewMatch, NewMatchAppearance } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import {
  findRecordedMatch,
  findRecordGoalDifferences,
  keptCleanSheet,
  listRecordedMatches,
  listResultGoals,
  listScheduledMatches,
  listSeasonRecords,
  listUnrecordedMatches,
  matchForRules,
  mayHaveRecord,
  phaseOf,
  readMatchRecord,
  readPlayerRecordStats,
  readPlayerStarts,
  readSeasonLineUps,
  recordForRules,
} from './match-records.ts'
import { listAllMatchGoals, listClubMatches, listSeasonMatches } from './queries.ts'
import {
  adminUsers,
  clubs,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  persons,
  players,
  playerSeasonStats,
  statsApiRecordSource,
} from './schema.ts'
import { seasonOf } from './season.ts'
import { madeUpCupRecordMatch, madeUpRecordMatch, seedMatches, seedSquad } from './seed.ts'
import { createTestDatabase } from './test-database.ts'
import { fillLineUps } from './test-line-ups.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  short.length = 0
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM admin_users')
  // The seed of the matches puts nothing in a season that has a league table.
  await database.pool.query('DELETE FROM standings')
  await database.pool.query('DELETE FROM league_results')
})

const season = '2026/27'

/** A player in the record, and his id in the record. */
async function appearance(matchId: number, values: Partial<NewMatchAppearance> & { sourceName: string }) {
  const [inserted] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: true, place: 1, shirtNumber: 1, starter: true, ...values })
    .$returningId()

  return inserted!.id
}

async function count(table: string) {
  const [rows] = await database.pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM ${table}`)

  return Number(rows[0]?.['n'])
}

/** The matches whose line-up of ours is left short of eleven. */
const short: number[] = []

/** A played match against Testdorp FC, and its id. */
async function playedMatch(values: Partial<NewMatch> = {}) {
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

/** A player of ours in the squad of the season. */
async function player(name: string, shirtNumber: number) {
  const [inserted] = await database.db
    .insert(players)
    .values({ searchTerm: name, season, shirtNumber, source: 'selectie', sourceName: name })
    .$returningId()

  return inserted!.id
}

/** The record of a match, with the status it is given. */
async function record(matchId: number, status: 'bezig' | 'klaar' = 'klaar') {
  await database.db.insert(matchRecords).values({ matchId, opponentComplete: true, status })
}

/** The numbers of the players, with the other line-ups filled up to eleven. */
async function statsOf(season: string, competition?: Parameters<typeof readPlayerRecordStats>[2]) {
  await fillLineUps(database.db, short)

  return readPlayerRecordStats(database.db, season, competition)
}

describe('the tables of a record', () => {
  it('keeps a player once in a record and one shirt number once in a team, and lets the other team have it', async () => {
    const matchId = await playedMatch()
    const oyen = await player('Luca Oyen', 9)

    await record(matchId)
    await appearance(matchId, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })

    await expect(appearance(matchId, { playerId: oyen, shirtNumber: 10, sourceName: 'Luca Oyen' })).rejects.toThrow()
    await expect(appearance(matchId, { shirtNumber: 9, sourceName: 'Sander Vos' })).rejects.toThrow()
    await expect(appearance(matchId, { ours: false, shirtNumber: 9, sourceName: 'Gijs Test' })).resolves.toBeTypeOf(
      'number',
    )
  })

  it('lets a record have players without a shirt number, also several in a team, and gives them back empty', async () => {
    const matchId = await playedMatch()

    await record(matchId)
    await appearance(matchId, { shirtNumber: null, sourceName: 'Eerste' })
    await appearance(matchId, { shirtNumber: null, sourceName: 'Tweede' })
    await appearance(matchId, { ours: false, shirtNumber: null, sourceName: 'Derde' })
    await appearance(matchId, { ours: false, shirtNumber: null, sourceName: 'Vierde' })
    await appearance(matchId, { shirtNumber: 9, sourceName: 'Met nummer' })

    await expect(appearance(matchId, { shirtNumber: 9, sourceName: 'Dubbel' })).rejects.toThrow()

    const stored = await readMatchRecord(database.db, matchId)

    // Our team first, then the opponent (#1937).
    expect(recordForRules(stored!).appearances.map((one) => one.shirtNumber)).toEqual([null, null, 9, null, null])
  })

  it('needs a name, a shirt number from 1 to 99, and a record to belong to', async () => {
    const matchId = await playedMatch()

    await expect(appearance(matchId, { sourceName: 'Luca Oyen' })).rejects.toThrow()

    await record(matchId)
    await expect(appearance(matchId, { sourceName: '' })).rejects.toThrow()
    await expect(appearance(matchId, { shirtNumber: 0, sourceName: 'Luca Oyen' })).rejects.toThrow()
    await expect(appearance(matchId, { shirtNumber: 100, sourceName: 'Luca Oyen' })).rejects.toThrow()
    await expect(appearance(matchId, { shirtNumber: 99, sourceName: 'Luca Oyen' })).resolves.toBeTypeOf('number')
  })

  it('needs a status that is in the list, and a source that is not empty', async () => {
    const matchId = await playedMatch()

    await expect(
      database.pool.query(`INSERT INTO match_records (match_id, status) VALUES (${matchId}, 'af')`),
    ).rejects.toThrow()
    await expect(
      database.pool.query(`INSERT INTO match_records (match_id, status, source) VALUES (${matchId}, 'bezig', '')`),
    ).rejects.toThrow()
    await database.db.insert(matchRecords).values({ matchId, source: 'Wedstrijdformulier', status: 'bezig' })
    expect(await database.db.select().from(matchRecords)).toMatchObject([
      { matchId, opponentComplete: false, source: 'Wedstrijdformulier', status: 'bezig' },
    ])
  })

  it('keeps an event to the match and the team of its player', async () => {
    const one = await playedMatch()
    const two = await playedMatch({ round: 'Speelronde 2' })

    await record(one)
    await record(two)

    const ours = await appearance(one, { shirtNumber: 9, sourceName: 'Luca Oyen' })
    const theirs = await appearance(one, { ours: false, shirtNumber: 9, sourceName: 'Gijs Test' })
    const other = await appearance(two, { shirtNumber: 4, sourceName: 'Sander Vos' })
    const card = { kind: 'geel' as const, minute: 30, stoppageMinutes: null }

    await expect(
      database.db.insert(matchCards).values({ ...card, appearanceId: ours, matchId: one, ours: true }),
    ).resolves.toBeDefined()
    // The player is of the other match, and of the other team.
    await expect(
      database.db.insert(matchCards).values({ ...card, appearanceId: other, matchId: one, ours: true }),
    ).rejects.toThrow()
    await expect(
      database.db.insert(matchCards).values({ ...card, appearanceId: theirs, matchId: one, ours: true }),
    ).rejects.toThrow()
    await expect(
      database.db
        .insert(matchSubstitutions)
        .values({ appearanceInId: theirs, appearanceOutId: ours, matchId: one, minute: 60, ours: true }),
    ).rejects.toThrow()
  })

  it('lets a player come on once and go off once, and not for himself', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    const a = await appearance(matchId, { shirtNumber: 1, sourceName: 'A' })
    const b = await appearance(matchId, { shirtNumber: 2, sourceName: 'B', starter: false })
    const c = await appearance(matchId, { shirtNumber: 3, sourceName: 'C', starter: false })
    const swap = (out: number, on: number) => ({
      appearanceInId: on,
      appearanceOutId: out,
      matchId,
      minute: 60,
      ours: true,
    })

    await database.db.insert(matchSubstitutions).values(swap(a, b))
    await expect(database.db.insert(matchSubstitutions).values(swap(a, c))).rejects.toThrow()
    await expect(database.db.insert(matchSubstitutions).values(swap(b, b))).rejects.toThrow()
    await expect(database.db.insert(matchSubstitutions).values(swap(c, b))).rejects.toThrow()
  })

  it('has a minute from 1 to 120, and added time of 1 to 15 minutes after the end of a half', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    const a = await appearance(matchId, { sourceName: 'A' })
    const incident = (minute: number, stoppageMinutes: null | number) =>
      database.db
        .insert(matchIncidents)
        .values({ appearanceId: a, kind: 'strafschop-gemist', matchId, minute, ours: true, stoppageMinutes })

    await expect(incident(0, null)).rejects.toThrow()
    await expect(incident(121, null)).rejects.toThrow()
    await expect(incident(30, 2)).rejects.toThrow()
    await expect(incident(45, 16)).rejects.toThrow()
    await expect(incident(45, 0)).rejects.toThrow()
    await expect(incident(120, 15)).resolves.toBeDefined()
    await expect(incident(1, null)).resolves.toBeDefined()
  })

  it('gives a player each kind of card once', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    const a = await appearance(matchId, { sourceName: 'A' })
    const card = (kind: 'geel' | 'geel-rood' | 'rood', minute: number) =>
      database.db.insert(matchCards).values({ appearanceId: a, kind, matchId, minute, ours: true })

    await card('geel', 20)
    await expect(card('geel', 40)).rejects.toThrow()
    await expect(card('geel-rood', 60)).resolves.toBeDefined()
    await expect(
      database.db
        .insert(matchCards)
        .values({ appearanceId: a, kind: 'dood' as 'rood', matchId, minute: 5, ours: true }),
    ).rejects.toThrow()
  })
})

describe('what goes with what', () => {
  /**
   * A match with a record in which a player of ours scored with an assist, was carded and
   * replaced.
   */
  async function fullRecord() {
    const matchId = await playedMatch()
    const oyen = await player('Luca Oyen', 9)

    await record(matchId)

    const scorer = await appearance(matchId, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    const helper = await appearance(matchId, { shirtNumber: 10, sourceName: 'Sander Vos' })
    const bench = await appearance(matchId, { shirtNumber: 14, sourceName: 'Jan Bank', starter: false })
    const keeper = await appearance(matchId, { ours: false, shirtNumber: 1, sourceName: 'Gijs Test' })

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: scorer, assistAppearanceId: helper, matchId, minute: 12, ours: true, sourceName: 'Oyen' })
    await database.db.insert(matchCards).values({ appearanceId: scorer, kind: 'geel', matchId, minute: 30, ours: true })
    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: bench, appearanceOutId: helper, matchId, minute: 60, ours: true })
    await database.db
      .insert(matchIncidents)
      .values({ appearanceId: keeper, kind: 'strafschop-gestopt', matchId, minute: 70, ours: false })

    return { bench, helper, matchId, oyen, scorer }
  }

  it('takes the record, its players and their events along with the match, and leaves nothing behind', async () => {
    const { matchId } = await fullRecord()

    await database.db.delete(matches).where(eq(matches.id, matchId))

    for (const table of [
      'match_records',
      'match_appearances',
      'match_substitutions',
      'match_cards',
      'match_incidents',
      'match_goals',
    ]) {
      expect(await count(table), table).toBe(0)
    }
  })

  it('takes the events of a player along with his row in the record, and keeps the goal without him', async () => {
    const { helper, scorer } = await fullRecord()

    await database.db.delete(matchAppearances).where(eq(matchAppearances.id, scorer))

    expect(await count('match_cards')).toBe(0)
    expect(await database.db.select().from(matchGoals)).toMatchObject([
      { appearanceId: null, assistAppearanceId: helper, minute: 12, sourceName: 'Oyen' },
    ])

    await database.db.delete(matchAppearances).where(eq(matchAppearances.id, helper))

    expect(await count('match_substitutions')).toBe(0)
    expect(await database.db.select().from(matchGoals)).toMatchObject([
      { appearanceId: null, assistAppearanceId: null },
    ])
  })

  it('takes the players of a record along with the record, and keeps the goals of the match', async () => {
    const { matchId } = await fullRecord()

    await database.db.delete(matchRecords).where(eq(matchRecords.matchId, matchId))

    expect(await count('match_appearances')).toBe(0)
    expect(await count('match_substitutions')).toBe(0)
    expect(await count('match_incidents')).toBe(0)
    expect(await database.db.select().from(matchGoals)).toMatchObject([
      { appearanceId: null, assistAppearanceId: null, minute: 12 },
    ])
  })

  it('leaves a player in the record with his name when his row in players is deleted', async () => {
    const { oyen, scorer } = await fullRecord()

    await database.db.delete(players).where(eq(players.id, oyen))

    expect(await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, scorer))).toMatchObject([
      { playerId: null, shirtNumber: 9, sourceName: 'Luca Oyen' },
    ])
    expect(await count('match_cards')).toBe(1)
  })

  it('leaves the record when the account that saved it is deleted', async () => {
    const matchId = await playedMatch()
    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'beheer@example.test', role: 'editor' })
      .$returningId()

    await database.db.insert(matchRecords).values({ matchId, savedBy: user!.id, status: 'bezig' })
    await database.db.delete(adminUsers)

    expect(await database.db.select().from(matchRecords)).toMatchObject([{ matchId, savedBy: null, status: 'bezig' }])
  })
})

describe('reading a record', () => {
  it('gives nothing for a match without a record', async () => {
    expect(await readMatchRecord(database.db, await playedMatch())).toBeUndefined()
  })

  it('gives our players and then the opponent, each in the order of their place and not of their id (#1937)', async () => {
    const matchId = await playedMatch()

    await database.db.insert(matchRecords).values({ matchId, status: 'bezig' })
    // Added in another order than the line-up, as a row that was added again later.
    await appearance(matchId, { ours: false, place: 1, shirtNumber: 1, sourceName: 'Tegenstander' })
    await appearance(matchId, { place: 3, shirtNumber: 9, sourceName: 'Spits' })
    await appearance(matchId, { place: 1, shirtNumber: 1, sourceName: 'Keeper' })
    await appearance(matchId, { place: 2, shirtNumber: 4, sourceName: 'Verdediger' })

    expect((await readMatchRecord(database.db, matchId))?.appearances.map((one) => one.sourceName)).toEqual([
      'Keeper',
      'Verdediger',
      'Spits',
      'Tegenstander',
    ])
  })

  it('gives the events in the order of the minute, the added time and then id', async () => {
    const matchId = await playedMatch({ goalsFor: 3 })

    await record(matchId)

    const a = await appearance(matchId, { shirtNumber: 1, sourceName: 'A' })
    const b = await appearance(matchId, { shirtNumber: 2, sourceName: 'B' })
    const card = (
      appearanceId: number,
      kind: 'geel' | 'rood',
      minute: number,
      stoppageMinutes: null | number = null,
    ) => ({
      appearanceId,
      kind,
      matchId,
      minute,
      ours: true,
      stoppageMinutes,
    })

    // Stored out of order, on purpose: the same minute keeps the order of id.
    const c = await appearance(matchId, { shirtNumber: 3, sourceName: 'C' })

    await database.db
      .insert(matchCards)
      .values([
        card(a, 'rood', 80),
        card(b, 'geel', 10),
        card(a, 'geel', 45, 2),
        card(b, 'rood', 45),
        card(c, 'rood', 10),
      ])
    await database.db.insert(matchGoals).values([
      { matchId, minute: 70, ours: true, sourceName: 'Late' },
      { matchId, minute: 12, ours: true, sourceName: 'Eerste' },
      { matchId, minute: 12, ours: true, sourceName: 'Tweede' },
    ])

    const stored = await readMatchRecord(database.db, matchId)

    expect(stored?.record).toMatchObject({ matchId, opponentComplete: true, status: 'klaar' })
    expect(stored?.cards.map((row) => [row.minute, row.stoppageMinutes, row.kind])).toEqual([
      [10, null, 'geel'],
      [10, null, 'rood'],
      [45, null, 'rood'],
      [45, 2, 'geel'],
      [80, null, 'rood'],
    ])
    expect(stored?.goals.map((row) => row.sourceName)).toEqual(['Eerste', 'Tweede', 'Late'])
    expect(stored?.appearances.map((row) => row.sourceName)).toEqual(['A', 'B', 'C'])
  })

  it('gives a goal and a card without a minute last, and takes them along into the shape of the rules', async () => {
    const matchId = await playedMatch({ goalsFor: 3 })

    await record(matchId)

    const a = await appearance(matchId, { shirtNumber: 1, sourceName: 'A' })
    const b = await appearance(matchId, { shirtNumber: 2, sourceName: 'B' })

    // Stored before the ones with a minute, on purpose.
    await database.db.insert(matchCards).values([
      { appearanceId: a, kind: 'geel', matchId, minute: null, ours: true },
      { appearanceId: b, kind: 'geel', matchId, minute: 60, ours: true },
    ])
    await database.db.insert(matchGoals).values([
      { matchId, minute: null, ours: true, sourceName: 'Onbekend' },
      { matchId, minute: 70, ours: true, sourceName: 'Late' },
      { matchId, minute: 12, ours: true, sourceName: 'Eerste' },
    ])

    const stored = (await readMatchRecord(database.db, matchId))!

    expect(stored.goals.map((row) => [row.sourceName, row.minute])).toEqual([
      ['Eerste', 12],
      ['Late', 70],
      ['Onbekend', null],
    ])
    expect(stored.cards.map((row) => row.minute)).toEqual([60, null])
    expect(recordForRules(stored).goals.map((goal) => goal.minute)).toEqual([12, 70, null])
    expect(recordForRules(stored).cards.map((card) => card.minute)).toEqual([60, null])
  })

  it('gives the record in the shape of the rules', async () => {
    const matchId = await playedMatch()

    await record(matchId, 'bezig')

    const a = await appearance(matchId, { captain: true, shirtNumber: 7, sourceName: 'A' })

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: a, matchId, minute: 5, ours: true, penalty: true, sourceName: 'A' })

    const stored = await readMatchRecord(database.db, matchId)

    expect(recordForRules(stored!)).toEqual({
      appearances: [{ captain: true, id: a, name: 'A', ours: true, shirtNumber: 7, starter: true }],
      cards: [],
      formations: { opponent: null, ours: null },
      goals: [
        {
          appearanceId: a,
          assistId: null,
          minute: 5,
          ours: true,
          ownGoal: false,
          penalty: true,
          stoppageMinutes: null,
        },
      ],
      incidents: [],
      opponentComplete: true,
      shootout: [],
      status: 'bezig',
      substitutions: [],
    })
    expect(
      matchForRules({
        extraTime: false,
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        penaltiesAgainst: null,
        penaltiesFor: null,
        status: 'played',
      }),
    ).toEqual({
      extraTime: false,
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      penaltiesAgainst: null,
      penaltiesFor: null,
      status: 'played',
    })
  })
})

describe('the matches of a season with the status of their record', () => {
  it('gives every match of the season in the order of the day, with bezig, klaar or nothing', async () => {
    const klaar = await playedMatch({ matchDate: '2026-08-08', round: 'Speelronde 1' })
    const bezig = await playedMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })
    const none = await playedMatch({ matchDate: '2026-08-22', round: 'Speelronde 3' })
    const other = await playedMatch({ matchDate: '2025-08-22', round: 'Speelronde 1', season: '2025/26' })

    await record(klaar, 'klaar')
    await record(bezig, 'bezig')
    await record(other, 'klaar')

    const list = await listSeasonRecords(database.db, season)

    expect(list.map((row) => [row.id, row.recordStatus])).toEqual([
      [klaar, 'klaar'],
      [bezig, 'bezig'],
      [none, null],
    ])
    expect(list[0]).toMatchObject({ competition: 'Eredivisie', opponent: 'Testdorp FC', round: 'Speelronde 1' })
  })
})

describe('the line-ups of a season', () => {
  it('gives every played match of the season with our starters in the order of the record', async () => {
    const early = await playedMatch()
    const late = await playedMatch({
      kickoffAt: new Date('2026-08-15T16:45:00Z'),
      matchDate: '2026-08-15',
      round: 'Speelronde 2',
    })
    const oyen = await player('Luca Oyen', 9)

    await playedMatch({
      goalsAgainst: null,
      goalsFor: null,
      matchDate: '2026-08-22',
      round: 'Speelronde 3',
      status: 'scheduled',
    })
    await playedMatch({ round: 'Speelronde 1', season: '2025/26' })
    await database.db.insert(matchRecords).values({
      formationOurs: '4-3-3',
      matchId: late,
      opponentComplete: true,
      source: 'Wedstrijdboekje',
      status: 'klaar',
    })

    // The order is that of `place`, not of the ids (#1937).
    const forward = await appearance(late, { place: 2, playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    const keeper = await appearance(late, { place: 1, shirtNumber: 1, sourceName: 'Kees Keeper' })

    await appearance(late, { shirtNumber: 12, sourceName: 'Bram Bank', starter: false })
    await appearance(late, { ours: false, shirtNumber: 9, sourceName: 'Gijs Test' })

    const { matches: found, names } = await readSeasonLineUps(database.db, season)

    expect(found).toEqual([
      {
        competition: 'Eredivisie',
        formation: null,
        id: early,
        placesUnknown: false,
        players: [],
        source: null,
      },
      {
        competition: 'Eredivisie',
        formation: '4-3-3',
        id: late,
        placesUnknown: false,
        players: [
          { id: keeper, name: 'Kees Keeper', playerId: null },
          { id: forward, name: 'Luca Oyen', playerId: oyen },
        ],
        source: 'Wedstrijdboekje',
      },
    ])
    expect(names.get(forward)).toMatchObject({ namesakes: [], searchTerm: 'Luca Oyen' })
    expect(names.has(keeper)).toBe(false)
  })

  it('says that the places are not known for a record of TheStatsAPI the editors did not save (#2174)', async () => {
    const matchId = await playedMatch()

    await database.db.insert(matchRecords).values({ matchId, source: statsApiRecordSource, status: 'klaar' })

    const { matches: found } = await readSeasonLineUps(database.db, season)

    expect(found[0]?.placesUnknown).toBe(true)
  })

  it('reads the season with one query, with the names and namesakes of the page of the match', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    for (const [index, givenName] of ['Wim', 'Bas'].entries()) {
      const [person] = await database.db
        .insert(persons)
        .values({ familyName: 'Jansma', givenName, name: `${givenName} Jansma` })
        .$returningId()
      const [row] = await database.db
        .insert(players)
        .values({ personId: person!.id, searchTerm: 'Jansma', season, sourceName: `${givenName} Jansma` })
        .$returningId()

      // An older season of the same person, which the namesake rule counts too.
      await database.db
        .insert(players)
        .values({ personId: person!.id, searchTerm: 'Jansma', season: '2025/26', sourceName: `${givenName} Jansma` })
      await appearance(matchId, { playerId: row!.id, shirtNumber: index + 1, sourceName: `${givenName} Jansma` })
    }

    const select = vi.spyOn(database.db, 'select')
    const { names } = await readSeasonLineUps(database.db, season)

    expect(select).toHaveBeenCalledTimes(1)
    select.mockRestore()

    const [recorded] = await listRecordedMatches(database.db, season)
    const sorted = (found: typeof names) =>
      [...found].map(([id, name]) => ({
        ...name,
        id,
        namesakes: name.namesakes.map((other) => ({ ...other, seasons: other.seasons.toSorted() })),
        seasons: name.seasons.toSorted(),
      }))

    expect(sorted(names)).toEqual(sorted(recorded!.names))
    expect(sorted(names)[0]).toMatchObject({
      namesakes: [{ givenName: 'Bas', seasons: ['2025/26', season] }],
      seasons: ['2025/26', season],
    })
  })
})

describe('readPlayerStarts', () => {
  /** A person of ours with a row in `players` of the season. */
  async function person(name: string, season_ = season) {
    const [inserted] = await database.db
      .insert(persons)
      .values({ familyName: name, givenName: 'Test', name })
      .$returningId()
    const [row] = await database.db
      .insert(players)
      .values({ personId: inserted!.id, searchTerm: name, season: season_, sourceName: name })
      .$returningId()

    return { personId: inserted!.id, playerId: row!.id }
  }

  it('says where in the line-up a person began, over all seasons, in one query (#3078)', async () => {
    const { personId, playerId } = await person('Proef')
    const first = await playedMatch({ season: '2025/26' })
    const second = await playedMatch({ round: 'Speelronde 2' })
    const bench = await playedMatch({ round: 'Speelronde 3' })

    await database.db.insert(matchRecords).values({ formationOurs: '4-3-3', matchId: first, status: 'klaar' })
    await database.db.insert(matchRecords).values({ matchId: second, source: statsApiRecordSource, status: 'klaar' })
    await record(bench)
    // The order is that of `place`, not of the ids.
    await appearance(first, { place: 3, playerId, shirtNumber: 3, sourceName: 'Proef' })
    await appearance(first, { place: 1, sourceName: 'Kees Keeper' })
    await appearance(first, { place: 2, shirtNumber: 2, sourceName: 'Maat' })
    await appearance(first, { ours: false, sourceName: 'Gijs Test' })
    await appearance(second, { place: 1, playerId, sourceName: 'Proef' })
    await appearance(bench, { playerId, sourceName: 'Proef', starter: false })

    const select = vi.spyOn(database.db, 'select')
    const starts = await readPlayerStarts(database.db, personId)

    expect(select).toHaveBeenCalledTimes(1)
    select.mockRestore()
    expect(starts).toEqual([
      { at: 2, formation: '4-3-3', placesUnknown: false, starters: 3 },
      { at: 0, formation: null, placesUnknown: true, starters: 1 },
    ])
  })
})

describe('the numbers of the players from the records', () => {
  /** Two matches that count and one that does not, for two players. */
  async function season3() {
    const oyen = await player('Luca Oyen', 9)
    const vos = await player('Sander Vos', 10)
    const bank = await player('Jan Bank', 14)
    const first = await playedMatch({ goalsAgainst: 0, goalsFor: 1, round: 'Speelronde 1' })
    const second = await playedMatch({
      competition: 'KNVB Beker',
      goalsAgainst: 0,
      goalsFor: 1,
      matchDate: '2026-08-15',
      round: 'Eerste ronde',
    })
    const third = await playedMatch({ goalsAgainst: 0, goalsFor: 1, matchDate: '2026-08-22', round: 'Speelronde 3' })

    for (const matchId of [first, second]) {
      await record(matchId)
    }

    await record(third, 'bezig')

    // First match: Oyen scores, Vos gives the assist and goes off at 60, Bank comes on for him
    // and is booked, an opponent scores an own goal that does not count for Oyen.
    const o1 = await appearance(first, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    const v1 = await appearance(first, { playerId: vos, shirtNumber: 10, sourceName: 'Sander Vos' })
    const b1 = await appearance(first, { playerId: bank, shirtNumber: 14, sourceName: 'Jan Bank', starter: false })
    const x1 = await appearance(first, { ours: false, shirtNumber: 4, sourceName: 'Gijs Test' })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: b1, appearanceOutId: v1, matchId: first, minute: 60, ours: true })
    await database.db.insert(matchCards).values([
      { appearanceId: b1, kind: 'geel', matchId: first, minute: 70, ours: true },
      { appearanceId: x1, kind: 'rood', matchId: first, minute: 80, ours: false },
    ])
    await database.db
      .insert(matchGoals)
      .values({ appearanceId: o1, assistAppearanceId: v1, matchId: first, minute: 12, ours: true, sourceName: 'Oyen' })

    // Second match, in the cup: Oyen is sent off with a yellow-red card at 70.
    const o2 = await appearance(second, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })

    await database.db.insert(matchCards).values([
      { appearanceId: o2, kind: 'geel', matchId: second, minute: 20, ours: true },
      { appearanceId: o2, kind: 'geel-rood', matchId: second, minute: 70, ours: true },
    ])
    await database.db
      .insert(matchGoals)
      .values({ appearanceId: o2, matchId: second, minute: 30, ours: true, penalty: true, sourceName: 'Oyen' })

    // The third match has one starter of ours and counts for nobody.
    short.push(third)
    const o3 = await appearance(third, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: o3, matchId: third, minute: 5, ours: true, sourceName: 'Oyen' })

    return { bank, first, oyen, second, vos }
  }

  const zero = {
    assistMatches: [],
    assists: 0,
    cleanSheets: 0,
    goals: 0,
    goalsInUnknownMinutes: 0,
    goalsWithoutAssist: 0,
    matches: 0,
    minutes: 0,
    penalties: 0,
    personFamilyName: null,
    personFamilyNamePrefix: null,
    personGivenName: null,
    personLine: null,
    personSlug: null,
    redCards: 0,
    starts: 0,
    substitutedOff: 0,
    substituteGoals: 0,
    substituteMatches: [],
    substitutions: 0,
    unknownMinutes: [],
    wholeMatches: 0,
    yellowCards: 0,
  }

  it('counts the goals with "Geen assist" apart, without the penalties (#2300)', async () => {
    const { oyen } = await season3()
    await database.db.update(matchGoals).set({ noAssist: true })

    const found = (await statsOf(season)).find((stats) => stats.playerId === oyen)

    // Two goals, one of them a penalty, which counts as a penalty only.
    expect(found).toMatchObject({ goals: 2, goalsWithoutAssist: 1, penalties: 1 })
  })

  it('adds up the matches, the line-ups, the substitutions, the minutes, the goals, the assists and the cards', async () => {
    const { bank, oyen, vos } = await season3()

    expect(await statsOf(season)).toEqual([
      { ...zero, matches: 1, minutes: 30, name: 'Jan Bank', playerId: bank, substitutions: 1, yellowCards: 1 },
      {
        ...zero,
        cleanSheets: 1,
        goals: 2,
        matches: 2,
        minutes: 160,
        name: 'Luca Oyen',
        // One of his two goals was the penalty of the cup match.
        penalties: 1,
        playerId: oyen,
        // He played all of the first match, which ended 1-0, and left the cup match with a red
        // card.
        redCards: 1,
        starts: 2,
        wholeMatches: 1,
        yellowCards: 1,
      },
      {
        ...zero,
        // The match of his assist, with every goal of it, in the order of the clock.
        assistMatches: [
          {
            competition: 'Eredivisie',
            goals: [{ assisted: true, minute: expect.anything(), ours: true, penalty: false, stoppageMinutes: null }],
            round: 'Speelronde 1',
          },
        ],
        assists: 1,
        matches: 1,
        minutes: 60,
        name: 'Sander Vos',
        playerId: vos,
        starts: 1,
        substitutedOff: 1,
      },
    ])
  })

  it('counts the times a player went off for another, also after he came on, and not a red card', async () => {
    const { bank, first, oyen } = await season3()
    const [onTheBench] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, first), eq(matchAppearances.playerId, bank)))
    const replacement = await appearance(first, { shirtNumber: 20, sourceName: 'Kees Reserve', starter: false })

    // Bank came on at 60 and goes off again at 85.
    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: replacement, appearanceOutId: onTheBench!.id, matchId: first, minute: 85, ours: true })

    const found = await statsOf(season)

    expect(found.find((row) => row.name === 'Jan Bank')).toMatchObject({ substitutedOff: 1, substitutions: 1 })
    expect(found.find((row) => row.name === 'Sander Vos')).toMatchObject({ substitutedOff: 1 })
    // Oyen was sent off in the cup match with a yellow-red card: he did not go off for another.
    expect(found.find((row) => row.playerId === oyen)).toMatchObject({ substitutedOff: 0 })
  })

  it('counts the whole matches: in the line-up, not taken off and not sent off, extra time included', async () => {
    const full = await player('Piet Heel', 1)
    const off = await player('Sander Eruit', 2)
    const sentOff = await player('Rik Rood', 3)
    const yellowRed = await player('Gijs Geelrood', 9)
    const cameOn = await player('Jan Erin', 4)
    const cameOnAndOff = await player('Kees Erin Eruit', 5)
    const benched = await player('Bas Bank', 6)
    const late = await player('Lars Laat', 8)
    const replaced = await player('Wim Vervangen', 7)
    const match = await playedMatch({ competition: 'KNVB Beker', extraTime: true, round: 'Eerste ronde' })

    await record(match)

    await appearance(match, { playerId: full, shirtNumber: 1, sourceName: 'Piet Heel' })
    const o = await appearance(match, { playerId: off, shirtNumber: 2, sourceName: 'Sander Eruit' })
    const r = await appearance(match, { playerId: sentOff, shirtNumber: 3, sourceName: 'Rik Rood' })
    const g = await appearance(match, { playerId: yellowRed, shirtNumber: 9, sourceName: 'Gijs Geelrood' })
    const w = await appearance(match, { playerId: replaced, shirtNumber: 7, sourceName: 'Wim Vervangen' })
    const c = await appearance(match, { playerId: cameOn, shirtNumber: 4, sourceName: 'Jan Erin', starter: false })
    const e = await appearance(match, {
      playerId: cameOnAndOff,
      shirtNumber: 5,
      sourceName: 'Kees Erin Eruit',
      starter: false,
    })

    const l = await appearance(match, { playerId: late, shirtNumber: 8, sourceName: 'Lars Laat', starter: false })

    await appearance(match, { playerId: benched, shirtNumber: 6, sourceName: 'Bas Bank', starter: false })
    await database.db.insert(matchSubstitutions).values([
      { appearanceInId: c, appearanceOutId: o, matchId: match, minute: 60, ours: true },
      { appearanceInId: e, appearanceOutId: w, matchId: match, minute: 70, ours: true },
      { appearanceInId: l, appearanceOutId: e, matchId: match, minute: 100, ours: true },
    ])
    await database.db.insert(matchCards).values([
      { appearanceId: r, kind: 'rood', matchId: match, minute: 40, ours: true },
      { appearanceId: g, kind: 'geel-rood', matchId: match, minute: 50, ours: true },
    ])

    const found = await statsOf(season)
    const whole = (name: string) => found.find((row) => row.name === name)?.wholeMatches

    expect(whole('Piet Heel')).toBe(1)
    expect(whole('Sander Eruit')).toBe(0)
    expect(whole('Rik Rood')).toBe(0)
    expect(whole('Gijs Geelrood')).toBe(0)
    expect(whole('Jan Erin')).toBe(0)
    expect(whole('Kees Erin Eruit')).toBe(0)
    expect(whole('Wim Vervangen')).toBe(0)
    expect(whole('Bas Bank')).toBe(0)
    expect(whole('Lars Laat')).toBe(0)
  })

  it('counts the clean sheets: a line-up that was not taken off and not sent off, in a match without a goal against, extra time included and a shoot-out not', async () => {
    const [keeper] = await database.db
      .insert(persons)
      .values({ familyName: 'Heel', givenName: 'Piet', line: 'doelman', name: 'Piet Heel', wikipediaPage: 'Piet Heel' })
      .$returningId()
    const heel = await player('Piet Heel', 1)
    const eruit = await player('Sander Eruit', 16)
    const rood = await player('Rik Rood', 21)
    const erin = await player('Jan Erin', 30)
    const bank = await player('Bas Bank', 40)

    await database.db.update(players).set({ personId: keeper!.id }).where(eq(players.id, heel))

    // Heel plays four matches from start to end: 1-0, 1-1, 1-0 after extra time, and 0-0
    // after extra time with a shoot-out lost. Three are clean sheets: a goal in extra time
    // would count against him, the goals of the shoot-out don't.
    const won = await playedMatch({ goalsAgainst: 0, goalsFor: 1, round: 'Speelronde 1' })
    const drawn = await playedMatch({ goalsAgainst: 1, goalsFor: 1, matchDate: '2026-08-15', round: 'Speelronde 2' })
    const extra = await playedMatch({
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 0,
      goalsFor: 1,
      matchDate: '2026-08-22',
      round: 'Eerste ronde',
    })
    const shootout = await playedMatch({
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 0,
      goalsFor: 0,
      matchDate: '2026-08-29',
      penaltiesAgainst: 4,
      penaltiesFor: 3,
      round: 'Tweede ronde',
    })
    // Eruit starts and is taken off in the last minute, Rood starts and is sent off, Erin comes
    // on: none of them keeps the clean sheet of a match without a goal against.
    const offMatch = await playedMatch({ goalsAgainst: 0, goalsFor: 2, matchDate: '2026-09-05', round: 'Speelronde 4' })
    const redMatch = await playedMatch({ goalsAgainst: 0, goalsFor: 1, matchDate: '2026-09-12', round: 'Speelronde 5' })

    for (const matchId of [won, drawn, extra, shootout, offMatch, redMatch]) {
      await record(matchId)
    }

    for (const matchId of [won, drawn, extra, shootout]) {
      await appearance(matchId, { playerId: heel, shirtNumber: 1, sourceName: 'Piet Heel' })
    }

    // Bank sits on the bench of the first match and does not come on.
    await appearance(won, { playerId: bank, shirtNumber: 40, sourceName: 'Bas Bank', starter: false })

    const off = await appearance(offMatch, { playerId: eruit, shirtNumber: 16, sourceName: 'Sander Eruit' })
    const on = await appearance(offMatch, { playerId: erin, shirtNumber: 30, sourceName: 'Jan Erin', starter: false })
    const red = await appearance(redMatch, { playerId: rood, shirtNumber: 21, sourceName: 'Rik Rood' })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: on, appearanceOutId: off, matchId: offMatch, minute: 90, ours: true })
    await database.db
      .insert(matchCards)
      .values({ appearanceId: red, kind: 'rood', matchId: redMatch, minute: 85, ours: true })

    const found = await statsOf(season)
    const of = (id: number) => found.find((row) => row.playerId === id)

    expect(of(heel)).toMatchObject({ cleanSheets: 3, matches: 4, personLine: 'doelman', starts: 4 })
    expect(of(eruit)).toMatchObject({ cleanSheets: 0, matches: 1, personLine: null })
    expect(of(rood)).toMatchObject({ cleanSheets: 0, matches: 1 })
    expect(of(erin)).toMatchObject({ cleanSheets: 0, matches: 1, substitutions: 1 })
    expect(of(bank)).toMatchObject({ cleanSheets: 0, matches: 0, minutes: 0 })
  })

  it('counts a substitute and a player sent off without a minute, without minutes for them alone', async () => {
    const stays = await player('Piet Heel', 1)
    const off = await player('Sander Eruit', 2)
    const on = await player('Jan Erin', 4)
    const sentOff = await player('Rik Rood', 3)
    const match = await playedMatch({ goalsAgainst: 0, goalsFor: 2 })

    await record(match)
    await appearance(match, { playerId: stays, shirtNumber: 1, sourceName: 'Piet Heel' })

    const o = await appearance(match, { playerId: off, shirtNumber: 2, sourceName: 'Sander Eruit' })
    const r = await appearance(match, { playerId: sentOff, shirtNumber: 3, sourceName: 'Rik Rood' })
    const i = await appearance(match, { playerId: on, shirtNumber: 4, sourceName: 'Jan Erin', starter: false })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: i, appearanceOutId: o, matchId: match, minute: null, ours: true })
    await database.db
      .insert(matchCards)
      .values({ appearanceId: r, kind: 'rood', matchId: match, minute: null, ours: true })
    await database.db
      .insert(matchGoals)
      .values({ appearanceId: i, matchId: match, minute: 80, ours: true, sourceName: 'Erin' })

    const found = await statsOf(season)
    const of = (id: number) => found.find((row) => row.playerId === id)
    const unknown = { cleanSheets: 0, matches: 1, minutes: 0, unknownMinutes: [match], wholeMatches: 0 }

    expect(of(stays)).toMatchObject({ cleanSheets: 1, minutes: 90, unknownMinutes: [], wholeMatches: 1 })
    expect(of(off)).toMatchObject({ ...unknown, substitutedOff: 1 })
    expect(of(on)).toMatchObject({ ...unknown, goalsInUnknownMinutes: 1, substituteGoals: 1, substitutions: 1 })
    expect(of(sentOff)).toMatchObject({ ...unknown, redCards: 1 })
    expect(of(on)!.substituteMatches[0]!.cameOn).toMatchObject({ minute: null })
  })

  it('keeps the rule of the clean sheet in one place', () => {
    const kept = { goalsAgainst: 0, sentOff: false, starter: true, wentOff: false }

    expect(keptCleanSheet(kept)).toBe(true)
    // Taken off, also in the last minute: the record says he went off.
    expect(keptCleanSheet({ ...kept, wentOff: true })).toBe(false)
    expect(keptCleanSheet({ ...kept, sentOff: true })).toBe(false)
    expect(keptCleanSheet({ ...kept, starter: false })).toBe(false)
    expect(keptCleanSheet({ ...kept, goalsAgainst: 1 })).toBe(false)
    expect(keptCleanSheet({ ...kept, goalsAgainst: null })).toBe(false)
  })

  it('counts the goals of a player who came on from the bench as substitute goals', async () => {
    const { bank, first } = await season3()
    const [onTheBench] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, first), eq(matchAppearances.playerId, bank)))

    await database.db.insert(matchGoals).values({
      appearanceId: onTheBench!.id,
      matchId: first,
      minute: 75,
      ours: true,
      sourceName: 'Bank',
    })

    const found = await statsOf(season)

    expect(found.find((row) => row.name === 'Jan Bank')).toMatchObject({ goals: 1, substituteGoals: 1 })
    // Oyen started and scored: that is no substitute goal.
    expect(found.find((row) => row.name === 'Luca Oyen')).toMatchObject({ goals: 2, substituteGoals: 0 })
  })

  it('gives the matches of the substitute goals, with when he came on and every goal in the order of the clock', async () => {
    const { bank, first, oyen } = await season3()
    const [onTheBench] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, first), eq(matchAppearances.playerId, bank)))

    // Entered out of order: the clock decides. One goal of his counts, his own goal does not.
    await database.db.insert(matchGoals).values([
      { matchId: first, minute: null, ours: false, sourceName: 'Onbekend' },
      { appearanceId: onTheBench!.id, matchId: first, minute: 90, ours: true, sourceName: 'Bank', stoppageMinutes: 2 },
      { appearanceId: onTheBench!.id, matchId: first, minute: 75, ours: true, penalty: true, sourceName: 'Bank' },
      { appearanceId: onTheBench!.id, matchId: first, minute: 80, ours: false, ownGoal: true, sourceName: 'Bank' },
    ])

    const found = await statsOf(season)
    const substitute = found.find((row) => row.name === 'Jan Bank')
    const [match] = substitute!.substituteMatches

    expect(substitute!.substituteGoals).toBe(2)
    expect(substitute!.substituteMatches).toHaveLength(1)
    expect(match).toMatchObject({
      cameOn: { minute: 60, stoppageMinutes: null },
      competition: 'Eredivisie',
      round: 'Speelronde 1',
    })
    expect(match!.goals.filter((goal) => goal.scored)).toEqual([
      { minute: 75, ours: true, penalty: true, scored: true, stoppageMinutes: null },
      { minute: 90, ours: true, penalty: false, scored: true, stoppageMinutes: 2 },
    ])
    // With the goals of others and his own goal, which the score counts, and the one without a
    // minute last.
    expect(match!.goals.map((goal) => goal.minute)).toEqual([12, 75, 80, 90, null])
    // A player who started has no substitute match, also when he scored.
    expect(found.find((row) => row.playerId === oyen)!.substituteMatches).toEqual([])
    // The competition choice holds for the matches too.
    expect((await statsOf(season, 'KNVB Beker')).flatMap((row) => row.substituteMatches)).toEqual([])
  })

  it('counts a competition on its own', async () => {
    const { oyen } = await season3()

    expect(await statsOf(season, 'KNVB Beker')).toEqual([
      {
        ...zero,
        goals: 1,
        matches: 1,
        minutes: 70,
        name: 'Luca Oyen',
        penalties: 1,
        playerId: oyen,
        redCards: 1,
        starts: 1,
        yellowCards: 1,
      },
    ])
    expect(await statsOf(season, 'Play-offs Conference League')).toEqual([])
  })

  it('counts a record that is bezig, and only the matches of the season', async () => {
    const { first } = await season3()

    await database.db.update(matchRecords).set({ status: 'bezig' }).where(eq(matchRecords.matchId, first))

    const names = (await statsOf(season)).map((row) => row.name)

    expect(names).toEqual(['Jan Bank', 'Luca Oyen', 'Sander Vos'])
    expect(await statsOf('2025/26')).toEqual([])
  })

  it.each([10, 12])('counts nothing of a record with %d starters of ours, finished or not', async (starters) => {
    const matchId = await playedMatch()

    await record(matchId)

    for (let number = 1; number <= starters; number += 1) {
      const playerId = await player(`Speler ${number}`, number)

      await appearance(matchId, { playerId, shirtNumber: number, sourceName: `Speler ${number}` })
    }

    expect(await readPlayerRecordStats(database.db, season)).toEqual([])
    expect((await listSeasonRecords(database.db, season)).map((row) => row.counted)).toEqual([false])
  })

  it('counts a record with eleven starters of ours, finished or not, but not a match being played', async () => {
    const played = await playedMatch()
    const live = await playedMatch({
      goalsAgainst: null,
      goalsFor: null,
      matchDate: '2026-08-15',
      round: 'Speelronde 2',
      status: 'scheduled',
    })

    await record(played, 'bezig')
    await record(live, 'bezig')
    await fillLineUps(database.db)

    expect((await listSeasonRecords(database.db, season)).map((row) => row.counted)).toEqual([true, false])
  })

  it('does not count an own goal as a goal, and leaves out a player who is no longer in players', async () => {
    const { first, oyen } = await season3()
    const [theirs] = await database.db
      .select()
      .from(matchAppearances)
      .where(eq(matchAppearances.matchId, first))
      .then((rows) => rows.filter((row) => !row.ours))
    const [goal] = await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, first))

    await database.db
      .update(matchGoals)
      .set({ appearanceId: theirs!.id, assistAppearanceId: null, ours: true, ownGoal: true })
      .where(eq(matchGoals.id, goal!.id))
    await database.db.delete(players).where(eq(players.id, oyen))

    const found = await statsOf(season)

    expect(found.map((row) => [row.name, row.goals])).toEqual([
      ['Jan Bank', 0],
      ['Sander Vos', 0],
    ])
  })

  it('gives a player of the bench who did not come on an entry with zeros, and a player of the opponent none', async () => {
    const matchId = await playedMatch()
    const bench = await player('Jan Bank', 14)

    await record(matchId)
    await appearance(matchId, { playerId: bench, shirtNumber: 14, sourceName: 'Jan Bank', starter: false })
    await appearance(matchId, { ours: false, shirtNumber: 4, sourceName: 'Gijs Test', starter: false })

    expect(await statsOf(season)).toEqual([{ ...zero, name: 'Jan Bank', playerId: bench }])
  })

  it('gives the name of the person behind a player in parts, for the player who has one', async () => {
    const matchId = await playedMatch()
    const [person] = await database.db
      .insert(persons)
      .values({
        familyName: 'Aken',
        familyNamePrefix: 'van',
        givenName: 'Joost',
        name: 'Joost van Aken',
        wikipediaPage: 'Joost van Aken',
      })
      .$returningId()
    const [inserted] = await database.db
      .insert(players)
      .values({ personId: person!.id, searchTerm: 'van Aken', season, shirtNumber: 4, sourceName: 'Joost van Aken' })
      .$returningId()

    await record(matchId)
    await appearance(matchId, { playerId: inserted!.id, shirtNumber: 4, sourceName: 'Joost van Aken' })

    expect(await statsOf(season)).toMatchObject([
      {
        personFamilyName: 'Aken',
        personFamilyNamePrefix: 'van',
        personGivenName: 'Joost',
        personSlug: null,
        playerId: inserted!.id,
      },
    ])
  })

  it('gives nothing when no match has a record', async () => {
    await playedMatch()

    expect(await statsOf(season)).toEqual([])
  })
})

describe('the made-up record of the seed', () => {
  async function seeded(order: ('matches' | 'squad')[]) {
    const now = new Date()

    for (const step of order) {
      await (step === 'matches' ? seedMatches(database.db, now) : seedSquad(database.db, now))
    }

    const [match] = await database.db
      .select()
      .from(matches)
      .where(eq(matches.round, madeUpRecordMatch.round))
      .then((rows) => rows.filter((row) => row.season === seasonOf(now) && row.competition === 'Eredivisie'))

    return match!
  }

  it('gets through the rules without an error or a warning, for both teams', async () => {
    const match = await seeded(['matches', 'squad'])
    const stored = await readMatchRecord(database.db, match.id)

    expect(stored).toBeDefined()
    expect(stored?.record).toMatchObject({
      formationOpponent: '4-4-2',
      formationOurs: '4-3-3',
      opponentComplete: true,
      status: 'klaar',
    })
    expect(recordForRules(stored!).formations).toEqual({ opponent: '4-4-2', ours: '4-3-3' })
    expect(checkMatchRecord(recordForRules(stored!), matchForRules(match))).toEqual({ errors: [], warnings: [] })
  })

  it('has a line-up, a bench, substitutions, cards, an assist and a missed penalty', async () => {
    const match = await seeded(['matches', 'squad'])
    const stored = (await readMatchRecord(database.db, match.id))!
    const startersOf = (ours: boolean) => stored.appearances.filter((row) => row.ours === ours && row.starter).length

    expect([startersOf(true), startersOf(false)]).toEqual([11, 11])
    expect(stored.appearances.filter((row) => row.ours && row.playerId !== null)).toHaveLength(18)
    expect(stored.appearances.filter((row) => !row.ours).every((row) => row.playerId === null)).toBe(true)
    expect(stored.substitutions.length).toBeGreaterThanOrEqual(2)
    expect(stored.substitutions.map((row) => row.ours)).toEqual(expect.arrayContaining([true, false]))
    expect(stored.cards.map((row) => row.kind)).toEqual(expect.arrayContaining(['geel', 'geel-rood', 'rood']))
    expect(stored.incidents.map((row) => row.kind).toSorted()).toEqual(['strafschop-gemist', 'strafschop-gestopt'])
    expect(stored.goals.every((row) => row.appearanceId !== null && row.assistAppearanceId !== null)).toBe(true)
  })

  it('is the same whichever of the matches and the squad is seeded first, and does not double when it runs again', async () => {
    const match = await seeded(['squad', 'matches'])

    expect(
      checkMatchRecord(recordForRules((await readMatchRecord(database.db, match.id))!), matchForRules(match)),
    ).toEqual({ errors: [], warnings: [] })

    await seedMatches(database.db)
    await seedSquad(database.db)

    expect(await count('match_records')).toBe(2)
    expect(await count('match_appearances')).toBe(67)
    expect(await count('match_shootout_kicks')).toBe(10)
  })

  it('has numbers for the players from it, and counts only the record that is klaar', async () => {
    await seeded(['matches', 'squad'])

    const stats = await statsOf(seasonOf(new Date()))
    const demo = stats.find((row) => row.name === 'Rick Demo')

    expect(demo).toMatchObject({ assists: 1, goals: 2, matches: 1, minutes: 90, starts: 1 })
    expect(stats.find((row) => row.name === 'Gerrit Nepper')).toMatchObject({
      assists: 1,
      goals: 1,
      minutes: 30,
      substitutions: 1,
    })
    expect(
      (await statsOf(seasonOf(new Date()), 'Eredivisie')).find((row) => row.name === 'Daan Boerema'),
    ).toMatchObject({ minutes: 70, redCards: 1, yellowCards: 1 })
  })

  it('has a record of the cup tie with extra time, minutes up to 120 and a shoot-out that gets through the rules', async () => {
    const now = new Date()

    await seedMatches(database.db, now)
    await seedSquad(database.db, now)

    const [match] = await database.db
      .select()
      .from(matches)
      .where(eq(matches.round, madeUpCupRecordMatch.round))
      .then((rows) => rows.filter((row) => row.season === seasonOf(now) && row.competition === 'KNVB Beker'))
    const stored = (await readMatchRecord(database.db, match!.id))!
    const hits = (ours: boolean) =>
      stored.shootout.filter((kick) => kick.ours === ours && kick.outcome === 'raak').length

    expect(match).toMatchObject({ extraTime: true, penaltiesAgainst: 3, penaltiesFor: 4 })
    expect(stored.record).toMatchObject({ opponentComplete: true, status: 'klaar' })
    expect(checkMatchRecord(recordForRules(stored), matchForRules(match!))).toEqual({ errors: [], warnings: [] })
    expect(
      Math.max(...stored.cards.map((card) => card.minute ?? 0), ...stored.substitutions.map((sub) => sub.minute ?? 0)),
    ).toBe(120)
    expect([hits(true), hits(false)]).toEqual([4, 3])
    expect(stored.shootout.map((kick) => [kick.round, kick.ours, kick.outcome])).toEqual([
      [1, true, 'raak'],
      [1, false, 'raak'],
      [2, true, 'raak'],
      [2, false, 'gestopt'],
      [3, true, 'naast'],
      [3, false, 'raak'],
      [4, true, 'raak'],
      [4, false, 'naast'],
      [5, true, 'raak'],
      [5, false, 'raak'],
    ])
  })

  it('does not count a kick of the shoot-out as a goal, as minutes or as a match', async () => {
    const now = new Date()

    await seedMatches(database.db, now)
    await seedSquad(database.db, now)

    const cup = await statsOf(seasonOf(now), 'KNVB Beker')

    // Altena kicks and scores, and came on in minute 62: 58 minutes, and no goal.
    expect(cup.find((row) => row.name === 'Sjoerd Altena')).toMatchObject({ goals: 0, matches: 1, minutes: 58 })
    expect(cup.find((row) => row.name === 'Mick van Wieren')).toMatchObject({ goals: 0, minutes: 10 })
    expect(cup.find((row) => row.name === 'Jan van der Voorbeeldstraat-Proefmans')).toMatchObject({
      assists: 0,
      goals: 1,
      minutes: 120,
    })
    expect(cup.reduce((sum, row) => sum + row.goals, 0)).toBe(1)
  })
})

describe('reading the shoot-out of a record', () => {
  /** A cup match decided on penalties, with a record and the kicks of both teams. */
  async function shootoutMatch(status: 'bezig' | 'klaar' = 'klaar') {
    const matchId = await playedMatch({
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 1,
      penaltiesAgainst: 3,
      penaltiesFor: 4,
    })
    const oyen = await player('Luca Oyen', 9)

    await record(matchId, status)

    const ours = await appearance(matchId, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    const theirs = await appearance(matchId, { ours: false, shirtNumber: 7, sourceName: 'Gijs Test' })

    // Written in a mixed order, to see that the reader sorts them.
    await database.db.insert(matchShootoutKicks).values([
      { appearanceId: null, matchId, ours: false, outcome: 'gestopt', round: 2 },
      { appearanceId: theirs, matchId, ours: false, outcome: 'naast', round: 1 },
      { appearanceId: ours, matchId, ours: true, outcome: 'raak', round: 2 },
      { appearanceId: ours, matchId, ours: true, outcome: 'raak', round: 1 },
    ])

    return { matchId, ours, theirs }
  }

  it('gives the kicks of the record in the order of the rounds, our kick before the opponent in a round', async () => {
    const { matchId, ours, theirs } = await shootoutMatch()
    const stored = await readMatchRecord(database.db, matchId)

    expect(stored?.shootout.map((kick) => [kick.round, kick.ours, kick.appearanceId, kick.outcome])).toEqual([
      [1, true, ours, 'raak'],
      [1, false, theirs, 'naast'],
      [2, true, ours, 'raak'],
      [2, false, null, 'gestopt'],
    ])
  })

  it('gives the kicks to the page of the match too, with the name of the player as the rest of the record has it', async () => {
    const { matchId, ours } = await shootoutMatch()
    const [found] = await listRecordedMatches(database.db, season)

    expect(found?.match.id).toBe(matchId)
    expect(found?.stored.shootout).toHaveLength(4)
    expect(found?.stored.appearances.find((player) => player.id === ours)?.sourceName).toBe('Luca Oyen')
    expect(found?.names.get(ours)?.searchTerm).toBe('Luca Oyen')
    expect(
      (await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season }))?.stored
        .shootout,
    ).toHaveLength(4)
  })

  it('gives the kicks in the shape of the rules, and has no kicks for a record without any', async () => {
    const { matchId } = await shootoutMatch()
    const empty = await playedMatch({ matchDate: '2026-08-15', opponent: 'Andere FC', round: 'Speelronde 2' })

    await record(empty)

    expect(recordForRules((await readMatchRecord(database.db, matchId))!).shootout).toHaveLength(4)
    expect(recordForRules((await readMatchRecord(database.db, matchId))!).shootout?.[3]).toEqual({
      appearanceId: null,
      ours: false,
      outcome: 'gestopt',
      round: 2,
    })
    expect((await readMatchRecord(database.db, empty))?.shootout).toEqual([])
  })

  it('leaves the numbers of the players alone', async () => {
    const { matchId } = await shootoutMatch()
    const before = await statsOf(season)

    await database.db.delete(matchShootoutKicks).where(eq(matchShootoutKicks.matchId, matchId))

    expect(await statsOf(season)).toEqual(before)
    expect(before).toMatchObject([{ goals: 0, name: 'Luca Oyen' }])
  })
})

describe('the goals of the records against the squad table of Wikipedia', () => {
  /** One match in the league with a record that is klaar: Oyen scores. */
  async function oneMatch(status: 'bezig' | 'klaar' = 'klaar') {
    const oyen = await player('Luca Oyen', 9)
    const vos = await player('Sander Vos', 10)
    const matchId = await playedMatch()

    await record(matchId, status)

    const o = await appearance(matchId, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: o, matchId, minute: 12, ours: true, sourceName: 'Oyen' })
    await fillLineUps(database.db)

    return { matchId, oyen, vos }
  }

  const table = (playerId: number, goals: number, competition: 'Eredivisie' | 'KNVB Beker' = 'Eredivisie') =>
    database.db.insert(playerSeasonStats).values({ appearances: 1, assists: 0, competition, goals, playerId, season })

  it('finds a player whose goals differ, and counts a player the table has not as 0 there', async () => {
    const { oyen, vos } = await oneMatch()

    await table(oyen, 2)
    await table(vos, 1)

    expect(await findRecordGoalDifferences(database.db, season)).toEqual([
      { competition: 'Eredivisie', fromRecords: 1, fromWikipedia: 2, name: 'Luca Oyen', playerId: oyen },
      { competition: 'Eredivisie', fromRecords: 0, fromWikipedia: 1, name: 'Sander Vos', playerId: vos },
    ])
  })

  it('finds nothing when the numbers agree', async () => {
    const { oyen, vos } = await oneMatch()

    await table(oyen, 1)
    await table(vos, 0)

    expect(await findRecordGoalDifferences(database.db, season)).toEqual([])
  })

  it('compares a competition only when every played match of it has a record that is klaar', async () => {
    const { oyen } = await oneMatch()

    await table(oyen, 5)
    // A second match of the league has no record: the records are expected to have fewer goals.
    await playedMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })
    expect(await findRecordGoalDifferences(database.db, season)).toEqual([])

    // A record that is bezig does not count either.
    await database.db.delete(matches).where(eq(matches.round, 'Speelronde 2'))
    await database.db.update(matchRecords).set({ status: 'bezig' })
    expect(await findRecordGoalDifferences(database.db, season)).toEqual([])
  })

  it('compares each competition on its own, and nothing when the table has no numbers for it', async () => {
    const { oyen } = await oneMatch()

    await playedMatch({ competition: 'KNVB Beker', matchDate: '2026-08-15', round: 'Eerste ronde' })
    // The league is compared and agrees; the cup has no record; there is no table for another.
    await table(oyen, 1)
    expect(await findRecordGoalDifferences(database.db, season)).toEqual([])
    expect(await findRecordGoalDifferences(database.db, '2025/26')).toEqual([])
  })
})

describe('a match that is still being played', () => {
  /** A match that is still `scheduled`, without a result, and its id. */
  const scheduledMatch = (values: Partial<NewMatch> = {}) =>
    playedMatch({ goalsAgainst: null, goalsFor: null, status: 'scheduled', ...values })

  it('has a page with its record, in the list and by its address, in the order of the day', async () => {
    const live = await scheduledMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })
    const played = await playedMatch()

    await record(live, 'bezig')
    await record(played)

    expect((await listRecordedMatches(database.db, season)).map((row) => row.match.id)).toEqual([played, live])
    expect(
      (await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-15', season }))?.match
        .status,
    ).toBe('scheduled')
  })

  it('is listed as a scheduled match until it has a record, and only with a club', async () => {
    const without = await scheduledMatch({ matchDate: '2026-11-21', round: 'Speelronde 13' })
    const withRecord = await scheduledMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })

    await playedMatch()
    await record(withRecord, 'bezig')

    expect((await listScheduledMatches(database.db, season)).map(({ match }) => match.id)).toEqual([without])
    expect((await listScheduledMatches(database.db, season))[0]?.clubSlug).toBe('testdorp-fc')
    expect(await listScheduledMatches(database.db, '2025/26')).toEqual([])
  })

  it('lists a match without a result, with its club, and no match that is still to be played (#1622)', async () => {
    const unknown = await playedMatch({
      goalsAgainst: null,
      goalsFor: null,
      matchDate: '2026-08-22',
      round: 'Speelronde 4',
      status: 'result_unknown',
    })

    await scheduledMatch({ matchDate: '2026-11-21', round: 'Speelronde 13' })

    expect((await listUnrecordedMatches(database.db, season)).map(({ match }) => match.id)).toEqual([unknown])
    expect((await listUnrecordedMatches(database.db, season))[0]?.clubSlug).toBe('testdorp-fc')
    expect(await listUnrecordedMatches(database.db, '2025/26')).toEqual([])
    expect((await listScheduledMatches(database.db, season)).map(({ match }) => match.id)).not.toContain(unknown)
  })

  it('lists every played match without a record, and no other match (#2744)', async () => {
    const without = await playedMatch({ matchDate: '2026-08-08', round: 'Speelronde 1' })
    const withRecord = await playedMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })

    await record(withRecord, 'bezig')
    await scheduledMatch({ matchDate: '2026-11-21', round: 'Speelronde 13' })

    expect((await listUnrecordedMatches(database.db, season)).map(({ match }) => match.id)).toEqual([without])
    expect((await listUnrecordedMatches(database.db, season))[0]?.clubSlug).toBe('testdorp-fc')
  })

  it('gives the goals of a match without a record, with a link only to a player of ours (#2725)', async () => {
    const listed = await playedMatch({
      competition: 'UEFA Cup',
      matchDate: '2006-12-14',
      round: 'Wedstrijd 6',
      season: '2006/07',
    })

    await database.db.insert(matchGoals).values({ matchId: listed, minute: 90, ours: true, sourceName: 'Alves' })

    expect(await listResultGoals(database.db, listed)).toMatchObject([{ minute: 90, slug: null, sourceName: 'Alves' }])

    // A scorer who is linked to a person without a page, such as an opponent, gets no link.
    const [person] = await database.db.insert(persons).values({ name: 'Lekić', slug: 'lekic' }).$returningId()

    await database.db.update(matchGoals).set({ personId: person!.id }).where(eq(matchGoals.matchId, listed))
    expect(await listResultGoals(database.db, listed)).toMatchObject([{ slug: null }])

    // A scorer with the page of a player of ours keeps his link.
    await database.db
      .update(players)
      .set({ personId: person!.id })
      .where(eq(players.id, await player('Alves', 9)))
    expect(await listResultGoals(database.db, listed)).toMatchObject([{ slug: 'lekic' }])

    await record(listed)

    expect(await listUnrecordedMatches(database.db, '2006/07')).toEqual([])
  })

  it('may have a record from its day on, in Dutch time, and only when it is played or scheduled', () => {
    const at = (text: string) => new Date(text)
    const match = { matchDate: '2026-08-08', status: 'scheduled' } as const

    // 8 August 00:30 in the Netherlands is 7 August 22:30 in UTC.
    expect(mayHaveRecord(match, at('2026-08-07T22:30:00Z'))).toBe(true)
    expect(mayHaveRecord(match, at('2026-08-07T21:30:00Z'))).toBe(false)
    expect(mayHaveRecord(match, at('2026-08-20T12:00:00Z'))).toBe(true)
    expect(mayHaveRecord({ ...match, status: 'played' }, at('2020-01-01T00:00:00Z'))).toBe(true)
    expect(mayHaveRecord({ ...match, status: 'postponed' }, at('2026-08-08T12:00:00Z'))).toBe(false)
    expect(mayHaveRecord({ ...match, status: 'cancelled' }, at('2026-08-08T12:00:00Z'))).toBe(false)
  })

  it('is upcoming before its kick-off, live from it, and has no phase when it was played', () => {
    const kickoffAt = new Date('2026-08-08T16:45:00Z')
    const match = { kickoffAt, matchDate: '2026-08-08', status: 'scheduled' } as const

    expect(phaseOf(match, new Date('2026-08-08T16:44:59Z'))).toBe('upcoming')
    expect(phaseOf(match, kickoffAt)).toBe('live')
    expect(phaseOf(match, new Date('2026-08-08T19:00:00Z'))).toBe('live')
    expect(phaseOf({ ...match, status: 'played' }, kickoffAt)).toBeUndefined()
  })

  it('is live on the day of a match without a known kick-off, in Dutch time', () => {
    const match = { kickoffAt: null, matchDate: '2026-08-08', status: 'scheduled' } as const

    expect(phaseOf(match, new Date('2026-08-07T21:59:00Z'))).toBe('upcoming')
    expect(phaseOf(match, new Date('2026-08-07T22:00:00Z'))).toBe('live')
  })

  it('keeps its goals out of the goals the pages count, while the record still has them', async () => {
    const live = await scheduledMatch({ round: 'Live' })
    const played = await playedMatch({ matchDate: '2026-08-15', round: 'Gespeeld' })

    for (const matchId of [live, played]) {
      await record(matchId, 'bezig')
      await database.db.insert(matchGoals).values({ matchId, minute: 10, ours: true, sourceName: 'Luca Oyen' })
    }

    const shown = await listSeasonMatches(database.db, season)

    expect(shown.find((match) => match.round === 'Live')?.goals).toEqual([])
    expect(shown.find((match) => match.round === 'Gespeeld')?.goals).toHaveLength(1)
    expect((await readMatchRecord(database.db, live))?.goals).toHaveLength(1)
  })

  it('is in no read of the goals: not the matches of a club, not all the goals, not the numbers of a player', async () => {
    const live = await scheduledMatch({ round: 'Live' })
    const oyen = await player('Luca Oyen', 9)

    // Even a record that is klaar (which the rules refuse) would not count for a match that
    // is not played.
    await record(live)
    await appearance(live, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    await database.db.insert(matchGoals).values({ matchId: live, minute: 10, ours: true, sourceName: 'Luca Oyen' })

    const [{ clubId }] = (await database.db.select({ clubId: matches.clubId }).from(matches)) as [{ clubId: number }]

    expect((await listClubMatches(database.db, clubId)).flatMap((match) => match.goals)).toEqual([])
    expect((await listAllMatchGoals(database.db)).flatMap((match) => match.goals)).toEqual([])
    expect(await statsOf(season)).toEqual([])
    expect(await findRecordGoalDifferences(database.db, season)).toEqual([])
  })
})

describe('the matches with a record that is klaar', () => {
  it('gives the match with its record, the slug of the opponent and the names of our players', async () => {
    const matchId = await playedMatch()
    const oyen = await player('Luca Oyen', 9)

    await database.db.update(players).set({ searchTerm: 'Oyen' }).where(eq(players.id, oyen))
    await record(matchId)
    await appearance(matchId, { playerId: oyen, shirtNumber: 9, sourceName: 'Luca Oyen' })
    await appearance(matchId, { ours: false, shirtNumber: 1, sourceName: 'Gijs Test' })

    const found = await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season })

    expect(found?.match).toMatchObject({ id: matchId, opponent: 'Testdorp FC', round: 'Speelronde 1' })
    expect(found?.clubSlug).toBe('testdorp-fc')
    expect(found?.stored.appearances.map((row) => row.sourceName)).toEqual(['Luca Oyen', 'Gijs Test'])
    expect([...(found?.names.values() ?? [])]).toEqual([
      {
        familyName: null,
        familyNamePrefix: null,
        givenName: null,
        namesakes: [],
        searchTerm: 'Oyen',
        seasons: [],
        slug: null,
      },
    ])
  })

  it('gives the colour of the opponent from the list, and the choice of the editors first', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    const colourAt = async (clubSlug: string) =>
      (await findRecordedMatch(database.db, { clubSlug, matchDate: '2026-08-08', season }))?.opponentColour

    expect(await colourAt('testdorp-fc')).toBeNull()

    await database.db.update(clubs).set({ slug: 'feyenoord' }).where(eq(clubs.slug, 'testdorp-fc'))

    expect(await colourAt('feyenoord')).toBe('#e30613')

    await database.db.update(clubs).set({ colourChoice: '#00a651' }).where(eq(clubs.slug, 'feyenoord'))

    expect(await colourAt('feyenoord')).toBe('#00a651')

    await database.db.update(clubs).set({ colourChoice: 'none' }).where(eq(clubs.slug, 'feyenoord'))

    expect(await colourAt('feyenoord')).toBeNull()

    // The clubs stay from test to test.
    await database.db.update(clubs).set({ colourChoice: null, slug: 'testdorp-fc' }).where(eq(clubs.slug, 'feyenoord'))
  })

  it('gives the name of the person of an opponent who is linked to one', async () => {
    const matchId = await playedMatch()
    const [person] = await database.db
      .insert(persons)
      .values({ familyName: 'Proef', familyNamePrefix: 'van', givenName: 'Gijs', wikipediaPage: 'Gijs van Proef' })
      .$returningId()

    await record(matchId)
    await appearance(matchId, { ours: false, personId: person!.id, shirtNumber: 1, sourceName: 'Gijs van Proef' })
    await appearance(matchId, { ours: false, shirtNumber: 2, sourceName: 'Anna Test' })

    const found = await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season })

    expect([...(found?.opponentPersons.entries() ?? [])]).toEqual([
      [
        found?.stored.appearances[0]?.id,
        { familyName: 'Proef', familyNamePrefix: 'van', givenName: 'Gijs', slug: null },
      ],
    ])
  })

  it('gives the slug of an opponent only when he has a page as a player of ours', async () => {
    const matchId = await playedMatch()
    const opponent = async (givenName: string, shirtNumber: number, squad?: { inSquad: boolean }) => {
      const [person] = await database.db
        .insert(persons)
        .values({
          familyName: 'Proef',
          givenName,
          slug: `${givenName.toLowerCase()}-proef`,
          wikipediaPage: `${givenName} Proef`,
        })
        .$returningId()

      if (squad !== undefined) {
        await database.db.insert(players).values({
          inSquad: squad.inSquad,
          personId: person!.id,
          searchTerm: 'Proef',
          season,
          sourceName: `${givenName} Proef`,
        })
      }

      await appearance(matchId, { ours: false, personId: person!.id, shirtNumber, sourceName: `${givenName} Proef` })
    }

    await record(matchId)
    // In our squad without playing; out of it with nothing of the season; never ours.
    await opponent('Bram', 1, { inSquad: true })
    await opponent('Cas', 2, { inSquad: false })
    await opponent('Daan', 3)

    const found = await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season })

    expect(found?.stored.appearances.map((row) => found.opponentPersons.get(row.id)?.slug)).toEqual([
      'bram-proef',
      null,
      null,
    ])
  })

  it('gives the slug of a scorer without a line-up row who has a page, and of no other scorer', async () => {
    const matchId = await playedMatch()
    const scorer = async (givenName: string, minute: number, inSquad?: boolean) => {
      const [person] = await database.db
        .insert(persons)
        .values({
          familyName: 'Proef',
          givenName,
          slug: `${givenName.toLowerCase()}-proef`,
          wikipediaPage: `${givenName} Proef`,
        })
        .$returningId()

      if (inSquad !== undefined) {
        await database.db.insert(players).values({
          inSquad,
          personId: person!.id,
          searchTerm: 'Proef',
          season,
          sourceName: `${givenName} Proef`,
        })
      }

      const [goal] = await database.db
        .insert(matchGoals)
        .values({ matchId, minute, ours: false, personId: person!.id, sourceName: `${givenName} Proef` })
        .$returningId()

      return goal!.id
    }

    await record(matchId)

    const ours = await scorer('Eli', 10, true)

    await scorer('Fos', 20, false)
    await scorer('Hidde', 30)

    const found = await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season })

    expect([...(found?.scorerSlugs.entries() ?? [])]).toEqual([[ours, 'eli-proef']])
  })

  it('gives the other persons with the same surname, each with their seasons', async () => {
    const matchId = await playedMatch()
    const made = async (givenName: string, familyName: string, seasons: string[]) => {
      const [person] = await database.db
        .insert(persons)
        .values({
          familyName,
          givenName,
          name: `${givenName} ${familyName}`,
          wikipediaPage: `${givenName} ${familyName}`,
        })
        .$returningId()
      const ids: number[] = []

      for (const when of seasons) {
        const [row] = await database.db
          .insert(players)
          .values({
            personId: person!.id,
            searchTerm: familyName,
            season: when,
            sourceName: `${givenName} ${familyName}`,
          })
          .$returningId()

        ids.push(row!.id)
      }

      return ids[0]!
    }
    const first = await made('Jeroen', 'Proef', ['2004/05', '2005/06'])

    await made('Henrico', 'Proef', ['2006/07'])
    await made('Anna', 'Anders', ['2005/06'])
    await record(matchId)
    await appearance(matchId, { playerId: first, shirtNumber: 4, sourceName: 'Jeroen Proef' })

    const found = await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season })
    const [named] = [...(found?.names.values() ?? [])]

    expect(named?.seasons.toSorted()).toEqual(['2004/05', '2005/06'])
    expect(named?.namesakes).toEqual([{ givenName: 'Henrico', seasons: ['2006/07'] }])
  })

  it('finds a match by its season, its day and its opponent, and nothing else', async () => {
    const matchId = await playedMatch()

    await record(matchId)

    const find = (values: { clubSlug?: string; matchDate?: string; season?: string }) =>
      findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-08', season, ...values })

    expect(await find({})).toBeDefined()
    expect(await find({ clubSlug: 'andere-club' })).toBeUndefined()
    expect(await find({ matchDate: '2026-08-09' })).toBeUndefined()
    expect(await find({ season: '2025/26' })).toBeUndefined()
  })

  it('leaves out a match without a record and one that is called off, and has one that is bezig with its status', async () => {
    const none = await playedMatch({ round: 'Speelronde 1' })
    const bezig = await playedMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })
    const klaar = await playedMatch({ matchDate: '2026-08-22', round: 'Speelronde 3' })
    const postponed = await playedMatch({
      goalsAgainst: null,
      goalsFor: null,
      matchDate: '2026-08-29',
      round: 'Speelronde 4',
      status: 'postponed',
    })

    await record(bezig, 'bezig')
    await record(klaar)
    await record(postponed)

    const list = await listRecordedMatches(database.db, season)

    expect(list.map((row) => [row.match.id, row.stored.record.status])).toEqual([
      [bezig, 'bezig'],
      [klaar, 'klaar'],
    ])
    expect(none).toBeDefined()
    expect(
      (await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-15', season }))?.stored
        .record.status,
    ).toBe('bezig')
    expect(await findRecordedMatch(database.db, { clubSlug: 'testdorp-fc', matchDate: '2026-08-01', season })).toBe(
      undefined,
    )
  })

  it('gives the matches of a season in the order they were played, and no other season', async () => {
    const second = await playedMatch({ matchDate: '2026-08-15', round: 'Speelronde 2' })
    const first = await playedMatch({ matchDate: '2026-08-08', round: 'Speelronde 1' })
    const other = await playedMatch({ matchDate: '2025-08-15', round: 'Speelronde 1', season: '2025/26' })

    for (const id of [second, first, other]) {
      await record(id)
    }

    expect((await listRecordedMatches(database.db, season)).map((row) => row.match.id)).toEqual([first, second])
  })
})
