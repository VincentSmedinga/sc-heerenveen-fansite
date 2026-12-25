import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  auditLog,
  doubtfulMailItems,
  doubtfulMails,
  feeds,
  hiddenStories,
  importRuns,
  itemClubs,
  items,
  readerMessages,
  sources,
} from '@fansite/db/schema'
import { createTestDatabase, untilOneWaits } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestServer } from './test-server.ts'

import { cleanUpItems, describeCleanUpItems, keepIrrelevantDays } from './clean-up-items.ts'
import { runImport } from './import-feeds.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

type ItemValues = Partial<typeof items.$inferInsert>
type TestSource = { feedId: number; sourceId: number }

const now = new Date('2026-12-23T00:00:00Z')
const day = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(now.getTime() - days * day)
// Listed last well over the two weeks ago.
const old = daysAgo(20)

let database: TestDatabase
let paper: TestSource
let userId: number
let keys = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of [doubtfulMails, sources, auditLog, adminUsers, importRuns]) {
    await database.db.delete(table)
  }

  const [user] = await database.db
    .insert(adminUsers)
    .values({ email: 'sanne@example.org', role: 'owner' })
    .$returningId()

  userId = user!.id
  paper = await addSource('krant.test')
})

/** An irrelevant item that its feed last listed long ago, unless `values` say otherwise. */
async function addItem({ feedId, sourceId }: TestSource, values: ItemValues = {}) {
  keys += 1

  const [item] = await database.db
    .insert(items)
    .values({
      feedId,
      key: `key-${keys}`,
      lastSeenAt: old,
      publishedAt: old,
      relevance: 'irrelevant',
      sourceId,
      title: `Headline ${keys}`,
      url: `https://krant.test/${keys}`,
      ...values,
    })
    .$returningId()

  return item!.id
}

/** A source with one feed, which listed something just now, so it may lose items. */
async function addSource(domain: string, values: Partial<typeof sources.$inferInsert> = {}): Promise<TestSource> {
  const [source] = await database.db
    .insert(sources)
    .values({ domain, kind: 'news', name: domain, ...values })
    .$returningId()
  const sourceId = source!.id
  const [feed] = await database.db
    .insert(feeds)
    .values({ filter: 'club', sourceId, url: `https://${domain}/rss` })
    .$returningId()
  const added = { feedId: feed!.id, sourceId }

  await addItem(added, { lastSeenAt: now, relevance: 'relevant', title: `Fresh at ${domain}` })

  return added
}

/** The numbers of the items that are there, without the fresh one of each source. */
async function left() {
  const found = await database.db.select({ id: items.id, title: items.title }).from(items).orderBy(items.id)

  return found.filter((item) => !item.title.startsWith('Fresh at ')).map((item) => item.id)
}

const cleanUp = (options?: { batchSize?: number }) => cleanUpItems(database.db, now, options)

