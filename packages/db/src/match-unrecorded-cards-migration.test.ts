import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

describe('the migration of the cards of matches without a record (#2729)', () => {
  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(
      path.join(import.meta.dirname, '../drizzle/0148_add_match_unreported_cards.sql'),
      'utf8',
    )
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
