import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { rememberHiddenStory } from './hidden-stories.ts'
import { adminUsers, hiddenStories, sources } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

const hiddenAt = new Date('2026-12-16T10:00:00Z')

beforeEach(async () => {
  database = await createTestDatabase()
})

afterEach(async () => {
  await database?.drop()
})

/** A source and an account, which a row of the table needs. */
async function addSourceAndEditor() {
  const [source] = await database.db
    .insert(sources)
    .values({ domain: 'krant.test', kind: 'news', name: 'Krant' })
    .$returningId()
  const [editor] = await database.db
    .insert(adminUsers)
    .values({ email: 'jelle@example.org', role: 'editor' })
    .$returningId()

  return { hiddenBy: editor?.id ?? 0, sourceId: source?.id ?? 0 }
}

describe('the migration of the hidden stories (#2147)', () => {
  it('keeps one row for a source and a key, with the latest hide, and tells keys apart by case', async () => {
    const { hiddenBy, sourceId } = await addSourceAndEditor()
    const remember = (threadKey: string, hiddenReason: string) =>
      rememberHiddenStory(database.db, { sourceId, threadKey }, { hiddenAt, hiddenBy, hiddenReason })

    await remember('~Code', 'Eerst')
    await remember('~Code', 'Daarna')
    await remember('~code', 'Ander')

    expect(
      (await database.db.select().from(hiddenStories))
        .map((row) => [row.threadKey, row.hiddenReason])
        .toSorted((one, other) => one[0]!.localeCompare(other[0]!, 'en', { caseFirst: 'upper' })),
    ).toEqual([
      ['~Code', 'Daarna'],
      ['~code', 'Ander'],
    ])
  })

  it('takes a row away with its source', async () => {
    const { hiddenBy, sourceId } = await addSourceAndEditor()

    await rememberHiddenStory(database.db, { sourceId, threadKey: '~code' }, { hiddenAt, hiddenBy, hiddenReason: 'X' })
    await database.pool.query('DELETE FROM sources')

    expect(await database.db.select().from(hiddenStories)).toEqual([])
  })

  it('can run again after it stopped halfway', async () => {
    const statements = readFileSync(path.join(import.meta.dirname, '../drizzle/0129_add_hidden_stories.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '')

    for (const statement of statements) {
      await database.pool.query(statement)
    }
  })
})
