import type { RowDataPacket } from 'mysql2/promise'

import { spawnSync } from 'node:child_process'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import {
  clearedAuditActions,
  clearFansInput,
  clearSteps,
  describeClear,
  keptSupporterTables,
} from './clear-fans-input.ts'
import { withClubs } from './clubs.ts'
import {
  adminUsers,
  auditLog,
  coachRatings,
  fantasyPicks,
  fantasyPlayerLines,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  matchPredictionCounts,
  matchReports,
  playerRatings,
  players,
  predictions,
  quizEntries,
  quizQuestions,
  quizzes,
  staff,
  supporterBlockedAddresses,
  supporterLoginLinks,
  supporterReminders,
  supporters,
  supporterSessions,
  supporterStories,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const acceptance = { SITE_ENV: 'acceptance' }

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['audit_log', 'admin_users', 'matches', 'players', 'supporters', 'staff', 'quizzes']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  await database.pool.query('DELETE FROM supporter_blocked_addresses')
})

/** One row in every table the command touches, and one in everything it must leave alone. */
async function fill() {
  const { db } = database
  const [fan] = await db
    .insert(supporters)
    .values({ email: 'fan@example.org', remindByEmail: true, screenName: 'Fan', screenNameKey: 'fan' })
    .$returningId()
  const [editor] = await db.insert(adminUsers).values({ email: 'editor@example.org', role: 'editor' }).$returningId()
  const [row] = await withClubs(db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-12-19T19:30:00Z'),
      matchDate: '2026-12-19',
      opponent: 'Testdorp FC',
      round: 'Speelronde 1',
      season: '2026/27',
      status: 'played',
    },
  ])
  const [match] = await db.insert(matches).values(row!).$returningId()
  await db.insert(matchReports).values({ matchId: match!.id, opponentComplete: true, status: 'klaar' })

  const [player] = await db
    .insert(players)
    .values({
      position: 'doelman',
      searchTerm: 'Zeno Keeper',
      season: '2026/27',
      source: 'selectie',
      sourceName: 'Zeno',
    })
    .$returningId()
  const [appearance] = await db
    .insert(matchAppearances)
    .values({
      matchId: match!.id,
      ours: true,
      place: 1,
      playerId: player!.id,
      shirtNumber: 1,
      sourceName: 'Zeno',
      starter: true,
    })
    .$returningId()
  const [coach] = await db
    .insert(staff)
    .values({ name: 'Test Trainer', role: 'coach', startDate: '2026-01-01', startPrecision: 'day' })
    .$returningId()
  const matchId = match!.id
  const supporterId = fan!.id

  await db.insert(predictions).values({
    fullTimeAway: 0,
    fullTimeHome: 1,
    halftimeAway: 0,
    halftimeHome: 0,
    matchId,
    supporterId,
  })
  await db.insert(fantasyPicks).values({
    matchId,
    player1Id: player!.id,
    player2Id: player!.id,
    player3Id: player!.id,
    player4Id: player!.id,
    supporterId,
  })
  await db.insert(fantasyPlayerLines).values({ line: 'doelman', playerId: player!.id })
  await db.insert(playerRatings).values({ appearanceId: appearance!.id, grade: 7, supporterId })
  await db.insert(coachRatings).values({ grade: 6.5, matchId, staffId: coach!.id, supporterId })
  await db.insert(matchPlayerRatings).values([
    { average: '7.00', matchId, playerId: player!.id, ratingCount: 3, source: 'fans', spread: '0.50' },
    { average: '6.00', matchId, playerId: player!.id, ratingCount: 9, source: 'oude-fansite', spread: '0.50' },
  ])
  await db.insert(matchCoachRatings).values([
    { average: '7.00', matchId, ratingCount: 3, source: 'fans', spread: '0.50', staffId: coach!.id },
    { average: '6.00', matchId, ratingCount: 9, source: 'oude-fansite', spread: '0.50', staffId: coach!.id },
  ])

  const [editorsQuiz] = await db
    .insert(quizzes)
    .values({ averageScoreTenths: 61, month: 11, participants: 4, source: 'redactie', status: 'published', year: 2026 })
    .$returningId()
  const [oldQuiz] = await db
    .insert(quizzes)
    .values({
      averageScoreTenths: 55,
      month: 3,
      participants: 800,
      source: 'oude-fansite',
      status: 'published',
      year: 2003,
    })
    .$returningId()

  await db.insert(quizQuestions).values({
    allCorrect: false,
    answers: ['a', 'b', 'c', 'd'],
    correctAnswer: 1,
    position: 1,
    quizId: editorsQuiz!.id,
    text: 'Vraag?',
  })
  await db.insert(quizEntries).values({
    answers: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    quizId: editorsQuiz!.id,
    score: 10,
    submittedAt: new Date('2026-11-20T10:00:00Z'),
    supporterId,
  })
  await db.insert(supporterStories).values({
    matchId,
    status: 'approved',
    submittedAt: new Date('2026-12-19T20:00:00Z'),
    supporterId,
    text: 'Een verhaal.',
  })
  await db.insert(supporterReminders).values({ matchId, supporterId })
  await db.insert(auditLog).values(
    [...clearedAuditActions, 'article.publish' as const].map((action) => ({
      action,
      createdAt: new Date('2026-12-19T21:00:00Z'),
      itemId: 1,
      userId: editor!.id,
    })),
  )

  // What stays.
  await db.insert(supporterBlockedAddresses).values({ addressHash: 'a'.repeat(64), blockedAt: new Date() })
  await db.insert(supporterSessions).values({
    createdAt: new Date(),
    lastSeenAt: new Date(),
    tokenHash: 'b'.repeat(64),
    userId: supporterId,
  })
  await db
    .insert(supporterLoginLinks)
    .values({ expiresAt: new Date(Date.now() + 3600_000), tokenHash: 'c'.repeat(64), userId: supporterId })
  await db.insert(matchPredictionCounts).values({
    away: 0,
    home: 1,
    kind: 'full_time',
    matchId,
    predictionCount: 3,
    source: 'oude-fansite',
  })

  return { editorsQuiz: editorsQuiz!.id, oldQuiz: oldQuiz!.id }
}

