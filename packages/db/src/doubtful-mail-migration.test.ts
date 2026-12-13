import type { RowDataPacket } from 'mysql2/promise'

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

describe('the migration of the mail about doubtful items (#2091)', () => {
  it('gives every account the choice, off', async () => {
    await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('sanne@example.test', 'owner')")

    const [rows] = await database.pool.query<RowDataPacket[]>('SELECT doubtful_mail AS choice FROM admin_users')

    expect(rows).toEqual([{ choice: 0 }])
  })

  it('makes the lines of a mail go with their mail and their item', async () => {
    const [keys] = await database.pool.query<RowDataPacket[]>(
      "SELECT referenced_table_name AS target, delete_rule AS rule FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE() AND table_name = 'doubtful_mail_items' ORDER BY target",
    )

    expect(keys).toEqual([
      { rule: 'CASCADE', target: 'doubtful_mails' },
      { rule: 'CASCADE', target: 'items' },
    ])
  })

  it('keeps one mail for a moment', async () => {
    const insert = "INSERT INTO doubtful_mails (moment) VALUES ('2026-12-13 07:00')"

    await database.pool.query(insert)
    await expect(database.pool.query(insert)).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' })
  })

  it('keeps no address and no account in the new tables', async () => {
    const [columns] = await database.pool.query<RowDataPacket[]>(
      "SELECT table_name AS tbl, column_name AS col FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name IN ('doubtful_mails', 'doubtful_mail_items') ORDER BY tbl, ordinal_position",
    )

    expect(columns.map(({ col, tbl }) => `${tbl}.${col}`).toSorted()).toEqual([
      'doubtful_mail_items.item_id',
      'doubtful_mail_items.mail_id',
      'doubtful_mail_items.title',
      'doubtful_mails.done_at',
      'doubtful_mails.id',
      'doubtful_mails.moment',
      'doubtful_mails.sent_at',
    ])
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(path.join(import.meta.dirname, '../drizzle/0127_add_doubtful_mail.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
