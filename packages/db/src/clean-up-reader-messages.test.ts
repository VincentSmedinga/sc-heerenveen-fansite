import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { cleanUpReaderMessages } from './clean-up-reader-messages.ts'
import { readerMessages } from './schema.ts'
import { createTestDatabase, type TestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

describe('cleanUpReaderMessages', () => {
  it('removes what was sent more than a year ago, open or handled, and no other message', async () => {
    const add = (message: string, sentAt: string, handledAt: null | string = null) =>
      database.db.insert(readerMessages).values({
        form: 'help',
        handledAt: handledAt === null ? null : new Date(handledAt),
        message,
        sentAt: new Date(sentAt),
      })

    await add('oud en open', '2025-12-25T11:59:59Z')
    await add('oud en afgehandeld', '2025-01-01T00:00:00Z', '2026-12-01T00:00:00Z')
    await add('precies een jaar', '2025-12-25T12:00:00Z')
    await add('nieuw', '2026-12-25T00:00:00Z')

    expect(await cleanUpReaderMessages(database.db, new Date('2026-12-25T12:00:00Z'))).toBe(2)

    const left = await database.db.select().from(readerMessages)

    expect(left.map(({ message }) => message).toSorted()).toEqual(['nieuw', 'precies een jaar'])
  })
})
