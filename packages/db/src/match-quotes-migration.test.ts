import type { RowDataPacket } from 'mysql2/promise'

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { auditLog, matchQuotes } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

/** A club, an account and a match, which a quote needs. */
async function addMatchAndEditor() {
  await database.pool.query("INSERT INTO clubs (name, slug) VALUES ('FC Twente', 'fc-twente')")
  await database.pool.query(
    "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, match_date, kickoff_at, data_source) SELECT '2026/27', 'Eredivisie', 'Speelronde 1', 'FC Twente', id, 1, 'scheduled', '2026-08-09', '2026-08-09 14:30:00', 'wikipedia' FROM clubs LIMIT 1",
  )
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redacteur@example.org', 'editor')")

  const [match] = await rows('SELECT id FROM matches')
  const [editor] = await rows('SELECT id FROM admin_users')

  return { addedBy: editor!['id'] as number, matchId: match!['id'] as number }
}

async function rows(sql: string) {
  const [result] = await database.pool.query<RowDataPacket[]>(sql)

  return result
}

describe('the migration of the quotes of forum members (#2187)', () => {
  it('gives matches a link to the forum thread that is empty at first', async () => {
    await addMatchAndEditor()

    expect(await rows("SHOW COLUMNS FROM matches LIKE 'forum_thread'")).toMatchObject([
      { Null: 'YES', Type: 'varchar(300)' },
    ])
    expect(await rows('SELECT forum_thread FROM matches')).toEqual([{ forum_thread: null }])
  })

  it('takes the quotes of a match away with it', async () => {
    const { addedBy, matchId } = await addMatchAndEditor()

    await database.db.insert(matchQuotes).values({
      addedAt: new Date('2026-12-17T10:00:00Z'),
      addedBy,
      matchId,
      screenName: 'Fanvanvroeger',
      text: 'Een verzonnen citaat.',
      url: 'https://forum.heerenveen.org/discussion/1/een-verzonnen-draad/p1',
    })
    await database.pool.query('DELETE FROM matches')

    expect(await database.db.select().from(matchQuotes)).toEqual([])
  })

  it('keeps a quote when the account that added it is gone', async () => {
    const { addedBy, matchId } = await addMatchAndEditor()

    await database.db.insert(matchQuotes).values({
      addedAt: new Date('2026-12-17T10:00:00Z'),
      addedBy,
      matchId,
      screenName: 'Fanvanvroeger',
      text: 'Een verzonnen citaat.',
      url: 'https://forum.heerenveen.org/discussion/1/een-verzonnen-draad/p1',
    })
    await database.pool.query('DELETE FROM admin_users')

    expect((await database.db.select().from(matchQuotes)).map((quote) => quote.addedBy)).toEqual([null])
  })

  it('lets the log hold the three new actions', async () => {
    const { addedBy, matchId } = await addMatchAndEditor()

    for (const action of ['quote.add', 'quote.remove', 'forum-thread.set'] as const) {
      await database.db.insert(auditLog).values({ action, createdAt: new Date(), itemId: matchId, userId: addedBy })
    }

    expect(await rows('SELECT action FROM audit_log ORDER BY id')).toEqual([
      { action: 'quote.add' },
      { action: 'quote.remove' },
      { action: 'forum-thread.set' },
    ])
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(path.join(import.meta.dirname, '../drizzle/0131_add_match_quotes.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