/** The number of rows of every table of the database, to compare before and after. */
async function snapshot() {
  const [tables] = await database.pool.query<RowDataPacket[] & { TABLE_NAME: string }[]>(
    'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = "BASE TABLE" ORDER BY TABLE_NAME',
  )
  const result: Record<string, unknown> = {}

  for (const { TABLE_NAME: name } of tables) {
    const [rows] = await database.pool.query(`SELECT * FROM \`${name}\` ORDER BY 1`)

    result[name] = JSON.stringify(rows)
  }

  return result
}

const counts = (report: Awaited<ReturnType<typeof clearFansInput>>) =>
  Object.fromEntries(report.rows.map((row) => [row.table, row.count]))

describe('clearFansInput', () => {
  it('counts per table in a dry run and changes nothing, anywhere', async () => {
    await fill()

    const before = await snapshot()
    const report = await clearFansInput(database.pool, acceptance)

    expect(report.removed).toBe(false)
    expect(counts(report)).toEqual({
      'audit_log (stories and fans)': 7,
      coach_ratings: 1,
      fantasy_picks: 1,
      fantasy_player_lines: 1,
      'match_coach_ratings (source fans)': 1,
      'match_player_ratings (source fans)': 1,
      player_ratings: 1,
      predictions: 1,
      quiz_entries: 1,
      'quizzes (source redactie, counters emptied)': 1,
      supporter_reminders: 1,
      supporter_stories: 1,
    })
    expect(await snapshot()).toEqual(before)
  })

  it('removes exactly the named rows and leaves everything else as it was', async () => {
    const { editorsQuiz, oldQuiz } = await fill()
    const before = await snapshot()
    const report = await clearFansInput(database.pool, acceptance, { apply: true })
    const after = await snapshot()

    expect(report.removed).toBe(true)
    expect(Object.values(counts(report))).toEqual(clearSteps.map(() => expect.any(Number)))

    const touched = new Set([
      'audit_log',
      'coach_ratings',
      'fantasy_picks',
      'fantasy_player_lines',
      'match_coach_ratings',
      'match_player_ratings',
      'player_ratings',
      'predictions',
      'quiz_entries',
      'quizzes',
      'supporter_reminders',
      'supporter_stories',
    ])

    for (const name of Object.keys(before)) {
      if (!touched.has(name)) {
        expect(after[name], name).toEqual(before[name])
      }
    }

    const { db } = database

    for (const table of [
      predictions,
      fantasyPicks,
      fantasyPlayerLines,
      playerRatings,
      coachRatings,
      quizEntries,
      supporterStories,
      supporterReminders,
    ]) {
      expect(await db.select().from(table)).toHaveLength(0)
    }

    expect((await db.select().from(matchPlayerRatings)).map((row) => row.source)).toEqual(['oude-fansite'])
    expect((await db.select().from(matchCoachRatings)).map((row) => row.source)).toEqual(['oude-fansite'])
    expect((await db.select({ action: auditLog.action }).from(auditLog)).map((row) => row.action)).toEqual([
      'article.publish',
    ])

    const quizRows = await db.select().from(quizzes)
    const editors = quizRows.find((row) => row.id === editorsQuiz)
    const old = quizRows.find((row) => row.id === oldQuiz)

    expect(editors).toMatchObject({ averageScoreTenths: null, participants: null })
    expect(old).toMatchObject({ averageScoreTenths: 55, participants: 800 })
    expect(await db.select().from(quizQuestions)).toHaveLength(1)
    expect(await db.select().from(supporters)).toHaveLength(1)
    expect(await db.select().from(supporterSessions)).toHaveLength(1)
    expect(await db.select().from(supporterLoginLinks)).toHaveLength(1)
    expect(await db.select().from(supporterBlockedAddresses)).toHaveLength(1)
    expect(await db.select().from(matchPredictionCounts)).toHaveLength(1)
    expect(await db.select().from(adminUsers)).toHaveLength(1)
  })

  it('does nothing the second time, and does not fail', async () => {
    await fill()
    await clearFansInput(database.pool, acceptance, { apply: true })

    const report = await clearFansInput(database.pool, acceptance, { apply: true })

    expect(report.rows.every((row) => row.count === 0)).toBe(true)
    expect(describeClear(report).at(-1)).toBe('Total: 0 rows removed.')
  })

  it('puts everything back when a removal fails halfway', async () => {
    await fill()
    await database.pool.query(
      "CREATE TRIGGER stop_quiz_entries BEFORE DELETE ON quiz_entries FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'stop'",
    )

    try {
      const before = await snapshot()

      await expect(clearFansInput(database.pool, acceptance, { apply: true })).rejects.toThrow('stop')
      expect(await snapshot()).toEqual(before)
    } finally {
      await database.pool.query('DROP TRIGGER stop_quiz_entries')
    }
  })

  it.each([{ SITE_ENV: 'production' }, { SITE_ENV: 'local' }, { SITE_ENV: '' }, {}])(
    'refuses with %j and leaves the database alone',
    async (env) => {
      await fill()

      const before = await snapshot()

      await expect(clearFansInput(database.pool, env)).rejects.toThrow('only runs on acceptance')
      await expect(clearFansInput(database.pool, env, { apply: true })).rejects.toThrow('only runs on acceptance')
      expect(await snapshot()).toEqual(before)
    },
  )

  it('names no screen name and no address in what it writes', async () => {
    await fill()

    const lines = describeClear(await clearFansInput(database.pool, acceptance)).join('\n')

    expect(lines).not.toMatch(/fan@example|Fan\b/)
  })

  it('knows every table with a link to a fan: it clears it or keeps it on purpose', async () => {
    const [columns] = await database.pool.query<RowDataPacket[]>(
      "SELECT TABLE_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'supporter_id'",
    )
    const found = columns.map((row) => String(row['name'])).sort()
    const cleared = clearSteps.map((step) => step.statement.match(/(?:FROM|UPDATE) (\w+)/)![1]!)
    const known = [...cleared, ...Object.keys(keptSupporterTables)]

    expect(found.filter((name) => !known.includes(name))).toEqual([])
    // A table of the list of what stays that has no such column any more is a stale entry.
    expect(Object.keys(keptSupporterTables).filter((name) => !found.includes(name))).toEqual([])
  })

  it('stops the command before it opens the database when SITE_ENV is not acceptance', () => {
    // The address points at nothing: a command that connected first would fail on that instead.
    const run = (env: Record<string, string>, ...args: string[]) =>
      spawnSync(process.execPath, [new URL('./clear-fans-command.ts', import.meta.url).pathname, ...args], {
        encoding: 'utf8',
        env: { ...env, DATABASE_URL: 'mysql://nobody:nothing@127.0.0.1:1/none', PATH: process.env['PATH'] },
      })

    for (const env of [{ SITE_ENV: 'production' }, { SITE_ENV: 'local' }, {}]) {
      const result = run(env, '--remove')

      expect(result.status).toBe(1)
      expect(result.stderr).toContain('only runs on acceptance')
    }

    expect(run({ SITE_ENV: 'acceptance' }, '--delete').stderr).toContain('Usage')
  })
})
