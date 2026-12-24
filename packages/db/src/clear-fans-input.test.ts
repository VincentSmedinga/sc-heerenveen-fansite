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
import {
  adminUsers,
  auditLog,
  coachRatings,
  fantasyPicks,
  fantasyPlayerLines,
  matchCoachRatings,
  matchPlayerRatings,
  matchPredictionCounts,
  playerRatings,
  predictions,
  quizEntries,
  quizQuestions,
  quizzes,
  supporterBlockedAddresses,
  supporterLoginLinks,
  supporterReminders,
  supporters,
  supporterSessions,
  supporterStories,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'
import { fillFansInput } from './test-fans-input.ts'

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

/** The rows of every game, and in the log each line that goes and one that stays. */
async function fill() {
  const ids = await fillFansInput(database.db)

  await database.db.insert(auditLog).values(
    [...clearedAuditActions, 'article.publish' as const].map((action) => ({
      action,
      createdAt: new Date('2026-12-19T21:00:00Z'),
      itemId: 1,
      userId: ids.editor,
    })),
  )

  return ids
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