describe('the clean-up of irrelevant stories', () => {
  it('removes an irrelevant item that the feed last listed more than 14 days ago, with its clubs', async () => {
    const gone = await addItem(paper)
    const onTheDay = await addItem(paper, { lastSeenAt: daysAgo(keepIrrelevantDays) })
    const recent = await addItem(paper, { lastSeenAt: daysAgo(keepIrrelevantDays - 1) })

    await database.db.insert(itemClubs).values([
      { club: 'Ajax', itemId: gone },
      { club: 'Ajax', itemId: recent },
    ])

    expect(await cleanUp()).toEqual({ items: 1, stories: 1 })
    expect(await left()).toEqual([onTheDay, recent])
    expect((await database.db.select().from(itemClubs)).map((row) => row.itemId)).toEqual([recent])
  })

  it('counts from the last time the feed listed it, not from the publication', async () => {
    const listed = await addItem(paper, { lastSeenAt: now, publishedAt: daysAgo(400) })

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([listed])
  })

  it.each<[string, ItemValues]>([
    ['relevant', { relevance: 'relevant' }],
    ['doubtful', { relevance: 'doubtful' }],
    ['approved', { approvedAt: old }],
    ['hidden', { hiddenAt: old }],
    ['listed recently', { lastSeenAt: daysAgo(1) }],
  ])('keeps the whole story when one version is %s', async (_name, values) => {
    const versions = [
      await addItem(paper, { threadKey: 'story' }),
      await addItem(paper, { ...values, threadKey: 'story' }),
    ]

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual(versions)
  })

  it('keeps a story of which a version was in a mail about doubtful items', async () => {
    const versions = [await addItem(paper, { threadKey: 'story' }), await addItem(paper, { threadKey: 'story' })]
    const [mail] = await database.db.insert(doubtfulMails).values({ moment: '2026-12-01 07:00' }).$returningId()

    await database.db.insert(doubtfulMailItems).values({ itemId: versions[1]!, mailId: mail!.id, title: 'x' })

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual(versions)
  })

  it.each(['item.approve', 'item.unapprove', 'item.hide', 'item.show'] as const)(
    'keeps a story with the line %s in the log of the admin',
    async (action) => {
      const versions = [await addItem(paper, { threadKey: 'story' }), await addItem(paper, { threadKey: 'story' })]

      await database.db.insert(auditLog).values({ action, createdAt: old, itemId: versions[0]!, userId })

      expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
      expect(await left()).toEqual(versions)
    },
  )

  it('keeps nothing for a line about something else with the same number', async () => {
    const item = await addItem(paper)

    await database.db.insert(auditLog).values({ action: 'match.edit', createdAt: old, itemId: item, userId })

    expect(await cleanUp()).toEqual({ items: 1, stories: 1 })
  })

  it('keeps a story that an editor hid, also at another paper of the publisher', async () => {
    const local = await addSource('lokaal.test', { publisher: 'uitgever' })
    const national = await addSource('landelijk.test', { publisher: 'uitgever' })
    const kept = await addItem(local, { threadKey: 'hidden-story' })

    await database.db.insert(hiddenStories).values({
      hiddenAt: old,
      hiddenBy: userId,
      hiddenReason: '',
      sourceId: national.sourceId,
      threadKey: 'hidden-story',
    })

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([kept])
  })

  it('keeps a story that is relevant at another paper of the publisher', async () => {
    const local = await addSource('lokaal.test', { publisher: 'uitgever' })
    const national = await addSource('landelijk.test', { publisher: 'uitgever' })
    const versions = [
      await addItem(local, { threadKey: 'story' }),
      await addItem(national, { lastSeenAt: now, relevance: 'relevant', threadKey: 'story' }),
    ]

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual(versions)
  })

  it('removes a story of two papers of a publisher at once, and leaves the key of another source', async () => {
    const local = await addSource('lokaal.test', { publisher: 'uitgever' })
    const national = await addSource('landelijk.test', { publisher: 'uitgever' })

    await addItem(local, { threadKey: 'story' })
    await addItem(national, { threadKey: 'story' })
    // Without a publisher the same key is another story, which stays with its relevant item.
    const other = [
      await addItem(paper, { threadKey: 'story' }),
      await addItem(paper, { relevance: 'relevant', threadKey: 'story' }),
    ]

    expect(await cleanUp({ batchSize: 1 })).toEqual({ items: 2, stories: 1 })
    expect(await left()).toEqual(other)
  })

  it('keeps everything of a source that is switched off', async () => {
    const off = await addSource('uit.test', { enabled: false })
    const item = await addItem(off)

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([item])
  })

  it('keeps a story with a version at a source that is switched off', async () => {
    const off = await addSource('uit.test', { enabled: false, publisher: 'uitgever' })
    const on = await addSource('aan.test', { publisher: 'uitgever' })
    const versions = [await addItem(off, { threadKey: 'story' }), await addItem(on, { threadKey: 'story' })]

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual(versions)
  })

  it('keeps everything of a feed that fails', async () => {
    const item = await addItem(paper)

    await database.db.update(feeds).set({ failuresInARow: 1 }).where(eq(feeds.id, paper.feedId))

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([item])
  })

  it('keeps everything of a feed that listed nothing for 14 days, such as one that never changes', async () => {
    const item = await addItem(paper, { lastSeenAt: daysAgo(40) })

    // The newest the feed listed is also more than two weeks old.
    await database.db
      .update(items)
      .set({ lastSeenAt: daysAgo(keepIrrelevantDays + 1) })
      .where(eq(items.title, 'Fresh at krant.test'))

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([item])
  })

  it.each([
    ['fails', { failuresInARow: 1 }],
    ['listed nothing', {}],
  ])('keeps everything of a source when another of its feeds %s', async (_name, values) => {
    const item = await addItem(paper)

    await database.db
      .insert(feeds)
      .values({ ...values, filter: 'club', sourceId: paper.sourceId, url: 'https://krant.test/sport' })

    expect(await cleanUp()).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([item])
  })

  it('removes every story in batches, each story whole', async () => {
    await addItem(paper, { threadKey: 'one' })
    await addItem(paper, { threadKey: 'two' })
    await addItem(paper, { threadKey: 'one' })
    await addItem(paper)
    await addItem(paper, { threadKey: 'one' })

    expect(await cleanUp({ batchSize: 1 })).toEqual({ items: 5, stories: 3 })
    expect(await left()).toEqual([])
  })

  it('keeps a story that an editor approves while the clean-up runs', async () => {
    const versions = [await addItem(paper, { threadKey: 'story' }), await addItem(paper, { threadKey: 'story' })]
    const editor = await holdEdit(versions[1]!, { approvedAt: now, approvedBy: userId })
    const cleaning = cleanUp()

    await untilOneWaits(database.pool)
    await editor.commit()

    expect(await cleaning).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual(versions)
  })

  it('keeps a story that an editor hides while the clean-up runs', async () => {
    const item = await addItem(paper)
    const editor = await holdEdit(item, { hiddenAt: now, hiddenBy: userId })
    const cleaning = cleanUp()

    await untilOneWaits(database.pool)
    await editor.commit()

    expect(await cleaning).toEqual({ items: 0, stories: 0 })
    expect(await left()).toEqual([item])
  })

  it('stops with a warning at a failure, and says what it removed before it', async () => {
    await addItem(paper)
    await addItem(paper)

    let batches = 0
    const failing = new Proxy(database.db, {
      get(target, property) {
        if (property === 'transaction') {
          return (run: Parameters<typeof target.transaction>[0]) => {
            batches += 1

            return batches === 1
              ? target.transaction(run)
              : Promise.reject(Object.assign(new Error('a headline'), { code: 'ER_LOCK_DEADLOCK' }))
          }
        }

        const value = Reflect.get(target, property) as unknown

        return typeof value === 'function' ? value.bind(target) : value
      },
    })
    const report = await cleanUpItems(failing, now, { batchSize: 1 })

    expect(report).toEqual({ items: 1, problem: 'ER_LOCK_DEADLOCK', stories: 1 })
    expect(describeCleanUpItems(report)).toEqual([
      'Irrelevant items: 1 removed, of 1 stories',
      'Irrelevant items: warning, clean-up stopped (ER_LOCK_DEADLOCK)',
    ])
  })

  it('says nothing when there was nothing to remove', () => {
    expect(describeCleanUpItems({ items: 0, stories: 0 })).toEqual([])
  })
})

