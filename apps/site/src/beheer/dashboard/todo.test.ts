import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  feeds,
  importAlerts,
  persons,
  readerMessages,
  sources,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { readTasks } from './todo'

const now = new Date('2027-01-01T11:00:00Z')

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database.drop()
})

beforeEach(async () => {
  for (const table of [
    supporterStories,
    supporters,
    persons,
    readerMessages,
    importAlerts,
    feeds,
    sources,
    adminUsers,
  ]) {
    await database.db.delete(table)
  }
})

async function addFeed(name: string, enabled: boolean) {
  const [source] = await database.db
    .insert(sources)
    .values({ domain: `${name.toLowerCase()}.example.org`, enabled, kind: 'news', name })
  const [feed] = await database.db
    .insert(feeds)
    .values({ sourceId: source.insertId, url: `https://${name.toLowerCase()}.example.org/rss` })

  return feed.insertId
}

const alert = (subject: string, since: string) => ({
  failingSince: new Date(since),
  failuresInARow: 3,
  lastError: 'HTTP 503',
  subject,
})

describe('readTasks', () => {
  it('has nothing to do in an empty database', async () => {
    expect(await readTasks(database.db, 'owner', now)).toEqual([])
  })

  it('lists the failing imports for the owner only, without a source that is off or a past season', async () => {
    const on = await addFeed('Testkrant', true)
    const off = await addFeed('Uitgezet', false)

    await database.db
      .insert(importAlerts)
      .values([
        alert(`feed:${on}`, '2026-12-31T13:10:00Z'),
        alert(`feed:${off}`, '2026-12-31T13:10:00Z'),
        alert('matches:2025/26', '2026-12-30T13:10:00Z'),
        alert('backup', '2026-12-28T02:00:00Z'),
      ])

    expect(await readTasks(database.db, 'owner', now)).toEqual([
      {
        href: '/bronnen',
        label: 'De back-up van de database mislukt',
        moment: 'sinds 28 december 2026 03:00',
        tag: 'Storing',
        tone: 'attention',
      },
      {
        href: '/bronnen',
        label: 'De feed van Testkrant mislukt',
        moment: 'sinds gisteren 14:10',
        tag: 'Storing',
        tone: 'attention',
      },
    ])
    expect(await readTasks(database.db, 'editor', now)).toEqual([])
  })

  it('tells how old the oldest open message is and when the oldest waiting story was sent', async () => {
    await database.db.insert(readerMessages).values(
      ['2026-12-30T11:00:00Z', '2026-12-31T11:00:00Z'].map((sentAt) => ({
        email: 'test@example.org',
        form: 'contact' as const,
        message: 'Hallo',
        name: 'Test',
        sentAt: new Date(sentAt),
      })),
    )
    const [supporter] = await database.db
      .insert(supporters)
      .values({ email: 'fan@example.org', screenName: 'Testfan', screenNameKey: 'testfan' })

    const [person] = await database.db.insert(persons).values({ name: 'Testspeler' })

    await database.db.insert(supporterStories).values({
      personId: person.insertId,
      status: 'waiting',
      submittedAt: new Date('2026-12-31T09:00:00Z'),
      supporterId: supporter.insertId,
      text: 'Een verzonnen stukje.',
    })

    expect((await readTasks(database.db, 'editor', now)).map(({ label, moment, tag }) => [tag, label, moment])).toEqual(
      [
        ['Wacht op jou', '2 berichten van bezoekers', 'oudste 2 dagen'],
        ['Wacht op jou', '1 stukje van Fan ’e tribune', 'van gisteren'],
      ],
    )
  })
})
