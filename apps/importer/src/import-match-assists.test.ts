import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matches, matchGoals, matchReportedAssists, matchReports, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { runMatchAssistsImport } from './import-match-assists.ts'
import { runMatchReportsImport } from './import-match-reports.ts'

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
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.pool.query('DELETE FROM admin_users')
  folder = await mkdtemp(path.join(os.tmpdir(), 'match-assists-'))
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

type RunOptions = Parameters<typeof runMatchAssistsImport>[1]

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
  runMatchAssistsImport(database.url, {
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

const reports = () => database.db.select().from(matchReports)

const stored = async () =>
  (await database.db.select().from(matchReportedAssists)).map((row) => row.assists).toSorted((a, b) => a - b)

/** A squad, a played match and its report as the step of the reports makes it. */
async function setUp(assists: Record<string, number> = { [ourId(1)]: 2, [ourId(11)]: 1 }) {
  await addSquad()

  const matchId = await playedMatch()

  await writeFiles(filesOf({ assists: { ...assists, [theirId(2)]: 1 } }))
  await runMatchReportsImport(database.url, { env: { THESTATSAPI_FOLDER: folder }, write: () => {} })

  return matchId
}

describe('the import of the assists of TheStatsAPI (#2840)', () => {
  it('does nothing without a folder, and says so', async () => {
    expect(await run({ env: {} })).toBe(0)
    expect(lines).toEqual(['Match assists: THESTATSAPI_FOLDER is not set, so nothing was done.'])
  })

  it('stores the number of each of our players, and none of the opponent', async () => {
    await setUp()

    expect(await run()).toBe(0)
    expect(lines).toEqual(['Match assists: 2 written, 0 unchanged, 0 removed.'])
    expect(await stored()).toEqual([1, 2])
  })

  it('writes nothing in a dry run, and nothing the second time', async () => {
    await setUp()

    await run({ dryRun: true })
    expect(lines).toEqual(['Dry run, nothing is written. Match assists: 2 written, 0 unchanged, 0 removed.'])
    expect(await stored()).toEqual([])

    await run()
    lines = []
    await run()
    expect(lines).toEqual(['Match assists: 0 written, 2 unchanged, 0 removed.'])
    expect(await stored()).toEqual([1, 2])
  })

  it('stores for a report an editor saved, and leaves that report as it is', async () => {
    const matchId = await setUp()

    await database.db.update(matchReports).set({ status: 'bezig' }).where(eq(matchReports.matchId, matchId))
    const before = await reports()

    await run()

    expect(await reports()).toEqual(before)
    expect(await stored()).toEqual([1, 2])
  })

  it('keeps the numbers when a report is made anew', async () => {
    const matchId = await setUp()

    await run()
    const [report] = await reports()

    await database.db.delete(matchReports).where(eq(matchReports.matchId, matchId))
    await database.db.insert(matchReports).values(report!)

    expect(await stored()).toEqual([1, 2])
  })

  it('leaves out a match without a report', async () => {
    await addSquad()
    await playedMatch()
    await writeFiles(filesOf())

    await run()

    expect(await stored()).toEqual([])
    expect(lines).toEqual(['Match assists: 0 written, 0 unchanged, 0 removed.'])
  })

  it('takes a number away that the files no longer have', async () => {
    await setUp()
    await run()
    await writeFiles(filesOf({ assists: { [ourId(1)]: 2 } }))
    lines = []

    await run()

    expect(lines).toEqual(['Match assists: 0 written, 1 unchanged, 1 removed.'])
    expect(await stored()).toEqual([2])
  })

  it('names a player who is not in the squad, and leaves his number out', async () => {
    await setUp()
    await database.db.delete(players).where(eq(players.sourceName, ourName(1)))

    await run()

    expect(lines[0]).toContain(`${ourName(1)} is not in the squad`)
    expect(await stored()).toEqual([1])
  })
})