/** An editor whose change to an item is made and not yet committed. */
async function holdEdit(id: number, values: ItemValues) {
  let release = () => {}
  let changed = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  const made = new Promise<void>((resolve) => (changed = resolve))
  const done = database.db.transaction(async (transaction) => {
    await transaction.update(items).set(values).where(eq(items.id, id))
    changed()
    await released
  })

  await made

  return {
    commit() {
      release()

      return done
    },
  }
}

describe('the clean-up in the import', () => {
  const servers: TestServer[] = []
  const entry = (guid: string, title: string, published: string) =>
    `<item><title>${title}</title><link>https://krant.test/${guid}</link><guid isPermaLink="false">${guid}</guid><pubDate>${published}</pubDate></item>`
  const rss = (...entries: string[]) =>
    reply(
      200,
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Feed</title>${entries.join('')}</channel></rss>`,
      {
        'Content-Type': 'text/xml; charset=utf-8',
      },
    )
  const transfer = entry('transfer', 'Ajax haalt een nieuwe spits', 'Tue, 01 Dec 2026 12:00:00 GMT')
  const other = entry('other', 'PSV wint weer', 'Tue, 22 Dec 2026 12:00:00 GMT')

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => server.close()))
  })

  async function run(at: Date, ...entries: string[]) {
    return (await output(at, ...entries)).filter((line) => line.startsWith('Irrelevant items'))
  }

  async function output(at: Date, ...entries: string[]) {
    const lines: string[] = []
    const server = await startServer({ '/rss/': rss(...entries) })

    servers.push(server)
    await database.db
      .update(feeds)
      .set({ url: `${server.origin}/rss/` })
      .where(eq(feeds.id, paper.feedId))

    expect(
      await runImport(database.url, {
        clock: () => at,
        doubtfulMail: { env: {} },
        makeFetcher: () => fetcherFor(servers),
        wikipediaOrigin: null,
        write: (line) => lines.push(line),
      }),
    ).toBe(0)

    return lines
  }

  const stored = () => database.db.select().from(items).where(eq(items.key, 'transfer'))

  it('removes the messages of visitors of a year old with the first run of the day (issue 2579)', async () => {
    const add = () =>
      database.db.insert(readerMessages).values({ form: 'help', message: 'Een oud bericht.', sentAt: daysAgo(400) })
    const messages = (lines: string[]) => lines.filter((line) => line.startsWith('Reader messages'))

    await database.db.delete(importRuns)
    await add()

    expect(messages(await output(now, other))).toEqual(['Reader messages: 1 removed'])
    expect(await database.db.select().from(readerMessages)).toEqual([])

    await add()

    expect(messages(await output(new Date(now.getTime() + 60 * 60 * 1000), other))).toEqual([])
    expect(await database.db.select().from(readerMessages)).toHaveLength(1)
    await database.db.delete(readerMessages)
  })

  it('runs once a day, after the feeds, and an item that returns is judged again', async () => {
    expect(await run(daysAgo(20), transfer)).toEqual([])
    // The feed no longer lists it, and two weeks are not over.
    expect(await run(daysAgo(10), other)).toEqual([])
    expect(await stored()).toHaveLength(1)

    // Two weeks are over, but another run started today already.
    await database.db.insert(importRuns).values({ startedAt: now })

    expect(await run(new Date(now.getTime() + 60 * 60 * 1000), other)).toEqual([])
    expect(await stored()).toHaveLength(1)

    await database.db.delete(importRuns)

    expect(await run(new Date(now.getTime() + 2 * 60 * 60 * 1000), other)).toEqual([
      'Irrelevant items: 1 removed, of 1 stories',
    ])
    expect(await stored()).toEqual([])

    await run(new Date(now.getTime() + 3 * 60 * 60 * 1000), other, transfer)

    expect(await stored()).toMatchObject([{ publishedAt: new Date('2026-12-01T12:00:00Z'), relevance: 'irrelevant' }])
  })
})
