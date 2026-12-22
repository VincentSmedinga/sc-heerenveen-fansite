import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matches, matchStatistics } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { runMatchStatisticsImport } from './import-match-statistics.ts'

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
  folder = await mkdtemp(path.join(os.tmpdir(), 'match-statistics-'))
  lines = []
})

afterEach(async () => {
  await rm(folder, { force: true, recursive: true })
})

type Figures = {
  big_chances?: Pair
  corner_kicks?: Pair
  expected_goals?: Pair
  fouls?: Pair
  offsides?: Pair
  possession?: Pair
  shots?: Pair
  shots_on_target?: Pair
}

type Pair = { away: unknown; home: unknown }

/** A figure of the file: the whole match, and numbers per half that the step never reads. */
const figure = (pair: Pair) => ({
  all: pair,
  first_half: { away: 99, home: 99 },
  second_half: { away: 99, home: 99 },
})

type ListedMatch = { date: string; home: boolean; id: string; score: { away: number; home: number }; season?: string }

/** The file `<id>-stats.json`, with made-up numbers where the test gives none. */
function statsFile({
  big_chances = { away: 1, home: 3 },
  corner_kicks = { away: 4, home: 7 },
  expected_goals = { away: 0.5, home: 1.8 },
  fouls = { away: 11, home: 9 },
  offsides = { away: 0, home: 2 },
  possession = { away: 41, home: 59 },
  shots = { away: 6, home: 14 },
  shots_on_target = { away: 2, home: 5 },
}: Figures = {}) {
  return {
    data: {
      attack: { offsides: figure(offsides) },
      overview: {
        ball_possession: figure(possession),
        big_chances: figure(big_chances),
        corner_kicks: figure(corner_kicks),
        expected_goals: figure(expected_goals),
        fouls: figure(fouls),
        shots_on_target: figure(shots_on_target),
        total_shots: figure(shots),
      },
    },
  }
}

/** Writes a list for each season, and the files of the matches that have one. */
async function writeFiles(listed: ListedMatch[], files: Record<string, unknown> = {}) {
  for (const season of new Set(listed.map((one) => one.season ?? '2025-26'))) {
    await writeFile(
      path.join(folder, `matches-${season}.json`),
      JSON.stringify({
        data: listed
          .filter((one) => (one.season ?? '2025-26') === season)
          .map(({ date, home, id, score }) => ({
            away_team: { name: home ? 'Testdorp FC' : 'SC Heerenveen' },
            home_team: { name: home ? 'SC Heerenveen' : 'Testdorp FC' },
            id,
            score,
            utc_date: date,
          })),
      }),
    )
  }

  for (const [id, content] of Object.entries(files)) {
    await writeFile(path.join(folder, `${id}-stats.json`), JSON.stringify(content))
  }
}

const run = (options: Parameters<typeof runMatchStatisticsImport>[1] = {}) =>
  runMatchStatisticsImport(database.url, {
    env: { THESTATSAPI_FOLDER: folder },
    write: (line) => lines.push(line),
    ...options,
  })

/** A played match against Testdorp FC, and its id. */
async function playedMatch({
  day = '2025-08-09',
  goalsAgainst = 0,
  goalsFor = 1,
  home = true,
  round = 'Speelronde 1',
} = {}) {
  const [row] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst,
      goalsFor,
      home,
      kickoffAt: new Date(`${day}T18:00:00Z`),
      matchDate: day,
      opponent: 'Testdorp FC',
      round,
      season: '2025/26',
      status: 'played',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  return inserted!.id
}

const rowOf = async (matchId: number) =>
  (await database.db.select().from(matchStatistics).where(eq(matchStatistics.matchId, matchId)))[0]

const all = () => database.db.select().from(matchStatistics)

const homeMatch: ListedMatch = {
  date: '2025-08-09T18:00:00.000Z',
  home: true,
  id: 'mt_one',
  score: { away: 0, home: 1 },
}
const awayMatch: ListedMatch = {
  date: '2025-08-16T18:00:00.000Z',
  home: false,
  id: 'mt_two',
  score: { away: 2, home: 0 },
}

