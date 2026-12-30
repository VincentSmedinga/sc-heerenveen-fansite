import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { readPlayerRecordStats } from '@fansite/db/match-records'
import { saveOpponentChoice } from '@fansite/db/opponent-choices'
import {
  adminUsers,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchSubstitutions,
  persons,
  personSpellings,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { runMatchRecordsImport } from './import-match-records.ts'

// Every name, id and number here is made up: the data of TheStatsAPI is never in the
// repository.

let database: TestDatabase
let folder: string
let lines: string[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM opponent_person_choices')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.pool.query('DELETE FROM admin_users')
  await database.pool.query('DELETE FROM standings')
  await database.pool.query('DELETE FROM league_results')
  folder = await mkdtemp(path.join(os.tmpdir(), 'match-records-'))
  lines = []
})

afterEach(async () => {
  await rm(folder, { force: true, recursive: true })
})

const season = '2025/26'

const words = ['aap', 'bes', 'cas', 'dik', 'eef', 'fok', 'gijs', 'hup', 'ivo', 'jan', 'kor', 'lex', 'mik', 'nol']
const title = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`
const ourName = (index: number) => `${title(words[index]!)} Fries`
const theirName = (index: number) => `${title(words[index]!)} Gast`
const ourId = (index: number) => `us${index}`
const theirId = (index: number) => `them${index}`

type Event = { extra_time?: number; minute: number; player: string; team: 'them' | 'us'; type: string }

type Files = {
  assists?: Record<string, number>
  date?: string
  events?: Event[]
  formation?: null | string
  id?: string
  ourNames?: Record<number, string>
  score?: { after_extra_time?: { away: number; home: number }; away: number; home: number }
  /** The season of the list the match is in, as in the name of the file: `2022-23`. */
  season?: string
  /** The pairs of the statistics: who went off for whom. */
  subs?: { comer: string; goer: string }[]
}

type LineupFile = {
  home: { starting_xi: { id: string; name: string }[]; substitutes: { id: string; name: string }[] }
}

type RunOptions = Parameters<typeof runMatchRecordsImport>[1]

/** A match of the files: eleven starters and three on the bench for each side. */
function filesOf({
  assists = { [ourId(1)]: 1 },
  date = '2025-08-09T18:00:00.000Z',
  events = [
    { minute: 12, player: ourId(9), team: 'us', type: 'goal' },
    { minute: 20, player: ourId(2), team: 'us', type: 'yellow_card' },
    { minute: 30, player: theirId(3), team: 'them', type: 'penalty_missed' },
    { minute: 40, player: theirId(4), team: 'them', type: 'penalty_saved' },
    { extra_time: 2, minute: 45, player: theirId(2), team: 'them', type: 'red_card' },
    { minute: 60, player: ourId(11), team: 'us', type: 'substitution' },
  ],
  formation = '4-3-3',
  id = 'mt_made_up',
  ourNames = {},
  score = { away: 0, home: 1 },
  season: listSeason = '2025-26',
  subs = [{ comer: ourId(11), goer: ourId(8) }],
}: Files = {}) {
  const sheet = (teamId: string, idOf: (n: number) => string, nameOf: (n: number) => string) => ({
    formation,
    id: teamId,
    starting_xi: Array.from({ length: 11 }, (_, n) => ({ id: idOf(n), jersey_number: 99, name: nameOf(n) })),
    substitutes: [11, 12, 13].map((n) => ({ id: idOf(n), name: nameOf(n) })),
  })
  const home = sheet('us', ourId, (n) => ourNames[n] ?? ourName(n))
  const away = sheet('them', theirId, theirName)
  const ids = [...home.starting_xi, ...home.substitutes, ...away.starting_xi, ...away.substitutes].map((one) => one.id)

  return {
    [`${id}-lineups.json`]: { data: { away, home } },
    [`${id}-player-stats.json`]: {
      data: ids.map((player) => ({
        general: {
          player_subbed_off: subs.find((sub) => sub.comer === player)?.goer ?? null,
          player_subbed_on: subs.find((sub) => sub.goer === player)?.comer ?? null,
        },
        passing: { assists: assists[player] ?? 0 },
        player_id: player,
      })),
    },
    [`${id}-timeline.json`]: {
      data: {
        events: events.map(({ player, team, ...event }) => ({
          ...event,
          player: { id: player },
          team: { id: team },
        })),
      },
    },
    listed: {
      away_team: { name: 'Testdorp FC' },
      home_team: { name: 'SC Heerenveen' },
      id,
      score,
      utc_date: date,
    },
    listSeason,
  }
}

/** Writes the files of the matches, with a list for each season. */
async function writeFiles(...all: ReturnType<typeof filesOf>[]) {
  for (const one of all) {
    for (const [name, content] of Object.entries(one).filter(([name]) => name !== 'listed' && name !== 'listSeason')) {
      await writeFile(path.join(folder, name), JSON.stringify(content))
    }
  }

  for (const listSeason of new Set(all.map((one) => one.listSeason))) {
    await writeFile(
      path.join(folder, `matches-${listSeason}.json`),
      JSON.stringify({ data: all.filter((one) => one.listSeason === listSeason).map((one) => one.listed) }),
    )
  }

  await writeFile(path.join(folder, 'cup-matches-2025-26.json'), JSON.stringify({ data: [] }))
}

const run = (options: RunOptions = {}) =>
  runMatchRecordsImport(database.url, {
    env: { THESTATSAPI_FOLDER: folder },
    write: (line) => lines.push(line),
    ...options,
  })

async function addSquad(numbers: (n: number) => null | number = (n) => n + 1, squadSeason = season) {
  for (let n = 0; n < words.length; n += 1) {
    await database.db.insert(players).values({
      searchTerm: ourName(n),
      season: squadSeason,
      shirtNumber: numbers(n),
      source: 'selectie',
      sourceName: ourName(n),
    })
  }
}

/** A played home match against Testdorp FC with its goals, and its id. */
async function playedMatch(
  goals: { minute: number; name: string; ours?: boolean }[] = [{ minute: 12, name: 'Jan Fries' }],
  values: { day?: string; goalsAgainst?: number; goalsFor?: number; matchSeason?: string; round?: string } = {},
) {
  const { day = '2025-08-09', goalsAgainst = 0, goalsFor = 1, matchSeason = season, round = 'Speelronde 1' } = values
  const [row] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst,
      goalsFor,
      home: true,
      kickoffAt: new Date(`${day}T18:00:00Z`),
      matchDate: day,
      opponent: 'Testdorp FC',
      round,
      season: matchSeason,
      status: 'played',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  for (const { minute, name, ours = true } of goals) {
    await database.db.insert(matchGoals).values({ matchId: inserted!.id, minute, ours, sourceName: name })
  }

  return inserted!.id
}

const recordOf = async (matchId: number) =>
  (await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId)))[0]

const appearancesOf = (matchId: number) =>
  database.db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.id))

const goalsOf = (matchId: number) =>
  database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)).orderBy(asc(matchGoals.id))

const count = async () => (await database.db.select().from(matchRecords)).length

describe('the import of the match records of TheStatsAPI (#2174)', () => {
  it('does nothing without a folder, and says so', async () => {
    expect(await run({ env: {} })).toBe(0)
    expect(lines).toEqual(['Match records: THESTATSAPI_FOLDER is not set, so nothing was done.'])
  })

  it('refuses a folder that is not an absolute path', async () => {
    expect(await run({ env: { THESTATSAPI_FOLDER: 'files' } })).toBe(1)
    expect(lines.join()).toContain('THESTATSAPI_FOLDER: must be an absolute path')
  })

  it('writes the record with the players, the events and the links to the goals', async () => {
    await addSquad()
    const matchId = await playedMatch()

    await writeFiles(filesOf())

    expect(await run()).toBe(0)
    expect(lines.at(-1)).toBe(
      'Match records: 1 linked, 1 written, 0 unchanged, 0 skipped, 1 klaar, 0 bezig, 0 not in the files.',
    )
    expect(await recordOf(matchId)).toMatchObject({
      formationOpponent: '4-3-3',
      formationOurs: '4-3-3',
      opponentComplete: true,
      savedBy: null,
      source: 'TheStatsAPI',
      status: 'klaar',
    })

    const rows = await appearancesOf(matchId)
    const nameOf = new Map(rows.map((row) => [row.id, row.sourceName]))

    expect(rows.map((row) => row.sourceName)).toEqual([
      ...Array.from({ length: 14 }, (_, n) => ourName(n)),
      ...Array.from({ length: 14 }, (_, n) => theirName(n)),
    ])
    expect(rows.filter((row) => row.ours).map((row) => row.shirtNumber)).toEqual(
      Array.from({ length: 14 }, (_, n) => n + 1),
    )
    expect(rows.filter((row) => row.ours).every((row) => row.playerId !== null)).toBe(true)
    expect(rows.filter((row) => !row.ours).every((row) => row.shirtNumber === null && row.playerId === null)).toBe(true)
    expect(rows.every((row) => !row.captain)).toBe(true)
    expect(rows.filter((row) => row.starter)).toHaveLength(22)

    const [substitution] = await database.db.select().from(matchSubstitutions)

    expect([substitution!.minute, nameOf.get(substitution!.appearanceInId)]).toEqual([60, ourName(11)])
    expect(nameOf.get(substitution!.appearanceOutId)).toBe(ourName(8))
    expect(
      (await database.db.select().from(matchCards).orderBy(asc(matchCards.minute))).map((card) => [
        card.kind,
        card.minute,
        card.stoppageMinutes,
      ]),
    ).toEqual([
      ['geel', 20, null],
      ['rood', 45, 2],
    ])
    expect(
      (await database.db.select().from(matchIncidents).orderBy(asc(matchIncidents.minute))).map((one) => [
        one.kind,
        nameOf.get(one.appearanceId),
      ]),
    ).toEqual([
      ['strafschop-gemist', theirName(3)],
      ['strafschop-gestopt', theirName(4)],
    ])

    const [goal] = await goalsOf(matchId)

    expect([nameOf.get(goal!.appearanceId!), nameOf.get(goal!.assistAppearanceId!)]).toEqual([ourName(9), ourName(1)])
    expect((await database.db.select().from(matches))[0]!.dataSource).toBe('wikipedia')
  })

  it('says in the log which player of the opponent got a person without a middle name (#2204)', async () => {
    await addSquad()
    await playedMatch()
    await writeFiles(filesOf())
    await database.db.insert(persons).values({ familyNamePrefix: 'van', name: 'Aap van Gast' })
    await database.db.insert(persons).values({ name: 'Bes Jan Gast' })

    expect(await run()).toBe(0)
    expect(lines.filter((line) => line.startsWith("Opponents' players"))).toEqual([
      "Opponents' players: 'Bes Gast' of Testdorp FC got the person 'Bes Jan Gast' through a name without a middle name.",
    ])
  })

  it('gives a choice of the editors again when it writes the record again (#2356)', async () => {
    await addSquad()
    const matchId = await playedMatch()

    await writeFiles(filesOf())
    await database.db.insert(persons).values({ name: 'Bes Gast' })
    const [chosen] = await database.db.insert(persons).values({ name: 'Iemand Anders' }).$returningId()
    await run()

    const clubId = (await database.db.select().from(matches))[0]!.clubId
    const theirs = async () => (await appearancesOf(matchId)).find((row) => row.sourceName === 'Bes Gast')

    await saveOpponentChoice(database.db, { clubId, name: 'Bes Gast', personId: chosen!.id, userId: null })
    await writeFiles(filesOf({ formation: '4-4-2' }))
    await run()

    expect(lines.at(-1)).toContain('1 written')
    expect((await theirs())?.personId).toBe(chosen!.id)

    await saveOpponentChoice(database.db, { clubId, name: 'Bes Gast', personId: null, userId: null })
    await writeFiles(filesOf({ formation: '4-3-3' }))
    await run()

    expect((await theirs())?.personId).toBeNull()
  })

  it('counts its record in the numbers of the players', async () => {
    await addSquad()
    await playedMatch()
    await writeFiles(filesOf())
    await run()

    const stats = await readPlayerRecordStats(database.db, season)

    expect(stats.find((one) => one.name === ourName(8))?.minutes).toBe(60)
    expect(stats.find((one) => one.name === ourName(11))?.minutes).toBe(30)
    expect(stats.find((one) => one.name === ourName(9))?.goals).toBe(1)
  })

  it('writes nothing in a dry run', async () => {
    await addSquad()
    await playedMatch()
    await writeFiles(filesOf())

    expect(await run({ dryRun: true })).toBe(0)
    expect(lines.at(-1)).toMatch(/^Dry run, nothing is written\. Match records: 1 linked, 1 written/u)
    expect(await count()).toBe(0)
  })

  it('changes nothing in a second run, and replaces its own record when the files differ', async () => {
    await addSquad()
    const matchId = await playedMatch()

    await writeFiles(filesOf())
    await run()

    const before = await appearancesOf(matchId)

    await run()

    expect(lines.at(-1)).toContain('0 written, 1 unchanged')
    expect(await appearancesOf(matchId)).toEqual(before)

    await writeFiles(filesOf({ formation: '4-4-2' }))
    await run()

    expect(lines.at(-1)).toContain('1 written, 0 unchanged')
    expect((await recordOf(matchId))?.formationOurs).toBe('4-4-2')
    expect((await goalsOf(matchId))[0]!.appearanceId).not.toBeNull()
  })

  it('leaves the record of the editors, and one of another source, as it is', async () => {
    await addSquad()
    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.org', role: 'owner' })
      .$returningId()
    const saved = await playedMatch()
    const other = await playedMatch([], { day: '2025-08-16', goalsFor: 0, round: 'Speelronde 2' })

    await database.db.insert(matchRecords).values([
      { matchId: saved, savedBy: user!.id, source: 'TheStatsAPI', status: 'bezig' },
      { matchId: other, source: null, status: 'bezig' },
    ])
    await writeFiles(
      filesOf(),
      filesOf({ date: '2025-08-16T18:00:00.000Z', events: [], id: 'mt_two', score: { away: 0, home: 0 }, subs: [] }),
    )
    await run()

    expect(lines.at(-1)).toContain('2 linked, 0 written, 0 unchanged, 2 skipped')
    expect(await appearancesOf(saved)).toEqual([])
    expect((await recordOf(other))?.source).toBeNull()
  })

  it('skips a match without a row, with another result or without its three files', async () => {
    await addSquad()
    await playedMatch()
    const incomplete = filesOf({ date: '2025-08-23T18:00:00.000Z', id: 'mt_three' })

    await playedMatch([], { day: '2025-08-23', round: 'Speelronde 3' })
    await writeFiles(
      filesOf({ score: { away: 2, home: 1 } }),
      filesOf({ date: '2025-08-16T18:00:00.000Z', id: 'mt_two' }),
      incomplete,
    )
    await rm(path.join(folder, 'mt_three-lineups.json'))

    expect(await run()).toBe(0)
    expect(lines).toEqual([
      'skipped 2025-08-09 Testdorp FC: the result differs from ours',
      'skipped 2025-08-16 Testdorp FC: it is not in the database',
      'skipped 2025-08-23 Testdorp FC: it does not have all three files',
      'Match records: 0 linked, 0 written, 0 unchanged, 3 skipped, 0 klaar, 0 bezig, 0 not in the files.',
    ])
  })

  it('names a played match of ours that the files lack, on date, and counts it (#2357)', async () => {
    await addSquad()
    // One found, one with another result, three missing (one with a record) and one not played.
    await playedMatch()
    await playedMatch([], { day: '2025-08-16', goalsFor: 3, round: 'Speelronde 2' })
    await playedMatch([], { day: '2025-09-20', round: 'Speelronde 6' })
    await playedMatch([], { day: '2025-08-30', round: 'Speelronde 4' })
    const withRecord = await playedMatch([], { day: '2025-09-06', round: 'Speelronde 5' })
    const [future] = await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        home: true,
        kickoffAt: new Date('2099-05-10T18:00:00Z'),
        matchDate: '2099-05-10',
        opponent: 'Testdorp FC',
        round: 'Speelronde 34',
        season,
        status: 'scheduled',
      },
    ])

    await database.db.insert(matches).values(future!)
    await database.db.insert(matchRecords).values({ matchId: withRecord, source: null, status: 'klaar' })
    await writeFiles(
      filesOf(),
      filesOf({ date: '2025-08-16T18:00:00.000Z', id: 'mt_two', score: { away: 0, home: 0 } }),
    )

    expect(await run()).toBe(0)

    const wanted = [
      'no match in the files: 2025-08-30 Testdorp FC',
      'no match in the files: 2025-09-06 Testdorp FC',
      'no match in the files: 2025-09-20 Testdorp FC',
    ]

    expect(lines.filter((line) => line.startsWith('no match'))).toEqual(wanted)
    expect(lines).toContain('skipped 2025-08-16 Testdorp FC: the result differs from ours')
    expect(lines.at(-1)).toContain('3 not in the files.')

    // A dry run on the database as it was gives the same lines.
    const real = [...lines]

    await database.pool.query('DELETE FROM match_records')
    lines = []
    await run({ dryRun: true })
    expect(lines.slice(0, -1)).toEqual(real.slice(0, -1))
    expect(lines.at(-1)).toBe(`Dry run, nothing is written. ${real.at(-1)}`)
  })

  it('takes the day a stopped match began', async () => {
    await addSquad()
    const matchId = await playedMatch([{ minute: 12, name: 'Jan Fries' }], { day: '2025-08-08' })

    await writeFiles(filesOf())
    await run({ stoppedMatches: { '2025-08-09 Testdorp FC': '2025-08-08' } })

    expect((await recordOf(matchId))?.status).toBe('klaar')
  })

  it('fits a goal whose name has an initial to the player with that initial only', async () => {
    await addSquad()
    const matchId = await playedMatch([{ minute: 12, name: 'J. Fries' }])

    await writeFiles(filesOf())
    await run()

    expect((await goalsOf(matchId))[0]!.appearanceId).not.toBeNull()

    await database.db.delete(matchRecords)
    await database.db.update(matchGoals).set({ sourceName: 'K. Fries' })
    await run()

    expect((await goalsOf(matchId))[0]!.appearanceId).toBeNull()
  })

  it('stops at a file that does not fit, names it and writes nothing', async () => {
    await addSquad()
    await playedMatch()
    await writeFiles(filesOf())
    await writeFile(path.join(folder, 'mt_made_up-timeline.json'), JSON.stringify({ data: {} }))

    expect(await run()).toBe(1)
    expect(lines.join()).toContain('mt_made_up-timeline.json does not fit')
    expect(await count()).toBe(0)
  })

  it('stops at a name of ours that is not in the squad, and writes nothing for any match', async () => {
    await addSquad()
    await playedMatch()
    await playedMatch([{ minute: 12, name: 'Jan Fries' }], { day: '2025-08-16', round: 'Speelronde 2' })
    await writeFiles(
      filesOf(),
      filesOf({ date: '2025-08-16T18:00:00.000Z', id: 'mt_two', ourNames: { 5: 'Wie Onbekend' } }),
    )

    expect(await run()).toBe(1)
    expect(lines.join()).toContain("'Wie Onbekend' in 2025-08-16 Testdorp FC")
    expect(await count()).toBe(0)
  })

  it('finds a player of ours by another spelling, without accents too', async () => {
    await addSquad()
    const matchId = await playedMatch()

    await writeFiles(filesOf({ ourNames: { 5: 'Fokke Fries', 6: 'Gíjs Fries' } }))

    expect(await run({ aliases: { 'Fokke Fries': ourName(5) } })).toBe(0)
    expect((await appearancesOf(matchId)).slice(5, 7).map((row) => row.sourceName)).toEqual([ourName(5), ourName(6)])
  })

  it('keeps a player of ours in a record when the spelling that found him is gone (#2398)', async () => {
    await addSquad()
    const matchId = await playedMatch()
    const [player] = await database.db
      .select()
      .from(players)
      .where(eq(players.sourceName, ourName(5)))
    const [added] = await database.db
      .insert(persons)
      .values({ name: ourName(5) })
      .$returningId()

    await database.db.update(players).set({ personId: added!.id }).where(eq(players.id, player!.id))
    await database.db
      .insert(personSpellings)
      .values({ name: 'Fokke Fries', nameKey: 'fokke fries', personId: added!.id })
    await writeFiles(filesOf({ ourNames: { 5: 'Fokke Fries' } }))
    expect(await run()).toBe(0)

    await database.db.update(personSpellings).set({ removedAt: new Date() })
    await writeFiles(filesOf({ formation: '4-4-2', ourNames: { 5: 'Fokke Fries' } }))

    expect(await run()).toBe(0)
    expect((await appearancesOf(matchId))[5]?.playerId).toBe(player!.id)
  })

  it('finds a player of ours by a spelling that moved to their profile, in a record that is there (#2398)', async () => {
    await addSquad()
    const matchId = await playedMatch()
    const [player] = await database.db
      .select()
      .from(players)
      .where(eq(players.sourceName, ourName(5)))
    const [added] = await database.db
      .insert(persons)
      .values({ name: ourName(5) })
      .$returningId()
    const [former] = await database.db.insert(persons).values({ name: 'Iemand Anders' }).$returningId()

    await database.db.update(players).set({ personId: added!.id }).where(eq(players.id, player!.id))
    await writeFiles(filesOf())
    expect(await run()).toBe(0)

    await database.db.insert(personSpellings).values([
      { name: 'Fokke Fries', nameKey: 'fokke fries', personId: former!.id, removedAt: new Date() },
      { name: 'Fokke Fries', nameKey: 'fokke fries', personId: added!.id },
    ])
    await writeFiles(filesOf({ formation: '4-4-2', ourNames: { 5: 'Fokke Fries' } }))

    expect(await run()).toBe(0)
    expect((await appearancesOf(matchId))[5]?.playerId).toBe(player!.id)
  })

  it('takes the previous shirt number before the day a number changed, and never one twice', async () => {
    await addSquad((n) => (n === 1 ? 1 : n + 1))
    await database.db
      .update(players)
      .set({ previousShirtNumber: 40, shirtNumberFrom: '2026-01-01' })
      .where(eq(players.sourceName, ourName(3)))
    const matchId = await playedMatch()

    await writeFiles(filesOf())
    await run()

    const rows = await appearancesOf(matchId)

    expect(rows.slice(0, 4).map((row) => row.shirtNumber)).toEqual([1, null, 3, 40])
    expect((await recordOf(matchId))?.status).toBe('bezig')
  })

  it('leaves a substitution out when the two files do not agree, and keeps the record bezig', async () => {
    await addSquad()
    const matchId = await playedMatch()

    await writeFiles(filesOf({ subs: [] }))
    await run()

    expect(await database.db.select().from(matchSubstitutions)).toEqual([])
    expect((await recordOf(matchId))?.status).toBe('bezig')
    expect(lines.join('\n')).toContain('the two files do not agree on who went off')
  })

  it('leaves a goal that does not fit without a player, and keeps the record bezig', async () => {
    await addSquad()
    const matchId = await playedMatch([{ minute: 16, name: 'Jan Fries' }])

    await writeFiles(filesOf())
    await run()

    expect((await goalsOf(matchId))[0]).toMatchObject({ appearanceId: null, assistAppearanceId: null })
    expect((await recordOf(matchId))?.status).toBe('bezig')
    expect(lines).toContain('2025-08-09 Testdorp FC: the goal of Jan Fries in minute 16 does not fit the files')
  })

  it('leaves the assists empty when the team scored twice', async () => {
    await addSquad()
    const matchId = await playedMatch(
      [
        { minute: 12, name: 'Jan Fries' },
        { minute: 50, name: 'Kor Fries' },
      ],
      { goalsFor: 2 },
    )

    await writeFiles(
      filesOf({
        events: [
          { minute: 12, player: ourId(9), team: 'us', type: 'goal' },
          { minute: 50, player: ourId(10), team: 'us', type: 'penalty_scored' },
        ],
        score: { away: 0, home: 2 },
        subs: [],
      }),
    )
    await run()

    const goals = await goalsOf(matchId)

    expect(goals.every((goal) => goal.appearanceId !== null && goal.assistAppearanceId === null)).toBe(true)
    expect((await recordOf(matchId))?.status).toBe('klaar')
  })

  describe('the seasons from 2020/21 (#2338)', () => {
    const early = '2022/23'
    const earlyFiles = (options: Files = {}) =>
      filesOf({ date: '2022-11-13T14:30:00.000Z', id: 'mt_early', season: '2022-23', ...options })
    const earlyMatch = (goals?: Parameters<typeof playedMatch>[0], values: Parameters<typeof playedMatch>[1] = {}) =>
      playedMatch(goals, { day: '2022-11-13', matchSeason: early, ...values })

    it('reads the list of each season in the folder, and a match with extra time by its final score', async () => {
      await addSquad(undefined, early)
      const matchId = await earlyMatch([{ minute: 12, name: 'Jan Fries' }])

      // The list gives the result after 90 minutes; ours has the goals of the extra time too.
      await database.db.update(matches).set({ competition: 'KNVB Beker', extraTime: true })
      await writeFiles(earlyFiles({ score: { after_extra_time: { away: 0, home: 1 }, away: 0, home: 0 } }))

      expect(await run()).toBe(0)
      expect(lines.at(-1)).toBe(
        'Match records: 1 linked, 1 written, 0 unchanged, 0 skipped, 1 klaar, 0 bezig, 0 not in the files.',
      )
      expect((await recordOf(matchId))?.status).toBe('klaar')
    })

    it('stops at a folder without a list', async () => {
      expect(await run()).toBe(1)
      expect(lines.join()).toContain('There is no list of matches in the folder')
    })

    it('counts the minutes of a match of 2022/23 in the numbers of the players', async () => {
      await addSquad(undefined, early)
      await earlyMatch()
      await writeFiles(earlyFiles())
      await run()

      const stats = await readPlayerRecordStats(database.db, early)

      expect(stats.find((one) => one.name === ourName(8))?.minutes).toBe(60)
      expect(stats.find((one) => one.name === ourName(9))?.goals).toBe(1)
    })

    it('finds a player by the name of his person, then by the list of spellings', async () => {
      await addSquad(undefined, early)
      const [person] = await database.db.insert(persons).values({ name: 'Fokke Aliasnaam' }).$returningId()

      await database.db
        .update(players)
        .set({ personId: person!.id })
        .where(eq(players.sourceName, ourName(5)))
      const matchId = await earlyMatch()

      await writeFiles(earlyFiles({ ourNames: { 5: 'Fokke Aliasnaam', 6: 'Gijs Spelling' } }))

      expect(await run({ aliases: { 'Gijs Spelling': ourName(6) } })).toBe(0)
      expect((await appearancesOf(matchId)).slice(5, 7).map((row) => row.sourceName)).toEqual([ourName(5), ourName(6)])
      expect(await database.db.select().from(players).where(eq(players.source, 'wedstrijdgegevens'))).toEqual([])
    })

    it('creates a player that the squad lacks, and links the one person with his name', async () => {
      await addSquad(undefined, early)
      const [person] = await database.db.insert(persons).values({ name: 'Wim Nieuw' }).$returningId()

      await database.db.insert(persons).values([{ name: 'Dubbel Naam' }, { name: 'Dubbel Naam' }])
      await database.db.insert(players).values({
        personId: person!.id,
        searchTerm: 'Wim Nieuw',
        season: '2021/22',
        source: 'selectie',
        sourceName: 'Wim Nieuw',
      })
      const matchId = await earlyMatch()

      await writeFiles(earlyFiles({ ourNames: { 5: 'Wim Nieuw', 6: 'Dubbel Naam', 7: 'Zonder Persoon' } }))

      expect(await run()).toBe(0)
      expect(lines).toContain('created the player Wim Nieuw in 2022/23, with the person of that name')
      expect(lines).toContain('created the player Dubbel Naam in 2022/23, without a person, 2 persons have that name')
      expect(lines).toContain('created the player Zonder Persoon in 2022/23, without a person')

      const created = await database.db.select().from(players).where(eq(players.season, early))
      const wim = created.find((one) => one.sourceName === 'Wim Nieuw')!

      expect(created.filter((one) => one.source === 'wedstrijdgegevens')).toHaveLength(3)
      expect(wim).toMatchObject({
        personId: person!.id,
        shirtNumber: null,
        source: 'wedstrijdgegevens',
        wikipediaPage: null,
      })
      expect(created.find((one) => one.sourceName === 'Dubbel Naam')?.personId).toBeNull()
      expect((await appearancesOf(matchId)).filter((row) => row.ours && row.playerId === null)).toEqual([])

      // A second run finds them and creates nobody.
      lines.length = 0
      await run()
      expect(lines.filter((line) => line.startsWith('created'))).toEqual([])
      expect(await database.db.select().from(players).where(eq(players.season, early))).toHaveLength(created.length)
    })

    it('names a player that gets a person as the person is called', async () => {
      await addSquad(undefined, early)
      const [person] = await database.db.insert(persons).values({ name: 'Mitchell van Bergen' }).$returningId()
      const matchId = await earlyMatch()

      await writeFiles(earlyFiles({ ourNames: { 5: 'Mitchell Van Bergen', 6: 'Zonder Persoon' } }))

      expect(await run()).toBe(0)
      expect(lines).toContain('created the player Mitchell van Bergen in 2022/23, with the person of that name')

      const created = await database.db.select().from(players).where(eq(players.source, 'wedstrijdgegevens'))

      expect(created.map((one) => one.sourceName).toSorted()).toEqual(['Mitchell van Bergen', 'Zonder Persoon'])
      expect(created.find((one) => one.personId === person!.id)?.sourceName).toBe('Mitchell van Bergen')
      expect((await appearancesOf(matchId))[5]!.sourceName).toBe('Mitchell van Bergen')

      // A second run finds him by the spelling of the files and creates nobody.
      lines.length = 0
      await run()
      expect(lines.filter((line) => line.startsWith('created'))).toEqual([])
    })

    it('creates no player in a dry run', async () => {
      await addSquad(undefined, early)
      await earlyMatch()
      await writeFiles(earlyFiles({ ourNames: { 5: 'Zonder Persoon' } }))
      await run({ dryRun: true })

      expect(await database.db.select().from(players).where(eq(players.source, 'wedstrijdgegevens'))).toEqual([])
    })

    it('takes a goal that is up to three minutes off, and leaves a farther one and another scorer', async () => {
      await addSquad(undefined, early)
      const close = await earlyMatch([{ minute: 14, name: 'Jan Fries' }])

      await writeFiles(earlyFiles())
      await run()
      expect((await goalsOf(close))[0]!.appearanceId).not.toBeNull()
      expect((await recordOf(close))?.status).toBe('klaar')
      // The minute stays the one of Wikipedia.
      expect((await goalsOf(close))[0]!.minute).toBe(14)

      await database.db.delete(matchRecords)
      await database.db.update(matchGoals).set({ minute: 16 })
      lines.length = 0
      await run()
      expect((await goalsOf(close))[0]!.appearanceId).toBeNull()
      expect((await recordOf(close))?.status).toBe('bezig')
      expect(lines).toContain('2022-11-13 Testdorp FC: the goal of Jan Fries in minute 16 does not fit the files')

      await database.db.delete(matchRecords)
      await database.db.update(matchGoals).set({ minute: 12, sourceName: 'Kor Fries' })
      await run()
      expect((await goalsOf(close))[0]!.appearanceId).toBeNull()
    })

    it('fits a goal by a name with a middle name or Icelandic letters left out', async () => {
      await addSquad(undefined, early)
      const matchId = await earlyMatch(
        [
          { minute: 12, name: 'Thor Fries' },
          { minute: 30, name: 'Bes Jan Gast', ours: false },
        ],
        { goalsAgainst: 1, goalsFor: 1 },
      )

      await writeFiles(
        earlyFiles({
          events: [
            { minute: 12, player: ourId(9), team: 'us', type: 'goal' },
            { minute: 30, player: theirId(1), team: 'them', type: 'goal' },
          ],
          ourNames: { 9: 'Þor Fries' },
          score: { away: 1, home: 1 },
          subs: [],
        }),
      )
      await run({ aliases: { 'Þor Fries': ourName(9) } })

      expect((await goalsOf(matchId)).map((goal) => goal.appearanceId !== null)).toEqual([true, true])
      expect((await recordOf(matchId))?.status).toBe('klaar')
    })

    it('fits a goal of the opponent by the first name when the surname differs, and gives the person to the row (#2355)', async () => {
      await addSquad(undefined, early)
      const [person] = await database.db.insert(persons).values({ name: 'Bes Gost' }).$returningId()
      const matchId = await earlyMatch(
        [
          { minute: 12, name: 'Jan Fries' },
          { minute: 30, name: 'Bes Gost', ours: false },
        ],
        { goalsAgainst: 1, goalsFor: 1 },
      )

      await database.db.update(matchGoals).set({ personId: person!.id }).where(eq(matchGoals.sourceName, 'Bes Gost'))
      await writeFiles(
        earlyFiles({
          events: [
            { minute: 12, player: ourId(9), team: 'us', type: 'goal' },
            { minute: 30, player: theirId(1), team: 'them', type: 'goal' },
          ],
          score: { away: 1, home: 1 },
          subs: [],
        }),
      )
      await run()

      expect((await goalsOf(matchId)).map((goal) => goal.appearanceId !== null)).toEqual([true, true])
      expect((await recordOf(matchId))?.status).toBe('klaar')
      expect(lines).toContain(
        "2022-11-13 Testdorp FC: the goal of Bes Gost in minute 30 fits a goal of the files through the first name of 'Bes Gost'",
      )

      const rows = await appearancesOf(matchId)

      expect(rows.find((row) => row.sourceName === 'Bes Gast')?.personId).toBe(person!.id)

      // A second run changes nothing.
      lines.length = 0
      await run()
      expect(lines.at(-1)).toContain('1 unchanged')
    })

    it('skips a match whose files have no starting eleven', async () => {
      await addSquad(undefined, early)
      await earlyMatch()
      const files = earlyFiles()
      const sheet = (files['mt_early-lineups.json'] as { data: typeof files extends never ? never : LineupFile }).data

      sheet.home.substitutes.push(...sheet.home.starting_xi.splice(0))
      await writeFiles(files)

      expect(await run()).toBe(0)
      expect(lines).toContain('skipped 2022-11-13 Testdorp FC: the files have no starting eleven')
      expect(await count()).toBe(0)
    })

    it('takes the names of an opponent in more than one spelling', async () => {
      await addSquad(undefined, early)
      await earlyMatch()
      const files = earlyFiles()

      files.listed.away_team.name = 'Willem II Tilburg'
      await database.db.update(matches).set({ opponent: 'Willem II' })
      await writeFiles(files)
      await run()

      expect(await count()).toBe(1)
    })
  })

  describe('the likely order of our starters (#2175)', () => {
    /** An editor saved a 4-3-3 for a played match, with our starters in the order given. */
    async function savedRecord(day: string, round: string, starters: number[]) {
      const [user] = await database.db.select().from(adminUsers)
      const matchId = await playedMatch([], { day, goalsFor: 0, round })
      const squad = await database.db.select().from(players)

      await database.db.insert(matchRecords).values({
        formationOurs: '4-3-3',
        matchId,
        savedBy: user!.id,
        source: 'wedstrijdformulier',
        status: 'bezig',
      })
      const rows = starters.map((n, index) => ({
        matchId,
        ours: true,
        place: index + 1,
        playerId: squad.find((one) => one.sourceName === ourName(n))!.id,
        sourceName: ourName(n),
        starter: true,
      }))

      // Added from the last to the first, so the ids say the opposite of the places (#1937).
      await database.db.insert(matchAppearances).values(rows.toReversed())
    }

    /** The starters of ours of a record, in the order that is stored. */
    const startersOf = async (matchId: number) =>
      (await appearancesOf(matchId)).filter((one) => one.ours && one.starter).map((one) => one.sourceName)

    // The editors saved two matches: the starters 0 to 9 and 12, in the order of the places.
    async function setUp() {
      await addSquad()
      await database.db.insert(adminUsers).values({ email: 'redactie@example.org', role: 'owner' })
      await savedRecord('2025-07-26', 'Speelronde 0', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12])
      await savedRecord('2025-08-02', 'Speelronde 00', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12])

      return playedMatch()
    }

    // The files give the same eleven starters in an order that says nothing.
    const scrambled = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
    const scrambledNames = Object.fromEntries(scrambled.map((n, index) => [index, ourName(n)]))

    it('puts our starters in the order of the records the editors saved, and the rest as the files have it', async () => {
      const matchId = await setUp()

      await writeFiles(filesOf({ ourNames: scrambledNames }))

      expect(await run()).toBe(0)
      expect(await startersOf(matchId)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(ourName))

      const rows = await appearancesOf(matchId)

      // Each team has its own places, from 1 (#1937).
      for (const ours of [true, false]) {
        expect(rows.filter((one) => one.ours === ours).map((one) => one.place)).toEqual(
          Array.from({ length: 14 }, (_, index) => index + 1),
        )
      }
      expect(rows.filter((one) => one.ours && !one.starter).map((one) => one.sourceName)).toEqual(
        [11, 12, 13].map(ourName),
      )
      expect(rows.filter((one) => !one.ours).map((one) => one.sourceName)).toEqual(
        Array.from({ length: 14 }, (_, n) => theirName(n)),
      )
    })

    it('says in the log which players got a place without a record of the editors', async () => {
      await setUp()
      await writeFiles(filesOf({ ourNames: scrambledNames }))
      await run()

      expect(lines.filter((line) => line.includes('without a record of the editors'))).toEqual([
        `2025-08-09 Testdorp FC: ${ourName(10)} got a place without a record of the editors, so the order of the line-up is a guess`,
      ])
    })

    it('does not learn from its own records, so a second run changes nothing', async () => {
      const matchId = await setUp()

      await writeFiles(filesOf({ ourNames: scrambledNames }))
      await run()

      const before = await appearancesOf(matchId)

      await run()

      expect(lines.at(-1)).toContain('1 linked, 0 written, 1 unchanged')
      expect(await appearancesOf(matchId)).toEqual(before)
    })

    it('puts a player on his fixed place, whatever the records say', async () => {
      const matchId = await setUp()

      await writeFiles(filesOf({ ourNames: scrambledNames }))
      await run({ fixedPlaces: { [ourName(10)]: { depth: 1, side: 0.5 } } })

      // The centre forward of a 4-3-3 is the tenth of the eleven.
      expect((await startersOf(matchId))[9]).toBe(ourName(10))
    })

    it('leaves the record of the editors as it is', async () => {
      await setUp()

      const saved = await playedMatch([], { day: '2025-08-16', goalsFor: 0, round: 'Speelronde 2' })
      const [user] = await database.db.select().from(adminUsers)

      await database.db.insert(matchRecords).values({ matchId: saved, savedBy: user!.id, source: 'x', status: 'bezig' })
      await writeFiles(
        filesOf({ ourNames: scrambledNames }),
        filesOf({ date: '2025-08-16T18:00:00.000Z', events: [], id: 'mt_two', score: { away: 0, home: 0 }, subs: [] }),
      )
      await run()

      expect(await appearancesOf(saved)).toEqual([])
    })
  })
})
