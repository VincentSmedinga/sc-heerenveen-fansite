// Runs the block of SQL of docs/productie-instellen.md, which the owner pasted into phpMyAdmin
// after the copy of the database of acceptance to production (#33). The block in that page is
// the one this runs, so the two can't differ. It is never run on production again.
import type { RowDataPacket } from 'mysql2/promise'

import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import {
  adminUsers,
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

// The tables with a reference to a fan that the block leaves alone. A new table that refers to
// a fan belongs in the block, or here with a reason.
const kept = {
  supporter_email_changes: 'the account of a fan',
  supporter_login_links: 'the login of a fan',
  supporter_sessions: 'the login of a fan',
}

const page = readFileSync(new URL('../../../docs/productie-instellen.md', import.meta.url), 'utf8')
const blocks = [...page.matchAll(/^( *)```sql\n([\s\S]*?)^\1```$/gm)].map((match) => match[2]!)
/** The statements of the block, without comments, one by one. */
const statements = (blocks[0] ?? '')
  .replaceAll(/^\s*--.*$/gm, '')
  .split(';')
  .map((statement) => statement.trim())
  .filter(Boolean)

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

/** Runs the block on one connection, as phpMyAdmin does. */
async function runBlock() {
  const connection = await database.pool.getConnection()

  try {
    for (const statement of statements) {
      await connection.query(statement)
    }
  } finally {
    connection.release()
  }
}

describe('the SQL of docs/productie-instellen.md', () => {
  it('is one block, in one transaction', () => {
    expect(blocks).toHaveLength(1)
    expect(statements[0]).toBe('START TRANSACTION')
    expect(statements.at(-1)).toBe('COMMIT')
  })

  it('removes what fans filled in and their stories, and keeps the accounts and what is of the Fansite', async () => {
    const { db } = database
    const { editorsQuiz, oldQuiz } = await fillFansInput(db)

    await runBlock()

    for (const table of [
      predictions,
      fantasyPicks,
      fantasyPlayerLines,
      playerRatings,
      coachRatings,
      quizEntries,
      supporterReminders,
      supporterStories,
    ]) {
      expect(await db.select().from(table)).toHaveLength(0)
    }

    expect((await db.select().from(matchPlayerRatings)).map((row) => row.source)).toEqual(['oude-fansite'])
    expect((await db.select().from(matchCoachRatings)).map((row) => row.source)).toEqual(['oude-fansite'])

    const quizRows = await db.select().from(quizzes)

    // The counter of a quiz of the editors comes from the entries, so it goes back to empty.
    expect(quizRows.find((row) => row.id === editorsQuiz)).toMatchObject({
      averageScoreTenths: null,
      participants: null,
    })
    expect(quizRows.find((row) => row.id === oldQuiz)).toMatchObject({ averageScoreTenths: 55, participants: 800 })

    for (const table of [
      quizQuestions,
      matchPredictionCounts,
      supporters,
      supporterSessions,
      supporterLoginLinks,
      supporterBlockedAddresses,
      adminUsers,
    ]) {
      expect(await db.select().from(table)).toHaveLength(1)
    }
  })

  it('knows every table with a reference to a fan: it empties it or keeps it on purpose', async () => {
    const [rows] = await database.pool.query<RowDataPacket[]>(
      `SELECT TABLE_NAME AS name FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'supporter_id'
       UNION
       SELECT TABLE_NAME FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'supporters'`,
    )
    const found = rows.map((row) => String(row['name']))
    const emptied = statements.flatMap((statement) => /^DELETE FROM (\w+)$/.exec(statement)?.[1] ?? [])

    expect(found.filter((name) => !emptied.includes(name) && !Object.hasOwn(kept, name))).toEqual([])
    expect(Object.keys(kept).filter((name) => !found.includes(name))).toEqual([])
  })
})