describe('the import of the statistics of TheStatsAPI (#2344)', () => {
  it('does nothing without a folder, and says so', async () => {
    expect(await run({ env: {} })).toBe(0)
    expect(lines).toEqual(['Match statistics: THESTATSAPI_FOLDER is not set, so nothing was done.'])
  })

  it('writes the numbers for and against sc Heerenveen, in a home match and an away match', async () => {
    const homeId = await playedMatch()
    const awayId = await playedMatch({
      day: '2025-08-16',
      goalsAgainst: 0,
      goalsFor: 2,
      home: false,
      round: 'Speelronde 2',
    })

    await writeFiles([homeMatch, awayMatch], { mt_one: statsFile(), mt_two: statsFile() })

    expect(await run()).toBe(0)
    expect(lines.at(-1)).toBe('Match statistics: 2 files read, 2 written, 0 unchanged, 0 skipped, 0 not in the files.')
    expect(await rowOf(homeId)).toEqual({
      bigChancesAgainst: 1,
      bigChancesFor: 3,
      cornersAgainst: 4,
      cornersFor: 7,
      expectedGoalsAgainst: '0.50',
      expectedGoalsFor: '1.80',
      foulsAgainst: 11,
      foulsFor: 9,
      matchId: homeId,
      offsidesAgainst: 0,
      offsidesFor: 2,
      possessionAgainst: 41,
      possessionFor: 59,
      shotsAgainst: 6,
      shotsFor: 14,
      shotsOnTargetAgainst: 2,
      shotsOnTargetFor: 5,
      source: 'TheStatsAPI',
    })
    // In the away match the file's home side is the opponent.
    expect(await rowOf(awayId)).toMatchObject({
      cornersAgainst: 7,
      cornersFor: 4,
      expectedGoalsAgainst: '1.80',
      expectedGoalsFor: '0.50',
      possessionAgainst: 59,
      possessionFor: 41,
      source: 'TheStatsAPI',
    })
  })

  it('leaves a number empty that the file lacks or has as null, and keeps a real 0', async () => {
    const withoutXg = await playedMatch()
    const withNullOffsides = await playedMatch({ day: '2025-08-16', goalsFor: 2, home: false, round: 'Speelronde 2' })
    const { attack, overview } = statsFile().data
    const noXgFile = { data: { attack, overview: { ...overview, expected_goals: undefined } } }

    await writeFiles([homeMatch, awayMatch], {
      mt_one: noXgFile,
      mt_two: statsFile({ big_chances: { away: 0, home: 0 }, offsides: { away: null, home: null } }),
    })

    expect(await run()).toBe(0)
    expect(await rowOf(withoutXg)).toMatchObject({ expectedGoalsAgainst: null, expectedGoalsFor: null, shotsFor: 14 })
    expect(await rowOf(withNullOffsides)).toMatchObject({
      bigChancesAgainst: 0,
      bigChancesFor: 0,
      offsidesAgainst: null,
      offsidesFor: null,
    })
  })

  it('skips a match without a row, with another result, without a file and with an invalid number', async () => {
    await playedMatch({ day: '2025-08-16', goalsAgainst: 0, goalsFor: 2, home: false, round: 'Speelronde 2' })
    await playedMatch({ day: '2025-08-23', goalsFor: 3, round: 'Speelronde 3' })
    await playedMatch({ day: '2025-08-30', round: 'Speelronde 4' })
    await playedMatch({ day: '2025-09-06', round: 'Speelronde 5' })
    await playedMatch({ day: '2025-09-13', round: 'Speelronde 6' })
    await playedMatch({ day: '2025-09-20', round: 'Speelronde 7' })

    const listed = (id: string, date: string, home: ListedMatch['home'] = true) => ({
      date: `${date}T18:00:00.000Z`,
      home,
      id,
      score: { away: 0, home: 1 },
    })

    await writeFiles(
      [
        // No row in the database.
        homeMatch,
        // The row says 2-0, the list 0-1.
        { ...listed('mt_result', '2025-08-16', false) },
        // The row says 3-0, the list 1-0.
        listed('mt_other', '2025-08-23'),
        // No file.
        listed('mt_nofile', '2025-08-30'),
        // A number that is not a whole number, a possession above 100 and a negative number.
        listed('mt_fraction', '2025-09-06'),
        listed('mt_percentage', '2025-09-13'),
        listed('mt_negative', '2025-09-20'),
      ],
      {
        mt_fraction: statsFile({ shots: { away: 1.5, home: 2 } }),
        mt_negative: statsFile({ fouls: { away: -1, home: 2 } }),
        mt_one: statsFile(),
        mt_other: statsFile(),
        mt_percentage: statsFile({ possession: { away: 10, home: 101 } }),
        mt_result: statsFile(),
      },
    )

    expect(await run()).toBe(0)
    expect(await all()).toHaveLength(0)
    expect(lines.filter((line) => line.startsWith('skipped'))).toEqual([
      'skipped 2025-08-09 Testdorp FC: it is not in the database',
      'skipped 2025-08-16 Testdorp FC: the result differs from ours',
      'skipped 2025-08-23 Testdorp FC: the result differs from ours',
      'skipped 2025-08-30 Testdorp FC: the service has no statistics file for it',
      'skipped 2025-09-06 Testdorp FC: a number is not valid (shots)',
      'skipped 2025-09-13 Testdorp FC: a number is not valid (possession)',
      'skipped 2025-09-20 Testdorp FC: a number is not valid (fouls)',
    ])
    expect(lines.at(-1)).toBe(
      'Match statistics: 6 files read, 0 written, 0 unchanged, 7 skipped (1 not in the database, 2 with another result, 1 without a file, 3 with an invalid number), 0 not in the files.',
    )
  })

  it('names a played match of ours that the files lack, and counts it (#2357)', async () => {
    await playedMatch({ day: '2025-08-16', goalsAgainst: 0, goalsFor: 2, home: false, round: 'Speelronde 2' })
    await playedMatch({ day: '2025-08-23', goalsFor: 3, round: 'Speelronde 3' })
    await playedMatch({ day: '2025-09-06', round: 'Speelronde 5' })
    await playedMatch({ day: '2025-08-30', round: 'Speelronde 4' })
    await playedMatch({ day: '2099-05-10', round: 'Speelronde 34' })
    await database.pool.query(
      "UPDATE matches SET status = 'scheduled', goals_for = NULL, goals_against = NULL WHERE match_date = '2099-05-10'",
    )
    await writeFiles(
      [
        homeMatch,
        awayMatch,
        { date: '2025-08-23T18:00:00.000Z', home: true, id: 'mt_other', score: { away: 0, home: 1 } },
      ],
      { mt_one: statsFile(), mt_two: statsFile() },
    )

    expect(await run()).toBe(0)
    expect(lines.filter((line) => line.startsWith('no match'))).toEqual([
      'no match in the files: 2025-08-30 Testdorp FC',
      'no match in the files: 2025-09-06 Testdorp FC',
    ])
    expect(lines).toContain('skipped 2025-08-23 Testdorp FC: the result differs from ours')
    expect(lines.at(-1)).toContain(', 2 not in the files.')

    const real = [...lines]

    await database.pool.query('DELETE FROM match_statistics')
    lines = []
    await run({ dryRun: true })
    expect(lines.slice(0, -1)).toEqual(real.slice(0, -1))
    expect(lines.at(-1)).toBe(`Dry run, nothing is written. ${real.at(-1)}`)
  })

  it('skips a file that has no number at all', async () => {
    await playedMatch()
    await writeFiles([homeMatch], { mt_one: { data: { attack: null, overview: {} } } })

    expect(await run()).toBe(0)
    expect(await all()).toHaveLength(0)
    expect(lines).toContain('skipped 2025-08-09 Testdorp FC: the file has no numbers')
  })

  it('changes nothing in a second run, and replaces a row of its own source with new numbers', async () => {
    const id = await playedMatch()

    await writeFiles([homeMatch], { mt_one: statsFile() })
    await run()
    const before = await all()

    lines = []
    expect(await run()).toBe(0)
    expect(await all()).toEqual(before)
    expect(lines.at(-1)).toBe('Match statistics: 1 files read, 0 written, 1 unchanged, 0 skipped, 0 not in the files.')

    await writeFiles([homeMatch], { mt_one: statsFile({ shots: { away: 8, home: 20 } }) })
    lines = []
    await run()
    expect(await rowOf(id)).toMatchObject({ shotsAgainst: 8, shotsFor: 20, source: 'TheStatsAPI' })
    expect(lines.at(-1)).toBe('Match statistics: 1 files read, 1 written, 0 unchanged, 0 skipped, 0 not in the files.')
  })

  it('leaves a row of another source as it is, and says so', async () => {
    const id = await playedMatch()

    await database.db
      .insert(matchStatistics)
      .values({ cornersAgainst: 1, cornersFor: 2, matchId: id, source: 'Oude fansite' })
    await writeFiles([homeMatch], { mt_one: statsFile() })

    expect(await run()).toBe(0)
    expect(await rowOf(id)).toMatchObject({ cornersFor: 2, shotsFor: null, source: 'Oude fansite' })
    expect(lines).toContain('skipped 2025-08-09 Testdorp FC: it has a row from Oude fansite already')
  })

  it('writes nothing with --dry-run and gives the same numbers as the real run', async () => {
    await playedMatch()
    await writeFiles([homeMatch], { mt_one: statsFile() })

    expect(await run({ dryRun: true })).toBe(0)
    expect(await all()).toHaveLength(0)

    const dryLine = lines.at(-1)!

    lines = []
    expect(await run()).toBe(0)
    expect(await all()).toHaveLength(1)
    expect(dryLine).toBe(`Dry run, nothing is written. ${lines.at(-1)}`)
  })

  it('stops with a message that names a file that is not JSON', async () => {
    await playedMatch()
    await writeFiles([homeMatch], {})
    await writeFile(path.join(folder, 'mt_one-stats.json'), 'not json')

    expect(await run()).toBe(1)
    expect(lines.join()).toContain('mt_one-stats.json is not JSON')
  })
})
