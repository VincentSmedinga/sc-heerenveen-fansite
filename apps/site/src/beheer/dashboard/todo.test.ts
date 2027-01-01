import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  feeds,
  importAlerts,
  persons,
  readerMessages,
  siteStatus,
  sources,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { saveMeasurement } from '@fansite/db/site-status'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { readSiteStatusPage } from '../site-status-page'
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
    siteStatus,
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

/** The tasks as the start page reads them: how the site runs is read for the owner only. */
const tasksFor = async (role: 'editor' | 'owner') =>
  readTasks(database.db, role === 'owner' ? await readSiteStatusPage(database.db, now) : undefined, now)

describe('readTasks', () => {
  it('has nothing to do in an empty database', async () => {
    expect(await tasksFor('owner')).toEqual([])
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

    expect(await tasksFor('owner')).toEqual([
      {
        href: '/beheer/stand',
        label: 'De back-up van de database mislukt',
        moment: 'sinds 28 december 2026 03:00',
        tag: 'Storing',
        tone: 'attention',
      },
      {
        href: '/beheer/stand',
        label: 'De feed van Testkrant mislukt',
        moment: 'sinds gisteren 14:10',
        tag: 'Storing',
        tone: 'attention',
      },
    ])
    expect(await tasksFor('editor')).toEqual([])
  })

  it('lists what is wrong with the server for the owner, after the failing imports', async () => {
    const on = await addFeed('Testkrant', true)
    const at = new Date('2027-01-01T10:45:00Z')

    await database.db.insert(importAlerts).values([alert(`feed:${on}`, '2026-12-31T13:10:00Z')])
    await saveMeasurement(database.db, 'memory', { limit: 100, used: 83 }, at)
    await saveMeasurement(database.db, 'storage', { limit: 100, used: 86 }, at)
    await saveMeasurement(database.db, 'backup', { dumps: [{ bytes: 1, takenAt: '2026-12-30T02:47:00.000Z' }] }, at)

    expect((await tasksFor('owner')).map(({ href, label, moment, tag }) => [href, tag, label, moment])).toEqual([
      ['/beheer/stand', 'Storing', 'De feed van Testkrant mislukt', 'sinds gisteren 14:10'],
      ['/beheer/stand', 'Storing', 'De back-up van de database is niet gemaakt', 'sinds 30 december 2026 03:47'],
      ['/beheer/stand', 'Storing', 'Geheugen van de server voor 83% vol', 'gemeten om 11:45'],
      ['/beheer/stand', 'Storing', 'Opslag op de server voor 86% vol', 'gemeten om 11:45'],
    ])
    expect(await tasksFor('editor')).toEqual([])
  })

  it('lists a failed deploy and a release without lines for the owner only', async () => {
    const at = '2027-01-01T10:10:00.000Z'
    const sha = 'a'.repeat(40)

    await saveMeasurement(
      database.db,
      'github',
      {
        checkedAt: at,
        checks: 'passed',
        deploys: { acceptance: null, production: { at, seen: '1-1', state: 'failed' }, storybook: null },
        environment: 'production',
        main: { sha, version: '1.0.0' },
        pullRequests: { dependabot: 0, open: 0 },
        release: { changes: 6, number: 5, version: '99.0.0' },
        running: null,
      },
      now,
    )

    expect((await tasksFor('owner')).map(({ href, label, moment, tag }) => [href, tag, label, moment])).toEqual([
      ['/beheer/stand', 'Storing', 'De deploy naar productie is mislukt', 'sinds vandaag 11:10'],
      ['/beheer/stand', 'Wacht op jou', 'Versie 99.0.0 wacht op regels voor Updates', '6 wijzigingen'],
    ])
    expect(await tasksFor('editor')).toEqual([])
  })

  it('lists old figures instead of what they said', async () => {
    const at = new Date('2027-01-01T08:15:00Z')

    await saveMeasurement(database.db, 'storage', { limit: 100, used: 86 }, at)
    await saveMeasurement(database.db, 'backup', { dumps: [] }, at)

    expect((await tasksFor('owner')).map(({ label, moment }) => [label, moment])).toEqual([
      ['De stand van de site is niet bijgewerkt', 'sinds vandaag 09:15'],
    ])
  })

  it('lists a failed backup once, also without a dump of last night', async () => {
    await database.db.insert(importAlerts).values([alert('backup', '2026-12-31T02:00:00Z')])
    await saveMeasurement(database.db, 'backup', { dumps: [] }, now)

    expect((await tasksFor('owner')).map(({ label }) => label)).toEqual(['De back-up van de database mislukt'])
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

    expect((await tasksFor('editor')).map(({ label, moment, tag }) => [tag, label, moment])).toEqual([
      ['Wacht op jou', '2 berichten van bezoekers', 'oudste 2 dagen'],
      ['Wacht op jou', '1 stukje van Fan ’e tribune', 'van gisteren'],
    ])
  })
})
