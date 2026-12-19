import type { FeedFilter, SourceKind } from '@fansite/db/schema'
import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { newLines } from '@fansite/db/doubtful-mail'
import {
  forgetHiddenStory,
  lockEveryHiddenStory,
  lockHiddenStories,
  rememberHiddenStory,
} from '@fansite/db/hidden-stories'
import { countArchiveItems, listArchivePage, listRecentItems } from '@fansite/db/queries'
import {
  adminUsers,
  auditLog,
  feeds,
  importResults,
  itemClubs,
  items,
  leagueResults,
  matches,
  sourceClubs,
  sources,
} from '@fansite/db/schema'
import { seedSources } from '@fansite/db/seed'
import { createTestDatabase, untilOneWaits } from '@fansite/db/test-database'
import { eq, inArray } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { MatchDay } from './relevance.ts'
import type { Handler, TestServer } from './test-server.ts'

import { formatReport, importFeed, importFeeds, listFeedsToImport } from './import-feeds.ts'
import { startRun } from './run-log.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

const firstRun = new Date('2026-10-22T10:00:00Z')
const secondRun = new Date('2026-10-22T11:00:00Z')

const recording = readFileSync(new URL('./fixtures/lc-sc-heerenveen.xml', import.meta.url), 'utf8')

const xml = { 'Content-Type': 'text/xml; charset=utf-8' }

let database: TestDatabase
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM sources')
  // After the sources: an item that is hidden refers to the account of the editor.
  await database.pool.query('DELETE FROM admin_users')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM league_results')
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/** Puts a source with a feed in the register and gives the feed as the importer reads it. */
async function addFeed(
  url: string,
  {
    domain = 'krant.test',
    enabled = true,
    filter = 'none' as FeedFilter,
    kind = 'news' as SourceKind,
    local = false,
    publisher = null as null | string,
    slug = null as null | string,
  } = {},
) {
  const [source] = await database.db
    .insert(sources)
    .values({ domain, enabled, kind, local, name: domain, publisher, slug })
    .$returningId()
  const [feed] = await database.db
    .insert(feeds)
    .values({ filter, sourceId: source?.id ?? 0, url })
    .$returningId()

  return storedFeed(feed?.id ?? 0)
}

/** The clubs of each item, by the key of the item, in alphabetical order. */
async function clubsByKey() {
  const rows = await database.db
    .select({ club: itemClubs.club, key: items.key })
    .from(items)
    .leftJoin(itemClubs, eq(itemClubs.itemId, items.id))
    .orderBy(itemClubs.club)
  const byKey: Record<string, string[]> = {}

  for (const { club, key } of rows) {
    byKey[key] = [...(byKey[key] ?? []), ...(club === null ? [] : [club])]
  }

  return byKey
}

/** An item of that feed. */
function entry(
  key: string,
  {
    link = `https://krant.test/${key}`,
    premium = 'false',
    pubDate = 'Tue, 20 Oct 2026 11:58:00 GMT',
    title = `Kop ${key}`,
  } = {},
) {
  return `<item><title>${title}</title><link>${link}</link><guid isPermaLink="false">${key}</guid><pubDate>${pubDate}</pubDate><premium>${premium}</premium></item>`
}

/** A feed with these items, as the Leeuwarder Courant writes one. */
function feedWith(...entries: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Een feed</title>${entries.join('')}</channel></rss>`
}

/**
 * Starts a web server on this computer that serves the feed at `/rss/`. The tests ask no real
 * site.
 */
async function serve(body: Handler | string, routes: Record<string, Handler> = {}) {
  const handler = typeof body === 'string' ? reply(200, body, xml) : body
  const server = await startServer({ '/rss/': handler, ...routes })

  servers.push(server)

  return server
}

async function storedFeed(id: number) {
  const [feed] = await database.db.select().from(feeds).where(eq(feeds.id, id))

  if (feed === undefined) {
    throw new Error(`There is no feed ${id}`)
  }

  return feed
}

const itemsInDatabase = () => database.db.select().from(items).orderBy(items.id)

/** Reads every feed as a run of the import does, at the time of the first run. */
async function importAll() {
  const runId = await startRun(database.db, firstRun)

  return importFeeds(database.db, fetcherFor(servers), { clock: () => firstRun, runId })
}

describe('importing the recording of the Leeuwarder Courant', () => {
  it('stores its 50 items with the headline, the link, the key, the time and the paywall', async () => {
    const server = await serve(recording)
    const feed = await addFeed(`${server.origin}/rss/`)

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ added: 50, kind: 'imported', skipped: [], unchanged: 0, updated: 0 })

    const rows = await itemsInDatabase()

    expect(rows).toHaveLength(50)
    expect(rows[0]).toMatchObject({
      feedId: feed.id,
      key: 'ece-auto-gen-e4f92d18-606d-4257-a39d-2aa94fc86481',
      paywalled: false,
      publishedAt: new Date('2026-10-20T11:58:00Z'),
      sourceId: feed.sourceId,
      title: 'Timo Zaal verkast naar Zweedse club & nieuwe aflevering van Omroep Abe',
      url: 'https://www.lc.nl/sport/sc-heerenveen/timo-zaal-verkast-naar-zweedse-club-nieuwe-aflevering-van-omroep-abe/160235181.html',
    })
    expect(rows.filter((row) => row.paywalled)).toHaveLength(8)
    expect(rows.every((row) => row.firstSeenAt.getTime() === firstRun.getTime())).toBe(true)
    expect(rows.every((row) => row.lastSeenAt.getTime() === firstRun.getTime())).toBe(true)
  })

  it('makes no duplicates when it runs twice, and only moves the time we last saw each item', async () => {
    const server = await serve(recording)
    const feed = await addFeed(`${server.origin}/rss/`)
    const fetcher = fetcherFor(servers)

    await importFeed(database.db, fetcher, feed, firstRun)
    const second = await importFeed(database.db, fetcher, feed, secondRun)

    expect(second).toMatchObject({ added: 0, kind: 'imported', skipped: [], unchanged: 50, updated: 0 })

    const rows = await itemsInDatabase()

    expect(rows).toHaveLength(50)
    expect(rows.every((row) => row.firstSeenAt.getTime() === firstRun.getTime())).toBe(true)
    expect(rows.every((row) => row.lastSeenAt.getTime() === secondRun.getTime())).toBe(true)
  })

  it('stores nothing the source did not allow, even when the feed has it', async () => {
    const server = await serve(
      feedWith(
        '<item><title>Een kop</title><link>https://krant.test/een</link><guid>g1</guid><pubDate>Tue, 20 Oct 2026 11:58:00 GMT</pubDate>' +
          '<description>GEHEIME-INTRO</description><category>GEHEIME-CATEGORIE</category>' +
          '<enclosure url="https://krant.test/GEHEIME-AFBEELDING.jpg" length="0" type="image/jpeg"/>' +
          '<dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">GEHEIME-AUTEUR</dc:creator></item>',
      ),
    )
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const [everything] = await database.pool.query('SELECT * FROM items')

    expect(JSON.stringify(everything)).toContain('Een kop')
    expect(JSON.stringify(everything)).not.toContain('GEHEIME')
  })
})

describe('importing the recording of Voetbal International', () => {
  const viRecording = readFileSync(new URL('./fixtures/vi-sc-heerenveen.xml', import.meta.url), 'utf8')

  it('stores its 24 items, with the paywall from the pro category and nothing else of the feed', async () => {
    const server = await serve(viRecording)
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'www.vi.nl' })

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ added: 24, kind: 'imported', skipped: [], unchanged: 0, updated: 0 })

    const rows = await itemsInDatabase()

    expect(rows).toHaveLength(24)
    expect(rows[0]).toMatchObject({
      key: 'www.vi.nl-news-2149501',
      paywalled: true,
      publishedAt: new Date('2026-10-21T13:00:00Z'),
      sourceId: feed.sourceId,
    })
    expect(rows.filter((row) => row.paywalled)).toHaveLength(5)
    expect(JSON.stringify(rows)).not.toContain('PRO')
  })

  it('makes no duplicates when it runs twice, and updates a headline that changed', async () => {
    const server = await serve(viRecording)
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'www.vi.nl' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const changed = await serve(viRecording.replace('Drie conclusies na PSV-SC Heerenveen', 'Vier conclusies'))

    await database.db
      .update(feeds)
      .set({ url: `${changed.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    const second = await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

    expect(second).toMatchObject({ added: 0, unchanged: 23, updated: 1 })
    expect(await itemsInDatabase()).toHaveLength(24)
  })

  it('keeps the premium element for another source and ignores the pro category there', async () => {
    const server = await serve(viRecording)
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'krant.test' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect((await itemsInDatabase()).some((row) => row.paywalled)).toBe(false)
  })
})

describe('an item that is already known', () => {
  async function importTwice(before: string, after: string) {
    const first = await serve(before)
    const feed = await addFeed(`${first.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const second = await serve(after)

    await database.db
      .update(feeds)
      .set({ url: `${second.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    return importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)
  }

  it('gets the new headline when the source changes it, and stays one item', async () => {
    const report = await importTwice(
      feedWith(entry('g1', { title: 'Oude kop' }), entry('g2')),
      feedWith(entry('g1', { title: 'Nieuwe kop' }), entry('g2')),
    )

    expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 1 })

    const rows = await itemsInDatabase()

    expect(rows.map((row) => row.title)).toEqual(['Nieuwe kop', 'Kop g2'])
    expect(rows[0]?.firstSeenAt).toEqual(firstRun)
    expect(rows[0]?.lastSeenAt).toEqual(secondRun)
  })

  it.each([
    ['link', entry('g1', { link: 'https://krant.test/nieuw' }), { url: 'https://krant.test/nieuw' }],
    ['paywall', entry('g1', { premium: 'true' }), { paywalled: true }],
    [
      'time',
      entry('g1', { pubDate: 'Wed, 21 Oct 2026 08:00:00 GMT' }),
      { publishedAt: new Date('2026-10-21T08:00:00Z') },
    ],
  ])('gets the new %s when the source changes it', async (_, changed, expected) => {
    const report = await importTwice(feedWith(entry('g1')), feedWith(changed))

    expect(report).toMatchObject({ added: 0, unchanged: 0, updated: 1 })
    expect((await itemsInDatabase())[0]).toMatchObject(expected)
  })

  it('is added to by a new item, and stays when it is no longer in the feed', async () => {
    const report = await importTwice(feedWith(entry('g1'), entry('g2')), feedWith(entry('g3'), entry('g2')))

    expect(report).toMatchObject({ added: 1, unchanged: 1, updated: 0 })

    const rows = await itemsInDatabase()

    expect(rows.map((row) => row.key)).toEqual(['g1', 'g2', 'g3'])
    // g1 was not in the feed the second time, so we did not see it then.
    expect(rows[0]?.lastSeenAt).toEqual(firstRun)
    expect(rows[1]?.lastSeenAt).toEqual(secondRun)
  })

  it('takes the first time we saw it as the time of publication when the feed gives none, and keeps it', async () => {
    const without = entry('g1', { pubDate: 'gisteren' })
    const report = await importTwice(feedWith(without), feedWith(without))

    expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 0 })
    expect((await itemsInDatabase())[0]?.publishedAt).toEqual(firstRun)
  })

  it('gets the time of the source once the source gives one', async () => {
    const report = await importTwice(feedWith(entry('g1', { pubDate: '' })), feedWith(entry('g1')))

    expect(report).toMatchObject({ unchanged: 0, updated: 1 })
    expect((await itemsInDatabase())[0]?.publishedAt).toEqual(new Date('2026-10-20T11:58:00Z'))
  })

  it('tells keys apart that differ only in case', async () => {
    await importTwice(feedWith(entry('Guid-A'), entry('guid-a')), feedWith(entry('Guid-A'), entry('guid-a')))

    expect((await itemsInDatabase()).map((row) => row.key)).toEqual(['Guid-A', 'guid-a'])
  })
})

describe('an item that an editor hid', () => {
  const hiddenAt = new Date('2026-10-22T10:30:00Z')

  /**
   * Imports a feed, hides its item g1 the way the admin does, and imports a feed with `after`
   * in its place.
   */
  async function hideThenImport(before: string, after: string) {
    const first = await serve(before)
    const feed = await addFeed(`${first.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'jelle@example.org', role: 'editor' })
      .$returningId()

    await database.db
      .update(items)
      .set({ hiddenAt, hiddenBy: user?.id ?? 0, hiddenReason: 'Fout in het bericht' })
      .where(eq(items.key, 'g1'))

    const second = await serve(after)

    await database.db
      .update(feeds)
      .set({ url: `${second.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    return importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)
  }

  it('stays hidden, with its reason, when the source offers it again as it was', async () => {
    const report = await hideThenImport(feedWith(entry('g1'), entry('g2')), feedWith(entry('g1'), entry('g2')))

    expect(report).toMatchObject({ added: 0, unchanged: 2, updated: 0 })

    const [hidden] = await itemsInDatabase()

    expect(hidden).toMatchObject({ hiddenAt, hiddenReason: 'Fout in het bericht', key: 'g1' })
    expect(hidden?.hiddenBy).not.toBeNull()
    expect(hidden?.lastSeenAt).toEqual(firstRun)
  })

  it('is not overwritten when the source changes its headline, link, paywall or time, and stays one item', async () => {
    const report = await hideThenImport(
      feedWith(entry('g1', { title: 'Oude kop' }), entry('g2')),
      feedWith(
        entry('g1', {
          link: 'https://krant.test/nieuw',
          premium: 'true',
          pubDate: 'Wed, 21 Oct 2026 08:00:00 GMT',
          title: 'Nieuwe kop',
        }),
        entry('g2'),
      ),
    )

    expect(report).toMatchObject({ added: 0, unchanged: 2, updated: 0 })

    const rows = await itemsInDatabase()

    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      hiddenAt,
      key: 'g1',
      paywalled: false,
      publishedAt: new Date('2026-10-20T11:58:00Z'),
      title: 'Oude kop',
      url: 'https://krant.test/g1',
    })
  })

  it('does not stop the other items of the feed from being updated', async () => {
    const report = await hideThenImport(
      feedWith(entry('g1'), entry('g2')),
      feedWith(entry('g1', { title: 'Nieuwe kop' }), entry('g2', { title: 'Andere kop' }), entry('g3')),
    )

    expect(report).toMatchObject({ added: 1, unchanged: 1, updated: 1 })
    expect((await itemsInDatabase()).map((row) => [row.title, row.hiddenAt])).toEqual([
      ['Kop g1', hiddenAt],
      ['Andere kop', null],
      ['Kop g3', null],
    ])
  })

  it('is updated again once an editor shows it', async () => {
    await hideThenImport(feedWith(entry('g1')), feedWith(entry('g1', { title: 'Nieuwe kop' })))
    await database.db.update(items).set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })

    const third = await serve(feedWith(entry('g1', { title: 'Nieuwe kop' })))

    await database.db.update(feeds).set({ url: `${third.origin}/rss/` })
    await importFeed(
      database.db,
      fetcherFor(servers),
      await storedFeed((await database.db.select().from(feeds))[0]?.id ?? 0),
      secondRun,
    )

    expect((await itemsInDatabase())[0]?.title).toBe('Nieuwe kop')
  })
})

describe('the relevance filter', () => {
  const mixed = () =>
    feedWith(
      entry('club', { title: 'sc Heerenveen wint van Twente' }),
      entry('stad', { title: 'Brand in woning in Heerenveen' }),
      entry('elders', { title: 'Leeuwarden krijgt nieuw museum' }),
      entry('speler', { title: 'Veldman verlengt' }),
    )

  const relevanceByKey = async () =>
    Object.fromEntries((await itemsInDatabase()).map((row) => [row.key, row.relevance]))

  it('keeps every item of a feed with the filter club, with its relevance, and counts them', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({
      added: 4,
      relevance: { doubtful: 2, irrelevant: 1, relevant: 1 },
      skipped: [],
    })
    expect(await relevanceByKey()).toEqual({
      club: 'relevant',
      elders: 'irrelevant',
      speler: 'doubtful',
      stad: 'doubtful',
    })
  })

  it('makes every item of a feed with the filter none relevant, whatever the headline says', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'none' })

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ added: 4, relevance: { doubtful: 0, irrelevant: 0, relevant: 4 } })
    expect((await itemsInDatabase()).every((row) => row.relevance === 'relevant')).toBe(true)
  })

  describe('with a feed without a filter and a feed with the filter club in one source', () => {
    // The headline of `beide` doesn't pass the filter; `alleen` is only in the feed on `club`.
    const clubFeed = () => feedWith(entry('beide', { title: 'Nieuws uit de regio' }))
    const sportFeed = () =>
      feedWith(entry('beide', { title: 'Nieuws uit de regio' }), entry('alleen', { title: 'Leeuwarden krijgt museum' }))

    async function addBoth() {
      const plainServer = await serve(clubFeed())
      const sportServer = await serve(sportFeed())
      const plain = await addFeed(`${plainServer.origin}/rss/`, { filter: 'none' })
      const [sport] = await database.db
        .insert(feeds)
        .values({ filter: 'club', sourceId: plain.sourceId, url: `${sportServer.origin}/rss/` })
        .$returningId()

      return { plain, sport: await storedFeed(sport?.id ?? 0) }
    }

    it.each([
      ['the feed without a filter runs first', true],
      ['the feed with the filter runs first', false],
    ])(
      'keeps an item both offer relevant when %s, and judges an item only the filter feed has',
      async (_name, plainFirst) => {
        const { plain, sport } = await addBoth()
        const order = plainFirst ? [plain, sport, plain, sport] : [sport, plain, sport, plain]

        for (const [index, feed] of order.entries()) {
          await importFeed(database.db, fetcherFor(servers), feed, new Date(firstRun.getTime() + index * 60_000))
          // Once the feed without a filter offered it, the other feed doesn't take it over.
          if (order.slice(0, index + 1).includes(plain)) {
            expect((await relevanceByKey())['beide']).toBe('relevant')
          }
        }

        expect(await relevanceByKey()).toEqual({ alleen: 'irrelevant', beide: 'relevant' })
      },
    )
  })

  it('leaves the value alone when the item comes by again as it was', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(await importFeed(database.db, fetcherFor(servers), feed, secondRun)).toMatchObject({
      added: 0,
      unchanged: 4,
      updated: 0,
    })
  })

  it('judges an item it already has again, so a better rule works on old items', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)
    // The rules were different when these were stored.
    await database.db.update(items).set({ relevance: 'relevant' })

    const report = await importFeed(database.db, fetcherFor(servers), feed, secondRun)

    expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 3 })
    expect(await relevanceByKey()).toEqual({
      club: 'relevant',
      elders: 'irrelevant',
      speler: 'doubtful',
      stad: 'doubtful',
    })
  })

  it('stores the clubs a headline names, also for a feed with the filter none', async () => {
    const server = await serve(
      feedWith(
        entry('een', { title: 'Feyenoord en Ajax spelen gelijk' }),
        entry('twee', { title: 'sc Heerenveen wint' }),
        entry('drie', { title: 'Excelsior Maassluis verrast' }),
      ),
    )
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'none' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(await clubsByKey()).toEqual({ drie: [], een: ['Ajax', 'Feyenoord'], twee: [] })
  })

  it('gives a new title new rows and keeps the rows when nothing changed', async () => {
    const server = await serve(feedWith(entry('een', { title: 'Feyenoord wint' })))
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)
    await importFeed(database.db, fetcherFor(servers), feed, secondRun)

    expect(await clubsByKey()).toEqual({ een: ['Feyenoord'] })

    servers.splice(0).forEach((old) => void old.close())

    const changed = await serve(feedWith(entry('een', { title: 'PSV wint van Vitesse' })))

    await database.db
      .update(feeds)
      .set({ url: `${changed.origin}/rss/` })
      .where(eq(feeds.id, feed.id))
    await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

    expect(await clubsByKey()).toEqual({ een: ['PSV', 'Vitesse'] })
  })

  it('removes the rows of an item that goes', async () => {
    const server = await serve(feedWith(entry('een', { title: 'Feyenoord wint' })))
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)
    await database.pool.query('DELETE FROM items')

    expect(await database.db.select().from(itemClubs)).toEqual([])
  })

  it('follows a feed that is switched to club, and back to none', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)
    await database.db.update(feeds).set({ filter: 'club' }).where(eq(feeds.id, feed.id))
    await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

    expect((await relevanceByKey())['elders']).toBe('irrelevant')

    await database.db.update(feeds).set({ filter: 'none' }).where(eq(feeds.id, feed.id))
    await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

    expect((await relevanceByKey())['elders']).toBe('relevant')
  })

  it('does not change the value of an item that an editor hid', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'jelle@example.org', role: 'editor' })
      .$returningId()

    await database.db
      .update(items)
      .set({ hiddenAt: firstRun, hiddenBy: user?.id ?? 0, hiddenReason: 'Fout in het bericht', relevance: 'relevant' })
      .where(eq(items.key, 'elders'))

    const report = await importFeed(database.db, fetcherFor(servers), feed, secondRun)

    // It is not updated, but the filter's decision is counted, and the log shows it.
    expect(report).toMatchObject({ relevance: { doubtful: 2, irrelevant: 1, relevant: 1 }, updated: 0 })
    expect((await relevanceByKey())['elders']).toBe('relevant')
  })

  it('leaves the approval of an editor as it is when a new run judges the item differently', async () => {
    const server = await serve(mixed())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'jelle@example.org', role: 'editor' })
      .$returningId()
    const approvedAt = new Date('2026-10-22T10:30:00Z')

    await database.db
      .update(items)
      .set({ approvedAt, approvedBy: user?.id ?? 0 })
      .where(eq(items.key, 'elders'))

    // The filter is switched off: the judgement changes to `relevant`. Then it is switched on
    // again: back to `irrelevant`. The approval stays through both runs.
    for (const [filter, relevance] of [
      ['none', 'relevant'],
      ['club', 'irrelevant'],
    ] as const) {
      await database.db.update(feeds).set({ filter }).where(eq(feeds.id, feed.id))
      await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

      expect((await relevanceByKey())['elders']).toBe(relevance)
      expect((await itemsInDatabase()).find((row) => row.key === 'elders')).toMatchObject({
        approvedAt,
        approvedBy: user?.id,
      })
    }
  })

  it('writes the counts per value in the log of the run', async () => {
    const server = await serve(mixed())

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    await importAll()

    const [result] = await database.db.select().from(importResults)

    expect(result).toMatchObject({ doubtful: 2, irrelevant: 1, relevant: 1 })
  })
})

describe('the relevance filter and the matches of the season', () => {
  const adoHeadline = "ADO beleeft frustrerende avond: 'Ongelofelijk dat je geen punt pakt'"

  const relevanceByKey = async () =>
    Object.fromEntries((await itemsInDatabase()).map((row) => [row.key, row.relevance]))

  /** A match against the opponent, on a day in Dutch time. */
  async function addMatch(opponent: string, matchDate: string, season = '2026/27', round = 'Speelronde 1') {
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          home: true,
          kickoffAt: new Date(`${matchDate}T18:45:00Z`),
          matchDate,
          opponent,
          round,
          season,
          status: 'scheduled',
        },
      ]),
    )
  }

  const feedAbout = () =>
    feedWith(
      entry('ado', { pubDate: 'Sat, 24 Oct 2026 20:42:00 GMT', title: adoHeadline }),
      entry('ver', { pubDate: 'Sat, 24 Oct 2026 20:42:00 GMT', title: 'Provincie opent nieuwe fietsbrug' }),
      entry('oud', { pubDate: 'Tue, 1 Sep 2026 10:00:00 GMT', title: adoHeadline }),
    )

  it('makes an item about the opponent relevant in the week around the match, and only then', async () => {
    const server = await serve(feedAbout())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await addMatch('ADO Den Haag', '2026-10-24')

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun, [
      { matchDate: '2026-10-24', opponent: 'ADO Den Haag', status: 'scheduled' },
    ])

    expect(await relevanceByKey()).toEqual({ ado: 'relevant', oud: 'irrelevant', ver: 'irrelevant' })
    expect(report).toMatchObject({ relevance: { doubtful: 0, irrelevant: 2, relevant: 1 } })
  })

  it('reads the matches of the current season from the database once per run', async () => {
    const server = await serve(feedAbout())

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    await addMatch('ADO Den Haag', '2026-10-24')
    await importAll()

    expect(await relevanceByKey()).toEqual({ ado: 'relevant', oud: 'irrelevant', ver: 'irrelevant' })
  })

  it('opens the window the day after both previous matches, from the results of the league (#1008)', async () => {
    const server = await serve(
      feedWith(
        entry('vroeg', { pubDate: 'Thu, 15 Oct 2026 12:00:00 GMT', title: adoHeadline }),
        entry('laat', { pubDate: 'Fri, 16 Oct 2026 12:00:00 GMT', title: adoHeadline }),
      ),
    )

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    // Our previous match was played on the 4th, theirs on the 14th, and we play on the 21st:
    // the day after is the 15th, but the window opens at the earliest 5 days before, on the
    // 16th (not 3 days before, on the 18th).
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          goalsAgainst: 0,
          goalsFor: 1,
          home: true,
          kickoffAt: new Date('2026-10-04T14:30:00Z'),
          matchDate: '2026-10-04',
          opponent: 'N.E.C.',
          round: 'Speelronde 11',
          season: '2026/27',
          status: 'played',
        },
      ]),
    )
    await addMatch('ADO Den Haag', '2026-10-21', '2026/27', 'Speelronde 12')
    await database.db.insert(leagueResults).values([
      {
        awayClub: 'ADO Den Haag',
        awayGoals: 1,
        homeClub: 'Fortuna Sittard',
        homeGoals: 0,
        playedOn: '2026-10-14',
        round: 11,
        season: '2026/27',
      },
      {
        awayClub: 'ADO Den Haag',
        awayGoals: 1,
        homeClub: 'Sparta Rotterdam',
        homeGoals: 0,
        playedOn: '2025-10-14',
        round: 11,
        season: '2025/26',
      },
    ])
    await importAll()

    expect(await relevanceByKey()).toEqual({ laat: 'relevant', vroeg: 'irrelevant' })
  })

  it('opens the window 3 days before the match when the results have no previous match of the opponent', async () => {
    const server = await serve(
      feedWith(
        entry('vroeg', { pubDate: 'Sat, 17 Oct 2026 12:00:00 GMT', title: adoHeadline }),
        entry('laat', { pubDate: 'Sun, 18 Oct 2026 12:00:00 GMT', title: adoHeadline }),
      ),
    )

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    await addMatch('ADO Den Haag', '2026-10-21', '2026/27', 'Speelronde 12')
    await importAll()

    expect(await relevanceByKey()).toEqual({ laat: 'relevant', vroeg: 'irrelevant' })
  })

  it('does not use a match of an earlier season, although the table holds it', async () => {
    const server = await serve(feedAbout())

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    // The same week, a year earlier (the season 2025/26): it says nothing about this week.
    await addMatch('ADO Den Haag', '2026-10-24', '2025/26')
    await addMatch('ADO Den Haag', '2026-10-24', '2020/21', 'Speelronde 2')
    await importAll()

    expect(await relevanceByKey()).toEqual({ ado: 'irrelevant', oud: 'irrelevant', ver: 'irrelevant' })
  })

  it('works as before when the table of matches is empty', async () => {
    const server = await serve(feedAbout())

    await addFeed(`${server.origin}/rss/`, { filter: 'club' })
    await importAll()

    expect(await relevanceByKey()).toEqual({ ado: 'irrelevant', oud: 'irrelevant', ver: 'irrelevant' })
  })

  it('judges a known item again once the match is known, and leaves a hidden item hidden', async () => {
    const server = await serve(feedAbout())
    const feed = await addFeed(`${server.origin}/rss/`, { filter: 'club' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect((await relevanceByKey())['ado']).toBe('irrelevant')

    await addMatch('ADO Den Haag', '2026-10-24')

    const [user] = await database.db
      .insert(adminUsers)
      .values({ email: 'jelle@example.org', role: 'editor' })
      .$returningId()

    await database.db
      .update(items)
      .set({ hiddenAt: firstRun, hiddenBy: user?.id ?? 0, hiddenReason: 'Fout in het bericht' })
      .where(eq(items.key, 'ver'))

    const runId = await startRun(database.db, secondRun)
    const [report] = await importFeeds(database.db, fetcherFor(servers), { clock: () => secondRun, runId })

    expect(report).toMatchObject({ added: 0, updated: 1 })
    expect((await relevanceByKey())['ado']).toBe('relevant')
    expect((await itemsInDatabase()).find((row) => row.key === 'ver')).toMatchObject({
      hiddenReason: 'Fout in het bericht',
      relevance: 'irrelevant',
    })
  })

  it('changes nothing for a feed with the filter none', async () => {
    const server = await serve(feedAbout())

    await addFeed(`${server.origin}/rss/`, { filter: 'none' })
    await addMatch('ADO Den Haag', '2026-10-24')
    await importAll()

    expect(await relevanceByKey()).toEqual({ ado: 'relevant', oud: 'relevant', ver: 'relevant' })
  })
})

describe('importing a regional feed, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/regional-sample.xml', import.meta.url), 'utf8')

  /** The feed of Omrop Fryslân as the seed registers it, pointed at the test server. */
  async function omropFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.omropfryslan.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the feed, gives every item its value and counts them', async () => {
    const server = await serve(sample)
    const feed = await omropFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ added: 9, relevance: { doubtful: 2, irrelevant: 4, relevant: 3 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.title, row.relevance]))).toEqual({
      'Code geel voor Fryslân: zware windstoten verwacht': 'irrelevant',
      'Dylan Vente baalt van zijn reserverol': 'relevant',
      'Friese ijshockeyers winnen spannende wedstrijd': 'irrelevant',
      'Heerenveen wint topper van Cambuur': 'relevant',
      'Museum in Leeuwarden toont verzonnen kunst': 'irrelevant',
      'Nieuwe fietsbrug bij Dokkum geopend': 'irrelevant',
      'sc Heerenveen speelt gelijk bij Emmen': 'relevant',
      'Schuur in Heerenveen volledig verwoest door brand': 'doubtful',
      'Veldman wil nog niet praten over zijn toekomst': 'doubtful',
    })
  })

  it('keeps the time of publication in UTC, and the link, and nothing of the intro, the category or the photo', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await omropFeed(server.origin), firstRun)

    const [first] = await database.db.select().from(items).where(eq(items.key, 'regio-1'))

    expect(first).toMatchObject({
      paywalled: false,
      publishedAt: new Date('2026-10-21T12:06:08Z'),
      url: 'https://regio.test/nijs/1',
    })
    expect(JSON.stringify(first)).not.toContain('verzonnen intro')
    expect(JSON.stringify(first)).not.toContain('foto')
  })

  it('shows only the relevant items to a visitor, however new the others are', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await omropFeed(server.origin), firstRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-10-23T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'sc Heerenveen speelt gelijk bij Emmen',
      'Heerenveen wint topper van Cambuur',
      'Dylan Vente baalt van zijn reserverol',
    ])
    expect(shown.every((item) => item.sourceName === 'Omrop Fryslân')).toBe(true)
  })
})

describe('importing the football feed of NOS, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/nos-sample.xml', import.meta.url), 'utf8')
  const nosRun = new Date('2026-10-26T12:00:00Z')

  /** The football feed of NOS as the seed registers it, pointed at the test server. */
  async function nosFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'nos.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the feed, gives every item its value and counts them', async () => {
    const server = await serve(sample)
    const feed = await nosFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, nosRun)

    expect(report).toMatchObject({ added: 8, relevance: { doubtful: 2, irrelevant: 4, relevant: 2 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.title, row.relevance]))).toEqual({
      'Ajax wint thuis van Fortuna Sittard': 'irrelevant',
      'Brand in een schuur in Heerenveen is onder controle': 'doubtful',
      'De speelronde in het kort: Twente wint en Utrecht verliest': 'irrelevant',
      'Heerenveen wint van Volendam na een late treffer': 'relevant',
      'Liverpool verliest bij een promovendus': 'irrelevant',
      'sc Heerenveen speelt gelijk tegen Excelsior': 'relevant',
      'Spanning bij de top: PSV en Feyenoord spelen gelijk': 'irrelevant',
      'Veldman denkt na over zijn toekomst': 'doubtful',
    })
  })

  it('keeps the time of publication in UTC, across the end of summer time, and the link', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await nosFeed(server.origin), nosRun)

    const rows = await database.db.select().from(items)
    const byLink = Object.fromEntries(rows.map((row) => [row.url, row.publishedAt]))

    expect(byLink['https://nos.test/l/1000001']).toEqual(new Date('2026-10-24T20:53:01Z'))
    expect(byLink['https://nos.test/l/1000003']).toEqual(new Date('2026-10-25T07:01:31Z'))
    expect(rows.every((row) => !row.paywalled)).toBe(true)
  })

  it('keeps nothing of the description or the image', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await nosFeed(server.origin), nosRun)

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('alinea')
    expect(stored).not.toContain('samenvatting')
    expect(stored).not.toContain('images.nos.test')
    expect(stored).not.toContain('.webp')
  })

  it('shows only the relevant items to a visitor, however new the others are', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await nosFeed(server.origin), nosRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-10-27T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'sc Heerenveen speelt gelijk tegen Excelsior',
      'Heerenveen wint van Volendam na een late treffer',
    ])
    expect(shown.every((item) => item.sourceName === 'NOS')).toBe(true)
  })
})

describe('importing the football feed of the Algemeen Dagblad, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/ad-sample.xml', import.meta.url), 'utf8')
  const adRun = new Date('2026-10-26T12:00:00Z')

  /** The football feed of the AD as the seed registers it, pointed at the test server. */
  async function adFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.ad.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the feed, gives every item its value and counts them', async () => {
    const server = await serve(sample)
    const feed = await adFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, adRun)

    expect(report).toMatchObject({ added: 8, relevance: { doubtful: 2, irrelevant: 4, relevant: 2 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.title, row.relevance]))).toEqual({
      'Ajax klopt Sparta in een zinderend duel': 'irrelevant',
      'Bayern wint de topper van Dortmund': 'irrelevant',
      'Brand in een schuur in Heerenveen is onder controle': 'doubtful',
      'Column | Waarom de titelstrijd spannend blijft': 'irrelevant',
      'Heerenveen wint met 2-0 van Utrecht na een rustige tweede helft': 'relevant',
      'Jongste speler ooit scoort in de Premier League': 'irrelevant',
      'sc Heerenveen versterkt zich met een verdediger': 'relevant',
      'Veldman denkt na over zijn toekomst': 'doubtful',
    })
  })

  it('knows the items behind the paywall by `dpp:paid`, and the items with false or without it as open', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await adFeed(server.origin), adRun)

    const rows = await database.db.select().from(items)

    expect(Object.fromEntries(rows.map((row) => [row.url.split('~')[1]?.replace('/', ''), row.paywalled]))).toEqual({
      a1000001: true,
      a1000002: false,
      a1000003: true,
      a1000004: false,
      a1000005: true,
      a1000006: false,
      a1000007: true,
      a1000008: false,
    })
  })

  it('keeps the time of publication in UTC, and the link', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await adFeed(server.origin), adRun)

    const rows = await database.db.select().from(items)
    const byLink = Object.fromEntries(rows.map((row) => [row.url, row.publishedAt]))

    expect(byLink['https://ad.test/voetbal/heerenveen-wint-van-utrecht~a1000001/']).toEqual(
      new Date('2026-10-25T19:30:00Z'),
    )
    expect(byLink['https://ad.test/voetbal/jongste-speler-ooit~a1000008/']).toEqual(new Date('2026-10-25T10:15:00Z'))
  })

  it('keeps nothing of the description, the editor or the images', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await adFeed(server.origin), adRun)

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('alleen in deze tekst')
    expect(stored).not.toContain('Verslaggever')
    expect(stored).not.toContain('Columnist')
    expect(stored).not.toContain('images.ad.test')
    expect(stored).not.toContain('bijschrift')
  })

  it('shows only the relevant items to a visitor, with "voor abonnees" where the paywall is', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await adFeed(server.origin), adRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-10-27T00:00:00Z') })

    expect(shown.map((item) => [item.title, item.paywalled])).toEqual([
      ['Heerenveen wint met 2-0 van Utrecht na een rustige tweede helft', true],
      ['sc Heerenveen versterkt zich met een verdediger', false],
    ])
    expect(shown.every((item) => item.sourceName === 'Algemeen Dagblad')).toBe(true)
  })
})

describe('importing the sport feed of De Gelderlander, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/gelderlander-sample.xml', import.meta.url), 'utf8')
  const gelderlanderRun = new Date('2026-11-01T12:00:00Z')
  const nec = [{ matchDate: '2026-11-04', opponent: 'N.E.C.', status: 'scheduled' as const }]
  const goAheadEagles = [{ matchDate: '2026-11-04', opponent: 'Go Ahead Eagles', status: 'scheduled' as const }]

  /** The sport feed of De Gelderlander as the seed registers it, pointed at the test server. */
  async function gelderlanderFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.gelderlander.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  const relevanceByTitle = async () =>
    Object.fromEntries((await itemsInDatabase()).map((row) => [row.title, row.relevance]))

  it('reads the feed on the club filter and keeps to the club outside the days around a match', async () => {
    const server = await serve(sample)
    const feed = await gelderlanderFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, gelderlanderRun)

    expect(report).toMatchObject({ added: 8, relevance: { doubtful: 1, irrelevant: 6, relevant: 1 }, skipped: [] })
    expect(await relevanceByTitle()).toEqual({
      'Feyenoord wint in de slotfase van Fortuna': 'irrelevant',
      'Go Ahead Eagles houdt vast aan de ervaren keeper': 'irrelevant',
      'Heerenveen wint met 1-0 van Utrecht dankzij een late treffer': 'relevant',
      'N.E.C. kijkt terug op een vervelende maand': 'irrelevant',
      'N.E.C. wil na een lange reeks eindelijk weer winnen': 'irrelevant',
      'Nijmegen Devils laat in de ijshal een punt liggen': 'irrelevant',
      'Schaatsers strijden in Thialf om de laatste WK-tickets': 'irrelevant',
      'Veldman denkt na over zijn toekomst bij de club': 'doubtful',
    })
  })

  it('makes the headlines about N.E.C. relevant in the days around a match against N.E.C., and only then', async () => {
    const server = await serve(sample)
    const report = await importFeed(
      database.db,
      fetcherFor(servers),
      await gelderlanderFeed(server.origin),
      gelderlanderRun,
      nec,
    )

    expect(report).toMatchObject({ relevance: { doubtful: 1, irrelevant: 5, relevant: 2 } })
    expect(await relevanceByTitle()).toMatchObject({
      'Go Ahead Eagles houdt vast aan de ervaren keeper': 'irrelevant',
      // 15 October is far from the match.
      'N.E.C. kijkt terug op een vervelende maand': 'irrelevant',
      // 4 November is three days from 1 November: the headline of that day is in.
      'N.E.C. wil na een lange reeks eindelijk weer winnen': 'relevant',
    })
  })

  it('makes the headlines about Go Ahead Eagles relevant in the days around a match against them, and not those about N.E.C.', async () => {
    const server = await serve(sample)

    await importFeed(
      database.db,
      fetcherFor(servers),
      await gelderlanderFeed(server.origin),
      gelderlanderRun,
      goAheadEagles,
    )

    expect(await relevanceByTitle()).toMatchObject({
      'Go Ahead Eagles houdt vast aan de ervaren keeper': 'relevant',
      'N.E.C. wil na een lange reeks eindelijk weer winnen': 'irrelevant',
    })
  })

  it('never makes a headline about Thialf, Nijmegen Devils or another club relevant, match or no match', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), gelderlanderRun, nec)

    const verdicts = await relevanceByTitle()

    expect(verdicts['Nijmegen Devils laat in de ijshal een punt liggen']).toBe('irrelevant')
    expect(verdicts['Schaatsers strijden in Thialf om de laatste WK-tickets']).toBe('irrelevant')
    expect(verdicts['Feyenoord wint in de slotfase van Fortuna']).toBe('irrelevant')
  })

  it('knows the items behind the paywall by `dpp:paid`, and the items with false or without it as open', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), gelderlanderRun)

    const rows = await database.db.select().from(items)

    expect(Object.fromEntries(rows.map((row) => [row.url.split('~')[1]?.replace('/', ''), row.paywalled]))).toEqual({
      ag2000001: false,
      ag2000002: true,
      ag2000003: false,
      ag2000004: true,
      ag2000005: true,
      ag2000006: false,
      ag2000007: true,
      ag2000008: false,
    })
  })

  it('keeps the time of publication in UTC, and the link', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), gelderlanderRun)

    const rows = await database.db.select().from(items)
    const byLink = Object.fromEntries(rows.map((row) => [row.url, row.publishedAt]))

    expect(byLink['https://gld.test/sport/heerenveen-wint-van-utrecht~ag2000001/']).toEqual(
      new Date('2026-10-31T18:50:00Z'),
    )
    expect(byLink['https://gld.test/sport/schaatsers-in-thialf~ag2000006/']).toEqual(new Date('2026-11-01T09:51:00Z'))
  })

  it('keeps nothing of the description, the editor, the images or the logo of the channel', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), gelderlanderRun)

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('Sportredactie')
    expect(stored).not.toContain('images.gld.test')
    expect(stored).not.toContain('statics.gld.test')
    expect(stored).not.toContain('bijschrift')
  })

  it('shows only the relevant items to a visitor, with "voor abonnees" where the paywall is', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), gelderlanderRun, nec)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-02T00:00:00Z') })

    expect(shown.map((item) => [item.title, item.paywalled])).toEqual([
      ['N.E.C. wil na een lange reeks eindelijk weer winnen', true],
      ['Heerenveen wint met 1-0 van Utrecht dankzij een late treffer', false],
    ])
    expect(shown.every((item) => item.sourceName === 'De Gelderlander')).toBe(true)
  })

  describe('around the cup match against De Treffers on 1 December 2026', () => {
    const treffersRun = new Date('2026-12-06T12:00:00Z')
    const cupMatch = [{ matchDate: '2026-12-01', opponent: 'De Treffers', status: 'scheduled' as const }]

    const treffersItem = (slug: string, published: string, title: string) => `<item>
      <title>${title}</title>
      <link>https://gld.test/sport/${slug}~ag3000000/</link>
      <pubDate>${published}</pubDate>
      <guid>https://gld.test/sport/${slug}~ag3000000/</guid>
      <dpp:paid>false</dpp:paid>
    </item>`

    /** A made-up feed: a headline at each edge of the window, and one about goals. */
    const treffersFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dpp="https://www.dpgmedia.cloud/paidrss" version="2.0">
  <channel>
    <title>Sport (verzonnen)</title>
    <link>https://gld.test</link>
    <description>Een verzonnen feed.</description>
    ${treffersItem('27-november', 'Fri, 27 Nov 2026 12:00:00 GMT', 'De Treffers bereidt zich voor op de beker')}
    ${treffersItem('28-november', 'Sat, 28 Nov 2026 12:00:00 GMT', 'De Treffers kijkt uit naar de beker')}
    ${treffersItem('4-december', 'Fri, 04 Dec 2026 12:00:00 GMT', 'De Treffers kijkt terug op de beker')}
    ${treffersItem('5-december', 'Sat, 05 Dec 2026 12:00:00 GMT', 'De Treffers pakt de competitie weer op')}
    ${treffersItem('30-november', 'Mon, 30 Nov 2026 12:00:00 GMT', 'De treffers van Napoli, Koopmeiners en Lang')}
  </channel>
</rss>`

    async function importAround(matchDays: readonly MatchDay[]) {
      const server = await serve(treffersFeed)

      await importFeed(database.db, fetcherFor(servers), await gelderlanderFeed(server.origin), treffersRun, matchDays)

      return relevanceByTitle()
    }

    it('makes a headline about De Treffers relevant from 28 November to 4 December, and not outside it', async () => {
      expect(await importAround(cupMatch)).toEqual({
        // 27 November is four days before 1 December, and 5 December four days after.
        'De Treffers bereidt zich voor op de beker': 'irrelevant',
        'De Treffers kijkt terug op de beker': 'relevant',
        'De Treffers kijkt uit naar de beker': 'relevant',
        'De Treffers pakt de competitie weer op': 'irrelevant',
        // "De treffers" is the plural of the word for a goal here, also inside the window.
        'De treffers van Napoli, Koopmeiners en Lang': 'irrelevant',
      })
    })

    it('leaves every one of the headlines irrelevant without the match', async () => {
      expect(Object.values(await importAround([]))).toEqual(Array.from({ length: 5 }, () => 'irrelevant'))
    })
  })
})

describe('importing the feeds of ESPN NL, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/espn-sample.xml', import.meta.url), 'utf8')
  const espnRun = new Date('2026-10-26T12:00:00Z')

  /** The football feed of ESPN NL, the first of its two, as the seed registers it. */
  async function espnFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.espn.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  /** Both feeds of ESPN NL, as the seed registers them, read from `/rss/0` and `/rss/1`. */
  async function bothEspnFeeds(origin: string) {
    await seedSources(database.db)

    const rows = await database.db
      .select({ id: feeds.id, url: feeds.url })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.espn.nl'))

    expect(rows.map((feed) => feed.url)).toEqual([
      'https://www.espn.nl/espn/rss/soccer/news',
      'https://www.espn.nl/espn/rss/news',
    ])

    for (const [index, feed] of rows.entries()) {
      await database.db
        .update(feeds)
        .set({ url: `${origin}/rss/${index}` })
        .where(eq(feeds.id, feed.id))
    }

    return rows.map((feed) => feed.id)
  }

  it('reads the feed, gives every item its value and counts them', async () => {
    const server = await serve(sample)
    const feed = await espnFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, espnRun)

    expect(report).toMatchObject({ added: 7, relevance: { doubtful: 1, irrelevant: 3, relevant: 3 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.title, row.relevance]))).toEqual({
      'De speelronde in een notendop: Twente wint en Utrecht verliest': 'irrelevant',
      'Heerenveen-supporters vullen de tribune voor de wedstrijd': 'relevant',
      'Heerenveen wint de wedstrijd bij Utrecht door een late treffer': 'relevant',
      'Het programma van de eredivisie: dit zijn de duels van het weekend': 'irrelevant',
      'Mbappé opent de rij van genomineerden voor de Gouden Bal': 'irrelevant',
      'sc Heerenveen kijkt terug op een bewogen avond': 'relevant',
      'Werkzaamheden aan de weg in Heerenveen duren langer': 'doubtful',
    })
  })

  it('reads the zone EST as Dutch time, in summer time, in winter time and across the switch', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await espnFeed(server.origin), espnRun)

    const rows = await database.db.select().from(items)
    const byLink = Object.fromEntries(rows.map((row) => [row.url, row.publishedAt]))
    const link = (id: number) => `https://www.espn.test/voetbal/artikel/_/id/${id}/`

    const at = (id: number) => Object.entries(byLink).find(([url]) => url.startsWith(link(id)))?.[1]

    // Winter time, one hour ahead of UTC; 11:26 is before the moment the feed was built.
    expect(at(9000001)).toEqual(new Date('2026-10-26T10:26:08Z'))
    // Just after the end of summer time at 03:00, and just before it.
    expect(at(9000002)).toEqual(new Date('2026-10-25T02:00:01Z'))
    expect(at(9000003)).toEqual(new Date('2026-10-24T23:59:59Z'))
    // Summer time, two hours ahead of UTC.
    expect(at(9000004)).toEqual(new Date('2026-10-24T17:27:02Z'))
    // A time that is no time falls back to the moment we first saw the item.
    expect(at(9000007)).toEqual(espnRun)
  })

  it('keeps nothing of the description, the editor or the logo', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await espnFeed(server.origin), espnRun)

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('samenvatting')
    expect(stored).not.toContain('Verzonnen Auteur')
    expect(stored).not.toContain('logo.gif')
  })

  it('shows only the relevant items to a visitor, however new the others are', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await espnFeed(server.origin), espnRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-10-27T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'Heerenveen-supporters vullen de tribune voor de wedstrijd',
      'Heerenveen wint de wedstrijd bij Utrecht door een late treffer',
      'sc Heerenveen kijkt terug op een bewogen avond',
    ])
    expect(shown.every((item) => item.sourceName === 'ESPN')).toBe(true)
  })

  it('stores an item once when the football feed and the general feed both have it', async () => {
    const server = await serve(sample, { '/rss/0': reply(200, sample, xml), '/rss/1': reply(200, sample, xml) })
    // Both registered feeds serve the same made-up items.
    const [football = 0, general = 0] = await bothEspnFeeds(server.origin)

    const first = await importFeed(database.db, fetcherFor(servers), await storedFeed(football), espnRun)
    const second = await importFeed(database.db, fetcherFor(servers), await storedFeed(general), espnRun)

    expect(first).toMatchObject({ added: 7 })
    expect(second).toMatchObject({ added: 0 })
    expect(await itemsInDatabase()).toHaveLength(7)
  })

  // ESPN writes Dutch time with the zone EST; on 26 October it is an hour ahead of UTC.
  const at = (hour: string) => `Mon, 26 Oct 2026 ${hour}:00:00 EST`

  /** Imports the feed, changes what it serves and imports it again. */
  async function importEspnTwice(before: string, after: string) {
    let body = before
    const server = await serve((request, response) => reply(200, body, xml)(request, response))
    const feed = await espnFeed(server.origin)

    await importFeed(database.db, fetcherFor(servers), feed, espnRun)
    body = after

    return importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), espnRun)
  }

  it('keeps the time of a known item when the feed gives a later one', async () => {
    const report = await importEspnTwice(
      feedWith(entry('e1', { pubDate: at('10') })),
      feedWith(entry('e1', { pubDate: at('12') })),
    )

    expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 0 })
    expect((await itemsInDatabase())[0]?.publishedAt).toEqual(new Date('2026-10-26T09:00:00Z'))
  })

  it('takes the time of a known item when the feed gives an earlier one', async () => {
    const report = await importEspnTwice(
      feedWith(entry('e1', { pubDate: at('10') })),
      feedWith(entry('e1', { pubDate: at('08') })),
    )

    expect(report).toMatchObject({ added: 0, unchanged: 0, updated: 1 })
    expect((await itemsInDatabase())[0]?.publishedAt).toEqual(new Date('2026-10-26T07:00:00Z'))
  })

  it('takes the new headline, link and relevance of a known item, and keeps its time', async () => {
    const report = await importEspnTwice(
      feedWith(entry('e1', { pubDate: at('10'), title: 'Het programma van het weekend' })),
      feedWith(
        entry('e1', { link: 'https://krant.test/nieuw', pubDate: at('12'), title: 'sc Heerenveen wint van Utrecht' }),
      ),
    )

    expect(report).toMatchObject({ added: 0, updated: 1 })
    expect((await itemsInDatabase())[0]).toMatchObject({
      publishedAt: new Date('2026-10-26T09:00:00Z'),
      relevance: 'relevant',
      title: 'sc Heerenveen wint van Utrecht',
      url: 'https://krant.test/nieuw',
    })
  })

  it.each([
    ['the football feed', '08', '12'],
    ['the general feed', '12', '08'],
  ])(
    'keeps the earliest time of the two feeds, when %s has it, and counts the next run as unchanged',
    async (_, football, general) => {
      const server = await serve(sample, {
        '/rss/0': reply(200, feedWith(entry('e1', { pubDate: at(football) })), xml),
        '/rss/1': reply(200, feedWith(entry('e1', { pubDate: at(general) })), xml),
      })
      const ids = await bothEspnFeeds(server.origin)
      const run = async () => {
        const reports = []

        for (const id of ids) {
          reports.push(await importFeed(database.db, fetcherFor(servers), await storedFeed(id), espnRun))
        }

        return reports
      }

      await run()

      for (const report of await run()) {
        expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 0 })
      }
      expect((await itemsInDatabase()).map((row) => row.publishedAt)).toEqual([new Date('2026-10-26T07:00:00Z')])
    },
  )

  it('does not read EST as Dutch time for another source', async () => {
    const server = await serve(sample)
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'andere-krant.test' })

    await importFeed(database.db, fetcherFor(servers), feed, espnRun)

    const times = (await database.db.select({ publishedAt: items.publishedAt }).from(items)).map(
      (row) => row.publishedAt,
    )

    expect(times).toHaveLength(7)
    expect(times.every((time) => time.getTime() === espnRun.getTime())).toBe(true)
  })
})

describe('importing the sports feed of Rijnmond, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/rijnmond-sample.xml', import.meta.url), 'utf8')
  const rijnmondRun = new Date('2026-12-14T09:30:00Z')

  /** The Rotterdam opponents of the season, as the table of matches has them. */
  const opponents: MatchDay[] = [
    { matchDate: '2026-11-08', opponent: 'Feyenoord', status: 'scheduled' },
    { matchDate: '2026-11-29', opponent: 'Sparta Rotterdam', status: 'scheduled' },
    { matchDate: '2026-12-13', opponent: 'Excelsior Rotterdam', status: 'scheduled' },
  ]

  /** The sports feed of Rijnmond as the seed registers it, pointed at the test server. */
  async function rijnmondFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.rijnmond.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the feed on the club filter and gives every item its value', async () => {
    const server = await serve(sample)
    const feed = await rijnmondFeed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, rijnmondRun, opponents)

    expect(report).toMatchObject({ added: 12, relevance: { doubtful: 0, irrelevant: 7, relevant: 5 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.key, row.relevance]))).toEqual({
      // Feyenoord on 8 November: relevant from 5 to 11 November, not on 4 or 12 November.
      '9100001': 'relevant',
      '9100002': 'relevant',
      '9100003': 'irrelevant',
      '9100004': 'irrelevant',
      // Sparta on 29 November. Feyenoord in that week is another match, and Sparta Praag is
      // another club.
      '9100005': 'relevant',
      '9100006': 'irrelevant',
      '9100007': 'irrelevant',
      // Excelsior on 13 December.
      '9100008': 'relevant',
      // Two of the clubs in one headline, and a club that is not a Rotterdam opponent.
      '9100009': 'irrelevant',
      '9100010': 'irrelevant',
      // The club itself counts on any day; Sparta far from its match does not.
      '9100011': 'relevant',
      '9100012': 'irrelevant',
    })
  })

  it('reads the times in GMT as they are', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await rijnmondFeed(server.origin), rijnmondRun, opponents)

    const rows = await itemsInDatabase()

    expect(rows.find((row) => row.key === '9100001')?.publishedAt).toEqual(new Date('2026-11-06T09:30:00Z'))
    expect(rows.find((row) => row.key === '9100008')?.publishedAt).toEqual(new Date('2026-12-11T13:40:00Z'))
  })

  it('keeps nothing of the description, the editor, the image or the logo', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await rijnmondFeed(server.origin), rijnmondRun, opponents)

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('Verzonnen Auteur')
    expect(stored).not.toContain('.jpg')
    expect(stored).not.toContain('logo.png')
  })

  it('shows only the relevant items to a visitor, with the name of the source', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await rijnmondFeed(server.origin), rijnmondRun, opponents)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-12-15T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'Excelsior verlengt met de keeper',
      'Sparta zoekt na de pauze een nieuwe doelman',
      'Feyenoord-aanvaller twijfelgeval na de interlandperiode',
      'Feyenoord-trainer waarschuwt voor de eigen fouten',
      'sc Heerenveen kijkt uit naar de uitwedstrijd in Rotterdam',
    ])
    expect(shown.every((item) => item.sourceName === 'Rijnmond')).toBe(true)
  })

  it('shows nothing of the Rotterdam clubs without a match around, however often they are in the news', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await rijnmondFeed(server.origin), rijnmondRun, [])

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-12-15T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual(['sc Heerenveen kijkt uit naar de uitwedstrijd in Rotterdam'])
  })
})

describe('importing the sports feed of L1 Nieuws, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/l1-nieuws-sample.xml', import.meta.url), 'utf8')
  const l1Run = new Date('2026-11-27T22:00:00Z')

  /** The sports feed of L1 Nieuws as the seed registers it, pointed at the test server. */
  async function l1Feed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, 'www.l1nieuws.nl'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the feed on the club filter, gives every item its value and keeps the times', async () => {
    const server = await serve(sample)
    const feed = await l1Feed(server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, l1Run, [])
    const rows = await itemsInDatabase()

    expect(report).toMatchObject({ added: 6, relevance: { doubtful: 1, irrelevant: 3, relevant: 2 }, skipped: [] })
    // The key is the guid, as the feed writes it.
    expect(
      Object.fromEntries(rows.map((row) => [row.key.replace(/^.*\/sport\/(\d+)\/-$/u, '$1'), row.relevance])),
    ).toEqual({
      '9200001': 'relevant',
      '9200002': 'relevant',
      '9200003': 'doubtful',
      '9200004': 'irrelevant',
      '9200005': 'irrelevant',
      '9200006': 'irrelevant',
    })
    expect(rows.find((row) => row.key.includes('9200001'))).toMatchObject({
      publishedAt: new Date('2026-11-27T16:31:34Z'),
      title: 'Doelman uit Weert is blij met zijn kans bij sc Heerenveen',
      url: 'https://www.l1nieuws.test/sport/9200001/doelman-uit-weert',
    })
  })

  it('keeps nothing of the description, the author, the image or the logo', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await l1Feed(server.origin), l1Run, [])

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('Verzonnen Auteur')
    expect(stored).not.toContain('.jpg')
    expect(stored).not.toContain('logo.png')
  })

  it('shows only the relevant items to a visitor, with the name L1 asks for', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await l1Feed(server.origin), l1Run, [])

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-28T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'Doelman uit Weert is blij met zijn kans bij sc Heerenveen',
      'Talent uit Limburg tekent voor drie jaar bij SC Heerenveen',
    ])
    expect(shown.every((item) => item.sourceName === 'L1 Nieuws.nl')).toBe(true)
  })
})

describe('importing the dailies of Mediahuis, the way the register has them', () => {
  const sample = readFileSync(new URL('./fixtures/mediahuis-sport-sample.xml', import.meta.url), 'utf8')
  const mediahuisRun = new Date('2026-11-18T09:30:00Z')
  const dailies = [
    'www.dvhn.nl',
    'www.frieschdagblad.nl',
    'www.limburger.nl',
    'www.noordhollandsdagblad.nl',
    'www.gooieneemlander.nl',
    'www.haarlemsdagblad.nl',
    'www.leidschdagblad.nl',
    'www.ijmuidercourant.nl',
  ]

  /** The first feed of a daily as the seed registers it, pointed at the test server. */
  async function dailyFeed(domain: string, origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, domain))
      .orderBy(feeds.id)
      .limit(1)

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('has every general sports feed of every daily on the club filter', async () => {
    await seedSources(database.db)

    const rows = await database.db
      .select({ domain: sources.domain, filter: feeds.filter, url: feeds.url })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.slug, 'de-telegraaf'))

    expect(rows.filter((row) => row.url.includes('/sport/')).every((row) => row.filter === 'club')).toBe(true)

    for (const domain of dailies) {
      const own = await database.db
        .select({ filter: feeds.filter })
        .from(feeds)
        .innerJoin(sources, eq(feeds.sourceId, sources.id))
        .where(eq(sources.domain, domain))

      expect(own.length).toBeGreaterThan(0)
      expect(own.every((feed) => feed.filter === 'club')).toBe(true)
    }
  })

  it.each(dailies)('reads %s as the Leeuwarder Courant: the paywall, the filter and nothing more', async (domain) => {
    const server = await serve(sample)
    const feed = await dailyFeed(domain, server.origin)

    const report = await importFeed(database.db, fetcherFor(servers), feed, mediahuisRun)

    expect(report).toMatchObject({ added: 4, relevance: { doubtful: 0, irrelevant: 2, relevant: 2 }, skipped: [] })

    const rows = await itemsInDatabase()

    expect(rows.filter((row) => row.paywalled).map((row) => row.key)).toEqual([
      'Kordiam-0000000102',
      'Kordiam-0000000104',
    ])
    expect(rows.find((row) => row.key === 'sportify-00000000-0000-0000-0000-000000000101')?.publishedAt).toEqual(
      new Date('2026-11-17T20:15:00Z'),
    )

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('VERZONNEN-INTRO')
    expect(stored).not.toContain('Verzonnen Auteur')
  })

  it('shows only the relevant items, with the name of the paper', async () => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.dvhn.nl', server.origin), mediahuisRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-19T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'SC Heerenveen wint in de slotminuut van de verzonnen uitwedstrijd',
      'Verzonnen interview met de trainer van Heerenveen: ’We blijven bij ons plan’',
    ])
    expect(shown.every((item) => item.sourceName === 'Dagblad van het Noorden')).toBe(true)
  })

  it('shows an article that two papers share once, under their publisher', async () => {
    const shared = feedWith(
      entry('Kordiam-0000000999', {
        link: 'https://www.dagblad.test/sport/gedeeld/900000999.html',
        pubDate: 'Tue, 17 Nov 2026 20:15:00 GMT',
        title: 'SC Heerenveen speelt gelijk in de verzonnen topper',
      }),
    )
    const first = await serve(shared)
    const second = await serve(shared)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.dvhn.nl', first.origin), mediahuisRun)
    await importFeed(
      database.db,
      fetcherFor(servers),
      await dailyFeed('www.frieschdagblad.nl', second.origin),
      mediahuisRun,
    )

    const brands = await database.db
      .select({ publisher: sources.publisher })
      .from(sources)
      .where(inArray(sources.domain, ['www.dvhn.nl', 'www.frieschdagblad.nl']))

    expect(brands).toEqual([{ publisher: 'mediahuis' }, { publisher: 'mediahuis' }])

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-19T00:00:00Z') })

    // The same time, so the item stored first.
    expect(shown.map((entry) => entry.sourceName)).toEqual(['Dagblad van het Noorden'])
  })
})

describe('importing the dailies of DPG Media, the way the register has them', () => {
  const sample = readFileSync(new URL('./fixtures/dpg-regional-sample.xml', import.meta.url), 'utf8')
  const dpgRun = new Date('2026-11-18T09:30:00Z')
  const pecZwolle = [{ matchDate: '2026-11-19', opponent: 'PEC Zwolle', status: 'scheduled' as const }]
  const regionals = ['www.destentor.nl', 'www.bd.nl', 'www.tubantia.nl', 'www.ed.nl', 'www.bndestem.nl', 'www.pzc.nl']
  const nationals = ['www.volkskrant.nl', 'www.trouw.nl', 'www.parool.nl']

  /** The first feed of a daily as the seed registers it, pointed at the test server. */
  async function dailyFeed(domain: string, origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, domain))
      .orderBy(feeds.id)
      .limit(1)

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  const sourceOf = async (domain: string) => {
    const [row] = await database.db.select().from(sources).where(eq(sources.domain, domain))
    const clubs = await database.db
      .select({ club: sourceClubs.club })
      .from(sourceClubs)
      .where(eq(sourceClubs.sourceId, row?.id ?? 0))
      .orderBy(sourceClubs.club)

    return { ...row, clubs: clubs.map((entry) => entry.club) }
  }

  it('has every paper on the club filter, with the sports feed and the publisher of DPG Media', async () => {
    await seedSources(database.db)

    for (const domain of [...regionals, ...nationals]) {
      const paper = await sourceOf(domain)
      const own = await database.db
        .select({ filter: feeds.filter, url: feeds.url })
        .from(feeds)
        .where(eq(feeds.sourceId, paper.id ?? 0))

      expect(paper.publisher).toBe('dpg-media')
      expect(own).toEqual([{ filter: 'club', url: `https://${domain}/sport/rss.xml` }])
    }
  })

  it('makes a regional paper local only when a club of the register is in its region', async () => {
    await seedSources(database.db)

    expect((await sourceOf('www.destentor.nl')).clubs).toEqual(['Go Ahead Eagles', 'PEC Zwolle'])
    expect((await sourceOf('www.tubantia.nl')).clubs).toEqual(['FC Twente', 'Heracles Almelo'])
    expect((await sourceOf('www.bndestem.nl')).clubs).toEqual(['NAC Breda'])
    expect((await sourceOf('www.pzc.nl')).local).toBe(false)
    expect((await sourceOf('www.pzc.nl')).clubs).toEqual([])

    for (const domain of nationals) {
      expect(await sourceOf(domain)).toMatchObject({ clubs: [], local: false })
    }
  })

  it.each([...regionals, ...nationals])(
    'reads %s on the club filter, with the code of the article, and keeps no intro or author',
    async (domain) => {
      const server = await serve(sample)
      const report = await importFeed(database.db, fetcherFor(servers), await dailyFeed(domain, server.origin), dpgRun)

      expect(report).toMatchObject({ added: 4, relevance: { doubtful: 0, irrelevant: 2, relevant: 2 }, skipped: [] })

      const rows = await itemsInDatabase()

      expect(rows.map((row) => row.threadKey)).toEqual(['~dp0000001', '~dp0000002', '~dp0000003', '~dp0000004'])

      const stored = JSON.stringify(await database.db.select().from(items))

      expect(stored).not.toContain('VERZONNEN-INTRO')
      expect(stored).not.toContain('Verzonnen Auteur')
    },
  )

  it.each(regionals)('reads the paywall of %s from dpp:paid, and the national papers have none', async (domain) => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed(domain, server.origin), dpgRun)

    expect((await itemsInDatabase()).map((row) => row.paywalled)).toEqual([true, false, true, false])
  })

  it.each(nationals)('does not put %s behind a paywall, since its feed has no dpp:paid', async (domain) => {
    const server = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed(domain, server.origin), dpgRun)

    expect((await itemsInDatabase()).every((row) => !row.paywalled)).toBe(true)
  })

  it('shows an article that the Algemeen Dagblad and a regional paper share once, from the Algemeen Dagblad', async () => {
    const dagblad = await serve(sample)
    const regio = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.ad.nl', dagblad.origin), dpgRun)
    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.destentor.nl', regio.origin), dpgRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-19T00:00:00Z') })

    expect(shown.map((item) => [item.title, item.sourceName])).toEqual([
      ['SC Heerenveen wint in de verzonnen uitwedstrijd', 'Algemeen Dagblad'],
      ['Interview met de verzonnen trainer van Heerenveen: ’We blijven bij ons plan’', 'Algemeen Dagblad'],
    ])
  })

  it('shows an article about a club of the region under the regional paper', async () => {
    const dagblad = await serve(sample)
    const regio = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.ad.nl', dagblad.origin), dpgRun, pecZwolle)
    await importFeed(
      database.db,
      fetcherFor(servers),
      await dailyFeed('www.destentor.nl', regio.origin),
      dpgRun,
      pecZwolle,
    )

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-19T00:00:00Z') })

    expect(shown.map((item) => [item.title, item.sourceName])).toEqual([
      ['SC Heerenveen wint in de verzonnen uitwedstrijd', 'Algemeen Dagblad'],
      ['PEC Zwolle wint de verzonnen derby', 'De Stentor'],
      ['Interview met de verzonnen trainer van Heerenveen: ’We blijven bij ons plan’', 'Algemeen Dagblad'],
    ])
  })

  it('shows an article that two regional papers of DPG Media share once', async () => {
    const first = await serve(sample)
    const second = await serve(sample)

    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.bd.nl', first.origin), dpgRun)
    await importFeed(database.db, fetcherFor(servers), await dailyFeed('www.pzc.nl', second.origin), dpgRun)

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-11-19T00:00:00Z') })

    expect(shown).toHaveLength(2)
  })

  it('gives a paper of another publisher no code and no paywall element, however its links look', async () => {
    const server = await serve(sample)
    const feed = await dailyFeed('www.nd.nl', server.origin)

    await importFeed(database.db, fetcherFor(servers), feed, dpgRun)

    const rows = await itemsInDatabase()

    expect(rows.every((row) => row.threadKey === null && !row.paywalled)).toBe(true)
  })
})

describe('importing RTV Noord and OOG Groningen, the way the register has them', () => {
  const rtvSample = readFileSync(new URL('./fixtures/rtv-noord-sample.xml', import.meta.url), 'utf8')
  const oogSample = readFileSync(new URL('./fixtures/oog-groningen-sample.xml', import.meta.url), 'utf8')
  const oogClubSample = readFileSync(new URL('./fixtures/oog-groningen-club-sample.xml', import.meta.url), 'utf8')
  const groningenRun = new Date('2026-11-29T09:30:00Z')

  /** The match against FC Groningen of the season, as the table of matches has it. */
  const opponents: MatchDay[] = [{ matchDate: '2026-11-22', opponent: 'FC Groningen', status: 'scheduled' }]

  /** The feed of a source as the seed registers it, pointed at the test server. */
  async function registeredFeed(domain: string, urlPart: string, origin: string) {
    await seedSources(database.db)

    const rows = await database.db
      .select({ id: feeds.id, url: feeds.url })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.domain, domain))
    const row = rows.find((candidate) => candidate.url.includes(urlPart))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('reads the sports feed of RTV Noord on the club filter and gives every item its value', async () => {
    const server = await serve(rtvSample)
    const feed = await registeredFeed('www.rtvnoord.nl', 'sport.xml', server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, groningenRun, opponents)

    expect(report).toMatchObject({ added: 7, relevance: { doubtful: 1, irrelevant: 3, relevant: 3 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.key, row.relevance]))).toEqual({
      // FC Groningen on 22 November: relevant from 19 to 25 November, not on 17 or 28 November.
      'https://www.rtvnoord.test/sport/9300001/-': 'relevant',
      'https://www.rtvnoord.test/sport/9300002/-': 'relevant',
      'https://www.rtvnoord.test/sport/9300003/-': 'irrelevant',
      'https://www.rtvnoord.test/sport/9300004/-': 'irrelevant',
      // Skating at Thialf names Heerenveen as a place, not the club: doubtful, so not shown.
      'https://www.rtvnoord.test/sport/9300005/-': 'doubtful',
      // The club itself counts on any day.
      'https://www.rtvnoord.test/sport/9300006/-': 'relevant',
      'https://www.rtvnoord.test/sport/9300007/-': 'irrelevant',
    })
  })

  it('reads the times of RTV Noord in GMT as they are', async () => {
    const server = await serve(rtvSample)

    await importFeed(
      database.db,
      fetcherFor(servers),
      await registeredFeed('www.rtvnoord.nl', 'sport.xml', server.origin),
      groningenRun,
      opponents,
    )

    const rows = await itemsInDatabase()

    expect(rows.find((row) => row.key.endsWith('9300001/-'))?.publishedAt).toEqual(new Date('2026-11-20T09:30:00Z'))
  })

  it('reads the FC Groningen feed of OOG Groningen on the club filter, without the utm tags', async () => {
    const server = await serve(oogSample)
    const feed = await registeredFeed('www.oogtv.nl', 'fc-groningen', server.origin)

    expect(feed.filter).toBe('club')

    const report = await importFeed(database.db, fetcherFor(servers), feed, groningenRun, opponents)

    expect(report).toMatchObject({ added: 6, relevance: { doubtful: 1, irrelevant: 2, relevant: 3 }, skipped: [] })
    expect(Object.fromEntries((await itemsInDatabase()).map((row) => [row.key, row.relevance]))).toEqual({
      'https://www.oogtv.test/?p=9400001': 'relevant',
      'https://www.oogtv.test/?p=9400002': 'relevant',
      'https://www.oogtv.test/?p=9400003': 'irrelevant',
      'https://www.oogtv.test/?p=9400004': 'irrelevant',
      'https://www.oogtv.test/?p=9400005': 'doubtful',
      'https://www.oogtv.test/?p=9400006': 'relevant',
    })
    expect((await itemsInDatabase()).every((row) => !row.url.includes('utm_'))).toBe(true)
  })

  it('reads the sc Heerenveen feed of OOG Groningen as it is, without a filter', async () => {
    const server = await serve(oogClubSample)
    const feed = await registeredFeed('www.oogtv.nl', 'sc-heerenveen', server.origin)

    expect(feed.filter).toBe('none')

    const report = await importFeed(database.db, fetcherFor(servers), feed, groningenRun, opponents)

    expect(report).toMatchObject({ added: 2, skipped: [] })

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-12-15T00:00:00Z') })

    expect(shown).toHaveLength(2)
    expect(shown.every((item) => item.sourceName === 'OOG Groningen')).toBe(true)
  })

  it('keeps nothing of the description, the editor, the text, the image or the logo', async () => {
    const rtv = await serve(rtvSample)
    const oog = await serve(oogSample)

    await importFeed(
      database.db,
      fetcherFor(servers),
      await registeredFeed('www.rtvnoord.nl', 'sport.xml', rtv.origin),
      groningenRun,
      opponents,
    )
    await importFeed(
      database.db,
      fetcherFor(servers),
      await registeredFeed('www.oogtv.nl', 'fc-groningen', oog.origin),
      groningenRun,
      opponents,
    )

    const stored = JSON.stringify(await database.db.select().from(items))

    expect(stored).not.toContain('verzonnen intro')
    expect(stored).not.toContain('verzonnen tekst')
    expect(stored).not.toContain('Verzonnen Auteur')
    expect(stored).not.toContain('.jpg')
  })

  it('shows only the relevant items to a visitor, with the name of the source', async () => {
    const server = await serve(rtvSample)

    await importFeed(
      database.db,
      fetcherFor(servers),
      await registeredFeed('www.rtvnoord.nl', 'sport.xml', server.origin),
      groningenRun,
      opponents,
    )

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-12-15T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual([
      'De Koffiecorner #900: een verzonnen blik op FC Groningen',
      'FC Groningen-trainer wil geen ruimte geven aan de bezoekers',
      'sc Heerenveen haalt een nieuwe spits',
    ])
    expect(shown.every((item) => item.sourceName === 'RTV Noord')).toBe(true)
  })

  it('shows nothing of FC Groningen without a match around', async () => {
    const server = await serve(rtvSample)

    await importFeed(
      database.db,
      fetcherFor(servers),
      await registeredFeed('www.rtvnoord.nl', 'sport.xml', server.origin),
      groningenRun,
      [],
    )

    const shown = await listRecentItems(database.db, { limit: 20, until: new Date('2026-12-15T00:00:00Z') })

    expect(shown.map((item) => item.title)).toEqual(['sc Heerenveen haalt een nieuwe spits'])
  })
})

describe('the versions of a story', () => {
  const later = new Date('2026-10-22T12:00:00Z')

  /** A version of a story: the headline in the link changes with every update, the code not. */
  function version(code: string, headline: string, pubDate: string) {
    const key = `${headline}~${code}`

    return entry(key, { link: `https://krant.test/regio/${headline}~${code}/`, pubDate, title: headline })
  }

  async function addKeyedFeed(origin: string, domain = 'www.ad.nl') {
    return addFeed(`${origin}/${domain}/rss/`, { domain })
  }

  async function importBody(feed: Awaited<ReturnType<typeof addFeed>>, body: string, now = firstRun) {
    const server = await serve(body)

    await database.db
      .update(feeds)
      .set({ etag: null, lastModified: null, url: `${server.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    return importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), now)
  }

  const shownTitles = async () =>
    (await listArchivePage(database.db, { limit: 50, until: later })).map((item) => item.title)

  it('stores the key of the story with every version, and none for a link without a code', async () => {
    const feed = await addKeyedFeed('http://unused.test')

    await importBody(
      feed,
      feedWith(
        version('aaaa1111', 'bal-rolt', 'Thu, 22 Oct 2026 08:00:00 GMT'),
        version('aaaa1111', 'rust-zonder-doelpunten', 'Thu, 22 Oct 2026 09:00:00 GMT'),
        version('bbbb2222', 'andere-wedstrijd', 'Thu, 22 Oct 2026 08:30:00 GMT'),
        entry('zonder-code'),
      ),
    )

    expect((await itemsInDatabase()).map((row) => [row.title, row.threadKey])).toEqual([
      ['bal-rolt', '~aaaa1111'],
      ['rust-zonder-doelpunten', '~aaaa1111'],
      ['andere-wedstrijd', '~bbbb2222'],
      ['Kop zonder-code', null],
    ])
  })

  it('shows the newest version of each story after a second import, and counts the stories', async () => {
    const feed = await addKeyedFeed('http://unused.test')

    await importBody(
      feed,
      feedWith(
        version('aaaa1111', 'bal-rolt', 'Thu, 22 Oct 2026 08:00:00 GMT'),
        version('bbbb2222', 'andere-wedstrijd', 'Thu, 22 Oct 2026 08:30:00 GMT'),
        entry('zonder-code', { pubDate: 'Thu, 22 Oct 2026 08:45:00 GMT' }),
      ),
    )
    await importBody(
      feed,
      feedWith(
        version('aaaa1111', 'bal-rolt', 'Thu, 22 Oct 2026 08:00:00 GMT'),
        version('aaaa1111', 'eindstand', 'Thu, 22 Oct 2026 10:00:00 GMT'),
        version('bbbb2222', 'andere-wedstrijd', 'Thu, 22 Oct 2026 08:30:00 GMT'),
        entry('zonder-code', { pubDate: 'Thu, 22 Oct 2026 08:45:00 GMT' }),
      ),
      secondRun,
    )

    expect(await itemsInDatabase()).toHaveLength(4)
    expect(await shownTitles()).toEqual(['eindstand', 'Kop zonder-code', 'andere-wedstrijd'])
    expect(await countArchiveItems(database.db, { until: later })).toBe(3)
  })

  it('shows a story whose newest version does not name the club, when an older version did', async () => {
    const feed = await addFeed('http://unused.test/rss/', { domain: 'www.ad.nl', filter: 'club' })

    await importBody(
      feed,
      feedWith(
        version('aaaa1111', 'sc-heerenveen-begint-sterk', 'Thu, 22 Oct 2026 08:00:00 GMT'),
        version('aaaa1111', 'het-eindsignaal-klinkt', 'Thu, 22 Oct 2026 10:00:00 GMT'),
        version('bbbb2222', 'brand-in-schuur', 'Thu, 22 Oct 2026 09:00:00 GMT'),
        version('bbbb2222', 'brand-geblust', 'Thu, 22 Oct 2026 09:30:00 GMT'),
      ),
    )

    expect((await itemsInDatabase()).map((row) => [row.title, row.relevance])).toEqual([
      ['sc-heerenveen-begint-sterk', 'relevant'],
      ['het-eindsignaal-klinkt', 'irrelevant'],
      ['brand-in-schuur', 'irrelevant'],
      ['brand-geblust', 'irrelevant'],
    ])
    expect(await shownTitles()).toEqual(['het-eindsignaal-klinkt'])
  })

  it('gives the key to the items that were stored before, also when the feed has not changed', async () => {
    const feed = await addKeyedFeed('http://unused.test')
    const sourceId = feed.sourceId
    const stored = { feedId: feed.id, publishedAt: new Date('2026-10-22T08:00:00Z'), sourceId }
    const earlier = new Date('2026-10-22T07:00:00Z')

    await database.db.insert(items).values([
      { ...stored, key: 'een', title: 'een', url: 'https://krant.test/regio/een~aaaa1111/' },
      { ...stored, key: 'twee', title: 'twee', url: 'https://krant.test/regio/twee~aaaa1111/' },
      { ...stored, key: 'zonder', publishedAt: earlier, title: 'zonder', url: 'https://krant.test/regio/zonder-code/' },
      {
        ...stored,
        hiddenAt: firstRun,
        key: 'verborgen',
        title: 'verborgen',
        url: 'https://krant.test/regio/verborgen~aaaa1111/',
      },
    ])
    await database.db.update(feeds).set({ etag: '"abc"' }).where(eq(feeds.id, feed.id))

    const server = await serve((request, response) => {
      expect(request.headers['if-none-match']).toBe('"abc"')
      response.writeHead(304)
      response.end()
    })

    await database.db
      .update(feeds)
      .set({ url: `${server.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    expect(await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), later)).toMatchObject({
      kind: 'not-modified',
    })
    expect((await itemsInDatabase()).map((row) => [row.title, row.threadKey])).toEqual([
      ['een', '~aaaa1111'],
      ['twee', '~aaaa1111'],
      ['zonder', null],
      ['verborgen', null],
    ])
    expect(await shownTitles()).toEqual(['twee', 'zonder'])
  })

  it('gives the key to the items with a code of nine letters and digits that were stored before', async () => {
    const feed = await addKeyedFeed('http://unused.test')
    const stored = { feedId: feed.id, publishedAt: new Date('2026-10-22T08:00:00Z'), sourceId: feed.sourceId }

    await database.db.insert(items).values([
      { ...stored, key: 'negen', title: 'negen', url: 'https://krant.test/regio/negen~aaaa11112/' },
      { ...stored, key: 'tien', title: 'tien', url: 'https://krant.test/regio/tien~aaaa111122/' },
      {
        ...stored,
        hiddenAt: firstRun,
        key: 'verborgen',
        title: 'verborgen',
        url: 'https://krant.test/regio/verborgen~aaaa11112/',
      },
    ])

    await importBody(feed, feedWith(entry('anders')), later)

    expect((await itemsInDatabase()).map((row) => [row.title, row.threadKey])).toEqual([
      ['negen', '~aaaa11112'],
      ['tien', null],
      ['verborgen', null],
      ['Kop anders', null],
    ])
  })

  /** The two papers of one publisher, the regional one following N.E.C. */
  async function addPapers() {
    const dagblad = await addFeed('http://ad.test/rss/', {
      domain: 'www.ad.nl',
      publisher: 'dpg-media',
      slug: 'algemeen-dagblad',
    })
    const regio = await addFeed('http://gld.test/rss/', {
      domain: 'www.gelderlander.nl',
      local: true,
      publisher: 'dpg-media',
      slug: 'de-gelderlander',
    })

    await database.pool.query("INSERT INTO source_clubs (source_id, club) SELECT id, 'N.E.C.' FROM sources WHERE local")

    return { dagblad, regio }
  }

  it('shows an article that both newspapers of DPG Media have under one code of nine characters once', async () => {
    const link = 'https://krant.test/sport/een-verzonnen-kop~a25b60e29/'
    const pubDate = 'Thu, 22 Oct 2026 08:00:00 GMT'
    const { dagblad, regio } = await addPapers()

    await importBody(
      dagblad,
      feedWith(entry('ad', { link: link.replace('krant', 'ad'), pubDate, title: 'N.E.C. wint thuis (AD)' })),
    )
    await importBody(
      regio,
      feedWith(entry('gld', { link: link.replace('krant', 'gld'), pubDate, title: 'N.E.C. wint thuis (GLD)' })),
    )

    expect((await itemsInDatabase()).map((row) => row.threadKey)).toEqual(['~a25b60e29', '~a25b60e29'])
    expect(await shownTitles()).toEqual(['N.E.C. wint thuis (GLD)'])
    expect(await countArchiveItems(database.db, { until: later })).toBe(1)
    expect(
      (await listArchivePage(database.db, { limit: 50, sources: ['algemeen-dagblad'], until: later })).map(
        (item) => item.title,
      ),
    ).toEqual(['N.E.C. wint thuis (AD)'])
  })

  it('shows the Algemeen Dagblad for an article that De Gelderlander shares but is not about its clubs', async () => {
    const link = 'https://krant.test/sport/een-verzonnen-kop~a25b60e29/'
    const pubDate = 'Thu, 22 Oct 2026 08:00:00 GMT'
    const { dagblad, regio } = await addPapers()

    await importBody(
      dagblad,
      feedWith(entry('ad', { link: link.replace('krant', 'ad'), pubDate, title: 'sc Heerenveen wint (AD)' })),
    )
    await importBody(
      regio,
      feedWith(entry('gld', { link: link.replace('krant', 'gld'), pubDate, title: 'sc Heerenveen wint (GLD)' })),
    )

    expect(await shownTitles()).toEqual(['sc Heerenveen wint (AD)'])
    expect(await countArchiveItems(database.db, { until: later })).toBe(1)
  })

  it('counts an item with a key as unchanged when the next import finds it the same', async () => {
    const feed = await addKeyedFeed('http://unused.test')
    const body = feedWith(version('aaaa1111', 'bal-rolt', 'Thu, 22 Oct 2026 08:00:00 GMT'))

    expect(await importBody(feed, body)).toMatchObject({ added: 1, unchanged: 0, updated: 0 })
    expect(await importBody(feed, body, secondRun)).toMatchObject({ added: 0, unchanged: 1, updated: 0 })
  })

  it('never joins two sources that have the same key', async () => {
    const krant = await addKeyedFeed('http://unused.test', 'www.ad.nl')
    const andere = await addKeyedFeed('http://unused.test', 'www.gelderlander.nl')

    await importBody(krant, feedWith(version('aaaa1111', 'ad-kop', 'Thu, 22 Oct 2026 08:00:00 GMT')))
    await importBody(andere, feedWith(version('aaaa1111', 'dg-kop', 'Thu, 22 Oct 2026 09:00:00 GMT')))

    expect(await shownTitles()).toEqual(['dg-kop', 'ad-kop'])
    expect(await countArchiveItems(database.db, { until: later })).toBe(2)
  })

  it('gives a source without a rule no key, so a code in its links changes nothing', async () => {
    const feed = await addFeed('http://unused.test/rss/', { domain: 'www.vi.nl' })

    await importBody(
      feed,
      feedWith(
        version('aaaa1111', 'eerste', 'Thu, 22 Oct 2026 08:00:00 GMT'),
        version('aaaa1111', 'tweede', 'Thu, 22 Oct 2026 09:00:00 GMT'),
      ),
    )

    expect((await itemsInDatabase()).map((row) => row.threadKey)).toEqual([null, null])
    expect(await shownTitles()).toEqual(['tweede', 'eerste'])
  })

  describe('of a story that an editor hid', () => {
    const hiddenAt = new Date('2026-10-22T09:30:00Z')
    const reason = 'Fout in het bericht'
    const morning = 'Thu, 22 Oct 2026 08:00:00 GMT'
    const noon = 'Thu, 22 Oct 2026 11:00:00 GMT'

    const addPaper = (domain: string, publisher = 'dpg-media', filter: FeedFilter = 'none') =>
      addFeed(`http://unused.test/${domain}/rss/`, { domain, filter, publisher })

    async function addEditor() {
      const [user] = await database.db
        .insert(adminUsers)
        .values({ email: 'jelle@example.org', role: 'editor' })
        .$returningId()

      return user?.id ?? 0
    }

    /** Hides the stored items of a story and remembers it, the way "Verberg" does. */
    async function hide(threadKey: string) {
      const hiddenBy = await addEditor()
      const hidden = { hiddenAt, hiddenBy, hiddenReason: reason }
      const [first] = await database.db.select().from(items).where(eq(items.threadKey, threadKey)).orderBy(items.id)

      await database.db.update(items).set(hidden).where(eq(items.threadKey, threadKey))
      await rememberHiddenStory(database.db, { sourceId: first?.sourceId ?? 0, threadKey }, hidden)

      return hiddenBy
    }

    const storedByTitle = async (title: string) => (await itemsInDatabase()).find((row) => row.title === title)

    const logged = () => database.db.select().from(auditLog).orderBy(auditLog.id)

    beforeEach(async () => {
      await database.pool.query('DELETE FROM audit_log')
    })

    it('is hidden at once for a later version of the same paper, with the reason and account of the editor', async () => {
      const feed = await addPaper('www.ad.nl')

      await importBody(feed, feedWith(version('aaaa1111', 'bal-rolt', morning)))

      const hiddenBy = await hide('~aaaa1111')

      await importBody(
        feed,
        feedWith(version('aaaa1111', 'eindstand', noon), version('bbbb2222', 'andere-wedstrijd', noon)),
        secondRun,
      )

      const added = await storedByTitle('eindstand')

      expect(added).toMatchObject({ hiddenAt, hiddenBy, hiddenReason: reason })
      expect(await storedByTitle('andere-wedstrijd')).toMatchObject({ hiddenAt: null, hiddenReason: null })
      expect(await shownTitles()).toEqual(['andere-wedstrijd'])
      expect(await logged()).toMatchObject([
        { action: 'item.hide', createdAt: secondRun, itemId: added?.id, reason, userId: null },
      ])
    })

    it('is hidden at once for a version of another paper of the publisher', async () => {
      const dagblad = await addPaper('www.ad.nl')
      const regio = await addPaper('www.gelderlander.nl')

      await importBody(dagblad, feedWith(version('aaaa1111', 'bal-rolt', morning)))
      await hide('~aaaa1111')
      await importBody(regio, feedWith(version('aaaa1111', 'eindstand', noon)), secondRun)

      expect(await storedByTitle('eindstand')).toMatchObject({ hiddenReason: reason })
      expect(await shownTitles()).toEqual([])
    })

    it('leaves a paper of another publisher with the same code alone', async () => {
      const dagblad = await addPaper('www.ad.nl')
      const other = await addPaper('www.gelderlander.nl', 'andere-uitgever')

      await importBody(dagblad, feedWith(version('aaaa1111', 'bal-rolt', morning)))
      await hide('~aaaa1111')
      await importBody(other, feedWith(version('aaaa1111', 'eindstand', noon)), secondRun)

      expect(await shownTitles()).toEqual(['eindstand'])
      expect(await logged()).toEqual([])
    })

    it('is hidden when the editor shows it while the import moves it to another hidden story', async () => {
      const feed = await addPaper('www.ad.nl')

      await importBody(
        feed,
        feedWith(version('aaaa1111', 'bal-rolt', morning), version('bbbb2222', 'andere-wedstrijd', morning)),
      )
      await hide('~aaaa1111')

      const moving = await storedByTitle('andere-wedstrijd')
      // The same item, so the same key, with the link of the other story.
      const linked = entry('andere-wedstrijd~bbbb2222', {
        link: 'https://krant.test/regio/andere-wedstrijd~aaaa1111/',
        pubDate: morning,
        title: 'andere-wedstrijd',
      })

      await database.db.update(items).set({ hiddenAt, hiddenReason: 'Dubbel bericht' }).where(eq(items.id, moving!.id))

      let locked: () => void
      const isLocked = new Promise<void>((resolve) => {
        locked = resolve
      })
      // Holds the story, so the import waits after it has read the item as hidden.
      const meanwhile = database.db.transaction(async (transaction) => {
        await lockHiddenStories(transaction, feed.sourceId, ['~aaaa1111'])
        locked()
        await untilOneWaits(database.pool)
        await transaction.update(items).set({ hiddenAt: null, hiddenReason: null }).where(eq(items.id, moving!.id))
      })

      await isLocked
      await importBody(feed, feedWith(linked), secondRun)
      await meanwhile

      expect(await storedByTitle('andere-wedstrijd')).toMatchObject({ hiddenReason: reason, threadKey: '~aaaa1111' })
    })

    it('is hidden when an item from before the rule gets its key', async () => {
      const feed = await addPaper('www.ad.nl')

      await importBody(feed, feedWith(version('aaaa1111', 'bal-rolt', morning), version('aaaa1111', 'eindstand', noon)))

      const early = await storedByTitle('eindstand')

      await database.db.update(items).set({ threadKey: null }).where(eq(items.id, early!.id))
      await hide('~aaaa1111')
      await importBody(feed, feedWith(), secondRun)

      expect(await storedByTitle('eindstand')).toMatchObject({ hiddenReason: reason, threadKey: '~aaaa1111' })
      expect(await logged()).toMatchObject([{ action: 'item.hide', itemId: early?.id, userId: null }])
    })

    it('hides no new version once the story is shown again', async () => {
      const feed = await addPaper('www.ad.nl')

      await importBody(feed, feedWith(version('aaaa1111', 'bal-rolt', morning)))
      await hide('~aaaa1111')

      const [first] = await itemsInDatabase()

      await database.db.update(items).set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })
      await forgetHiddenStory(database.db, { sourceIds: [first?.sourceId ?? 0], threadKey: '~aaaa1111' })
      await importBody(feed, feedWith(version('aaaa1111', 'eindstand', noon)), secondRun)

      expect(await storedByTitle('eindstand')).toMatchObject({ hiddenAt: null })
      expect(await logged()).toEqual([])
    })

    it('hides an item that joins the story with a new link, and leaves one that had its key alone', async () => {
      const feed = await addPaper('www.ad.nl')
      const linked = (key: string, code: string) =>
        entry(key, { link: `https://krant.test/regio/kop~${code}/`, pubDate: morning, title: key })

      await importBody(feed, feedWith(linked('had-de-code', 'aaaa1111'), linked('krijgt-de-code', 'bbbb2222')))
      await rememberHiddenStory(
        database.db,
        { sourceId: feed.sourceId, threadKey: '~aaaa1111' },
        { hiddenAt, hiddenBy: await addEditor(), hiddenReason: reason },
      )
      // Both are visible, as after a decision on the page of the mail. Only the second moves.
      await importBody(
        feed,
        feedWith(linked('had-de-code', 'aaaa1111'), linked('krijgt-de-code', 'aaaa1111')),
        secondRun,
      )

      expect(await storedByTitle('had-de-code')).toMatchObject({ hiddenAt: null })
      expect(await storedByTitle('krijgt-de-code')).toMatchObject({ hiddenReason: reason, threadKey: '~aaaa1111' })
    })

    it('keeps a new doubtful version out of the mail about doubtful items', async () => {
      const feed = await addPaper('www.ad.nl', 'dpg-media', 'club')

      // Made-up headlines about the town, which the filter finds `doubtful`.
      await importBody(feed, feedWith(version('aaaa1111', 'Brand in Heerenveen', morning)))
      await hide('~aaaa1111')
      await importBody(
        feed,
        feedWith(
          version('aaaa1111', 'Brand in Heerenveen is onder controle', noon),
          version('bbbb2222', 'Ongeluk op de A7 bij Heerenveen', noon),
        ),
        secondRun,
      )

      expect((await itemsInDatabase()).map((row) => row.relevance)).toEqual(['doubtful', 'doubtful', 'doubtful'])
      expect((await newLines(database.db, later)).map((line) => line.title)).toEqual([
        'Ongeluk op de A7 bij Heerenveen',
      ])
    })

    describe('during an import of the feed', () => {
      // With one item before them these fill the first batch of 500, so what comes after them
      // is in the second.
      const fillers = Array.from({ length: 499 }, (_, index) => entry(`ander-${index}`))
      const first = version('aaaa1111', 'bal-rolt', morning)
      const next = version('aaaa1111', 'eindstand', noon)

      type Transaction = Parameters<Parameters<typeof database.db.transaction>[0]>[0]

      /**
       * Imports the feed during an action of an editor, which locks as "Verberg" and "Toon
       * weer" do: the story first, and the items only once the import waits.
       */
      async function importDuring(
        feed: Awaited<ReturnType<typeof addFeed>>,
        body: string,
        story: (transaction: Transaction) => Promise<unknown>,
        item: (transaction: Transaction) => Promise<unknown>,
      ) {
        let locked: () => void
        const isLocked = new Promise<void>((resolve) => {
          locked = resolve
        })
        const action = database.db.transaction(async (transaction) => {
          await story(transaction)
          locked()
          await untilOneWaits(database.pool)
          await item(transaction)
        })

        await isLocked

        const [report] = await Promise.all([importBody(feed, body, secondRun), action])

        return report
      }

      /** The two steps of "Verberg" on the story of the feed, for `importDuring`. */
      const verbergOf = async (feed: Awaited<ReturnType<typeof addFeed>>) => {
        const hide = { hiddenAt, hiddenBy: await addEditor(), hiddenReason: reason }

        return {
          item: (id: number) => (transaction: Transaction) =>
            transaction.update(items).set(hide).where(eq(items.id, id)),
          story: (transaction: Transaction) =>
            rememberHiddenStory(transaction, { sourceId: feed.sourceId, threadKey: '~aaaa1111' }, hide),
        }
      }

      it('lets "Verberg" finish in a feed of 501 items, and hides the new version in the second batch', async () => {
        const feed = await addPaper('www.ad.nl')

        await importBody(feed, feedWith(first, ...fillers))

        const stored = await storedByTitle('bal-rolt')
        const verberg = await verbergOf(feed)

        const report = await importDuring(
          feed,
          feedWith(first, ...fillers, next),
          verberg.story,
          verberg.item(stored!.id),
        )

        expect(report).toMatchObject({ added: 1, kind: 'imported', unchanged: 500, updated: 0 })
        expect(await storedByTitle('bal-rolt')).toMatchObject({ hiddenReason: reason })
        expect(await storedByTitle('eindstand')).toMatchObject({ hiddenReason: reason })
        expect(await logged()).toMatchObject([{ action: 'item.hide', userId: null }])
      })

      it('lets "Toon weer" finish in a feed of 501 items, and shows the new version in the second batch', async () => {
        const feed = await addPaper('www.ad.nl')

        await importBody(feed, feedWith(first, ...fillers))
        await hide('~aaaa1111')

        const stored = await storedByTitle('bal-rolt')

        const report = await importDuring(
          feed,
          feedWith(first, ...fillers, next),
          (transaction) => forgetHiddenStory(transaction, { sourceIds: [feed.sourceId], threadKey: '~aaaa1111' }),
          (transaction) =>
            transaction
              .update(items)
              .set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })
              .where(eq(items.id, stored!.id)),
        )

        expect(report).toMatchObject({ added: 1, kind: 'imported', unchanged: 500, updated: 0 })
        expect(await storedByTitle('bal-rolt')).toMatchObject({ hiddenAt: null })
        expect(await storedByTitle('eindstand')).toMatchObject({ hiddenAt: null })
        expect(await logged()).toEqual([])
      })

      it('waits for "Verberg" of a story with old items in both batches before it writes one', async () => {
        const feed = await addPaper('www.ad.nl')
        const body = feedWith(first, ...fillers, next)

        await importBody(feed, body)

        const stored = await storedByTitle('bal-rolt')
        const verberg = await verbergOf(feed)

        const report = await importDuring(feed, body, verberg.story, verberg.item(stored!.id))

        expect(report).toMatchObject({ added: 0, kind: 'imported', unchanged: 501 })
        expect(await storedByTitle('bal-rolt')).toMatchObject({ hiddenReason: reason })
        expect(await logged()).toEqual([])
      })

      // The mail locks every remembered story first, also one whose items it doesn't decide on.
      it('lets a decision on the page of a mail finish in a feed of 501 items', async () => {
        const feed = await addPaper('www.ad.nl')

        await importBody(feed, feedWith(first, ...fillers))
        await hide('~aaaa1111')

        const mailed = await storedByTitle('Kop ander-0')

        await importDuring(feed, feedWith(first, ...fillers, next), lockEveryHiddenStory, (transaction) =>
          transaction.update(items).set({ hiddenAt }).where(eq(items.id, mailed!.id)),
        )

        expect(await storedByTitle('Kop ander-0')).toMatchObject({ hiddenAt })
        expect(await storedByTitle('eindstand')).toMatchObject({ hiddenReason: reason })
      })

      it('waits for "Verberg" of a story that an item leaves before it writes that item', async () => {
        const feed = await addPaper('www.ad.nl')
        const linked = (code: string) =>
          entry('verhuist', { link: `https://krant.test/regio/kop~${code}/`, pubDate: morning, title: 'verhuist' })

        await importBody(feed, feedWith(linked('aaaa1111')))

        const stored = await storedByTitle('verhuist')
        const verberg = await verbergOf(feed)

        await importDuring(feed, feedWith(linked('bbbb2222')), verberg.story, verberg.item(stored!.id))

        // Hidden before the import wrote it, so it keeps every column, its story too.
        expect(await storedByTitle('verhuist')).toMatchObject({ hiddenReason: reason, threadKey: '~aaaa1111' })
      })
    })
  })
})

describe('a story that several papers of Mediahuis have', () => {
  const later = new Date('2026-10-22T20:00:00Z')
  const friday = 'Thu, 22 Oct 2026 15:00:00 GMT'
  const headline = 'Spits na zege: ’Dit is mooi’'

  const addPaper = (domain: string, publisher: null | string = 'mediahuis', local = false) =>
    addFeed(`http://${domain}/rss/`, { domain, local, publisher, slug: domain.replaceAll('.', '-') })

  async function importBody(feed: Awaited<ReturnType<typeof addFeed>>, body: string, now = firstRun) {
    const server = await serve(body)

    await database.db
      .update(feeds)
      .set({ etag: null, lastModified: null, url: `${server.origin}/rss/` })
      .where(eq(feeds.id, feed.id))

    return importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), now)
  }

  /** One article as a paper puts it in its feed: a link with an article code of its own. */
  const article = (paper: string, title = headline, pubDate = friday) =>
    feedWith(entry(paper, { link: `https://${paper}.test/sport/spits/${paper.length}.html`, pubDate, title }))

  const shown = async () =>
    (await listArchivePage(database.db, { limit: 50, until: later })).map((item) => [item.sourceName, item.title])

  async function threePapers() {
    return {
      haarlem: await addPaper('www.haarlemsdagblad.nl'),
      ijmuiden: await addPaper('www.ijmuidercourant.nl'),
      noord: await addPaper('www.noordhollandsdagblad.nl'),
    }
  }

  it('shows the same headline of three papers once, the quotes straight or curly', async () => {
    const { haarlem, ijmuiden, noord } = await threePapers()

    await importBody(ijmuiden, article('ijmuiden'))
    await importBody(haarlem, article('haarlem', "Spits na zege: 'Dit is mooi'"))
    await importBody(noord, article('noordholland'))

    expect(new Set((await itemsInDatabase()).map((row) => row.threadKey)).size).toBe(1)
    expect(await shown()).toHaveLength(1)
    expect(await countArchiveItems(database.db, { until: later })).toBe(1)
  })

  it('keeps the same headline of another day and of another publisher apart', async () => {
    const { haarlem, ijmuiden } = await threePapers()
    const andere = await addPaper('www.nd.nl', null)

    await importBody(ijmuiden, article('ijmuiden'))
    await importBody(haarlem, article('haarlem', headline, 'Wed, 21 Oct 2026 15:00:00 GMT'))
    await importBody(andere, article('anders'))

    expect(await shown()).toHaveLength(3)
  })

  it('changes the key when the headline or the day changes in the feed', async () => {
    const { ijmuiden } = await threePapers()

    await importBody(ijmuiden, article('ijmuiden'))
    const [first] = await itemsInDatabase()

    expect(await importBody(ijmuiden, article('ijmuiden', 'Een andere kop'), secondRun)).toMatchObject({ updated: 1 })
    const [renamed] = await itemsInDatabase()

    await importBody(ijmuiden, article('ijmuiden', 'Een andere kop', 'Wed, 21 Oct 2026 15:00:00 GMT'), secondRun)
    const [moved] = await itemsInDatabase()

    expect(first?.threadKey).toMatch(/^2026-10-22:/u)
    expect(renamed?.threadKey).not.toBe(first?.threadKey)
    expect(moved?.threadKey).toMatch(/^2026-10-21:/u)
  })

  it('makes the key of an item without a time from the time we first saw it, and keeps it', async () => {
    const { ijmuiden } = await threePapers()
    const body = feedWith(entry('zonder-tijd', { pubDate: 'geen datum', title: headline }))

    await importBody(ijmuiden, body)
    const [first] = await itemsInDatabase()

    expect(first?.threadKey).toMatch(/^\d{4}-\d{2}-\d{2}:/u)
    expect(await importBody(ijmuiden, body, new Date('2026-11-30T12:00:00Z'))).toMatchObject({ unchanged: 1 })
    expect((await itemsInDatabase())[0]?.threadKey).toBe(first?.threadKey)
  })

  it('gives stored items their key at the next import, and leaves a hidden item alone', async () => {
    const { haarlem, ijmuiden } = await threePapers()

    await importBody(ijmuiden, article('ijmuiden'))
    await importBody(haarlem, article('haarlem'))
    await database.db.update(items).set({ threadKey: null })
    await database.db.update(items).set({ hiddenAt: firstRun }).where(eq(items.sourceId, haarlem.sourceId))

    // The feed of IJmuiden no longer lists the item, so the key comes from what is stored.
    await importBody(ijmuiden, feedWith(), secondRun)
    await importBody(haarlem, feedWith(), secondRun)

    const rows = await itemsInDatabase()

    expect(rows.find((row) => row.sourceId === ijmuiden.sourceId)?.threadKey).toMatch(/^2026-10-22:/u)
    expect(rows.find((row) => row.sourceId === haarlem.sourceId)).toMatchObject({ hiddenAt: firstRun, threadKey: null })
  })
})

describe('an item that cannot be stored', () => {
  it('is skipped and reported, and the rest of the feed is stored', async () => {
    const server = await serve(
      feedWith(
        entry('goed-1'),
        entry('slecht-1', { link: 'javascript:alert(1)' }),
        '<item><link>https://krant.test/zonder-kop</link><guid>slecht-2</guid></item>',
        entry('goed-2'),
      ),
    )
    const feed = await addFeed(`${server.origin}/rss/`)

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toEqual({
      added: 2,
      kind: 'imported',
      relevance: { doubtful: 0, irrelevant: 0, relevant: 2 },
      skipped: [
        { position: 2, reason: 'the link does not start with http or https' },
        { position: 3, reason: 'there is no headline' },
      ],
      unchanged: 0,
      updated: 0,
      url: feed.url,
    })
    expect((await itemsInDatabase()).map((row) => row.key)).toEqual(['goed-1', 'goed-2'])
  })

  it('does not touch a known item that comes back without a headline', async () => {
    const good = await serve(feedWith(entry('g1')))
    const feed = await addFeed(`${good.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const bad = await serve(feedWith('<item><link>https://krant.test/g1</link><guid>g1</guid></item>'))
    const report = await importFeed(database.db, fetcherFor(servers), { ...feed, url: `${bad.origin}/rss/` }, secondRun)

    expect(report).toMatchObject({ added: 0, skipped: [{ position: 1 }], unchanged: 0, updated: 0 })
    expect((await itemsInDatabase())[0]).toMatchObject({ lastSeenAt: firstRun, title: 'Kop g1' })
  })
})

describe('importing a podcast', () => {
  /**
   * An episode as a podcast feed writes it: with a page, an MP3 file, a description and a
   * duration.
   */
  function episode(
    key: string,
    {
      duration = '2216',
      link = `https://podcast.test/e/${key}/`,
      number,
      season,
      title = `Aflevering ${key}`,
    }: { duration?: string; link?: string; number?: string; season?: string; title?: string } = {},
  ) {
    return (
      `<item><title>${title}</title>` +
      (link === '' ? '' : `<link>${link}</link>`) +
      `<guid isPermaLink="false">${key}</guid><pubDate>Tue, 20 Oct 2026 00:31:00 +0200</pubDate>` +
      '<description>Een verzonnen beschrijving met shownotes.</description>' +
      `<enclosure url="https://mcdn.podcast.test/${key}.mp3" length="53188902" type="audio/mpeg"/>` +
      `<itunes:duration>${duration}</itunes:duration>` +
      (number === undefined ? '' : `<itunes:episode>${number}</itunes:episode>`) +
      (season === undefined ? '' : `<itunes:season>${season}</itunes:season>`) +
      '</item>'
    )
  }

  const podcastFeed = (...entries: string[]) =>
    '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">' +
    `<channel><title>Een verzonnen podcast</title>${entries.join('')}</channel></rss>`

  it('stores the title, the page of the episode, the time and the facts, and skips an episode without a page', async () => {
    const server = await serve(
      podcastFeed(
        episode('een', { number: '16', season: '9' }),
        episode('zonder-pagina', { link: '' }),
        episode('twee', { duration: 'lang', title: 'Tweede' }),
      ),
    )
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'podcast.test', kind: 'podcast' })

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ added: 2, skipped: [{ position: 2, reason: 'there is no link' }] })
    expect(formatReport(report)).toContain('item 2 skipped: there is no link')
    expect(await itemsInDatabase()).toMatchObject([
      {
        durationSeconds: 2216,
        episodeNumber: 16,
        key: 'een',
        publishedAt: new Date('2026-10-19T22:31:00Z'),
        seasonNumber: 9,
        title: 'Aflevering een',
        url: 'https://podcast.test/e/een/',
      },
      {
        durationSeconds: null,
        episodeNumber: null,
        key: 'twee',
        seasonNumber: null,
        title: 'Tweede',
        url: 'https://podcast.test/e/twee/',
      },
    ])
    expect(JSON.stringify(await itemsInDatabase())).not.toMatch(/mp3|shownotes/u)
  })

  it('makes no duplicates when it runs twice, and updates a title that changed', async () => {
    const server = await serve(podcastFeed(episode('een'), episode('twee')))
    const feed = await addFeed(`${server.origin}/rss/`, { domain: 'podcast.test', kind: 'podcast' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const changed = await serve(podcastFeed(episode('een', { title: 'Nieuwe titel' }), episode('twee')))
    const report = await importFeed(
      database.db,
      fetcherFor(servers),
      { ...feed, url: `${changed.origin}/rss/` },
      secondRun,
    )

    expect(report).toMatchObject({ added: 0, unchanged: 1, updated: 1 })
    expect((await itemsInDatabase()).map((row) => row.title)).toEqual(['Nieuwe titel', 'Aflevering twee'])
  })

  it('fills in the facts of an episode that was stored without them, and counts it as updated', async () => {
    const before = await serve(podcastFeed(episode('een', { duration: '0' })))
    const feed = await addFeed(`${before.origin}/rss/`, { domain: 'podcast.test', kind: 'podcast' })

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect((await itemsInDatabase())[0]).toMatchObject({ durationSeconds: null, episodeNumber: null })

    const after = await serve(podcastFeed(episode('een', { number: '16', season: '9' })))
    const report = await importFeed(
      database.db,
      fetcherFor(servers),
      { ...feed, url: `${after.origin}/rss/` },
      secondRun,
    )

    expect(report).toMatchObject({ added: 0, unchanged: 0, updated: 1 })
    expect((await itemsInDatabase())[0]).toMatchObject({ durationSeconds: 2216, episodeNumber: 16, seasonNumber: 9 })
  })

  it('keeps an episode and an item of another source with the same GUID apart', async () => {
    const server = await serve(podcastFeed(episode('gelijk')))
    const other = await serve(feedWith(entry('gelijk')))
    const podcast = await addFeed(`${server.origin}/rss/`, { domain: 'podcast.test', kind: 'podcast' })
    const news = await addFeed(`${other.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), podcast, firstRun)
    await importFeed(database.db, fetcherFor(servers), news, firstRun)

    expect(await itemsInDatabase()).toHaveLength(2)
  })
})

describe('importing De Bestuurskamer, the way the register has it', () => {
  const sample = readFileSync(new URL('./fixtures/bestuurskamer-sample.xml', import.meta.url), 'utf8')
  const bestuurskamerRun = new Date('2026-12-19T12:00:00Z')

  /** The feed of De Bestuurskamer as the seed registers it, pointed at the test server. */
  async function bestuurskamerFeed(origin: string) {
    await seedSources(database.db)

    const [row] = await database.db
      .select({ id: feeds.id })
      .from(feeds)
      .innerJoin(sources, eq(feeds.sourceId, sources.id))
      .where(eq(sources.slug, 'de-bestuurskamer'))

    await database.db
      .update(feeds)
      .set({ url: `${origin}/rss/` })
      .where(eq(feeds.id, row?.id ?? 0))

    return storedFeed(row?.id ?? 0)
  }

  it('takes every episode as relevant, with the page of the episode and not the MP3 file', async () => {
    const server = await serve(sample)
    const feed = await bestuurskamerFeed(server.origin)

    expect(feed.filter).toBe('none')

    const report = await importFeed(database.db, fetcherFor(servers), feed, bestuurskamerRun)

    expect(report).toMatchObject({ added: 3, skipped: [] })
    expect((await itemsInDatabase()).map((row) => [row.title, row.relevance, row.url])).toEqual([
      [
        'Zo ging het bij een verzonnen bestuur | De verzonnen bestuurskamer',
        'relevant',
        'https://speler.test/shows/verzonnen/een',
      ],
      [
        'Dit gebeurde er precies bij de verzonnen derby | S2E17',
        'relevant',
        'https://speler.test/shows/verzonnen/twee',
      ],
      ['De winterstop, met een verzonnen gast', 'relevant', 'https://speler.test/shows/verzonnen/drie'],
    ])
    expect(JSON.stringify(await itemsInDatabase())).not.toMatch(
      /mp3|shownotes|intro|images\.maker|Een verzonnen maker/u,
    )
  })
})

describe('a feed with very many items', () => {
  it('is stored in batches, and a second run makes no duplicates', async () => {
    const server = await serve(feedWith(...Array.from({ length: 1200 }, (_, index) => entry(`g${index}`))))
    const feed = await addFeed(`${server.origin}/rss/`)
    const fetcher = fetcherFor(servers)

    expect(await importFeed(database.db, fetcher, feed, firstRun)).toMatchObject({ added: 1200 })
    expect(await importFeed(database.db, fetcher, feed, secondRun)).toMatchObject({ added: 0, unchanged: 1200 })
    expect(await itemsInDatabase()).toHaveLength(1200)
  })
})

describe('the ETag and Last-Modified', () => {
  const conditional: Handler = (request, response) => {
    if (request.headers['if-none-match'] === '"v1"') {
      response.writeHead(304)
      response.end()
    } else {
      response.writeHead(200, { ...xml, ETag: '"v1"', 'Last-Modified': 'Wed, 21 Oct 2026 07:28:00 GMT' })
      response.end(feedWith(entry('g1')))
    }
  }

  it('are saved with the items, and sent the next time', async () => {
    const server = await serve(conditional)
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const saved = await storedFeed(feed.id)

    expect(saved).toMatchObject({ etag: '"v1"', lastModified: 'Wed, 21 Oct 2026 07:28:00 GMT' })

    await importFeed(database.db, fetcherFor(servers), saved, secondRun)

    const asked = server.requests.filter((request) => request.url === '/rss/')

    expect(asked[1]?.headers['if-none-match']).toBe('"v1"')
    expect(asked[1]?.headers['if-modified-since']).toBe('Wed, 21 Oct 2026 07:28:00 GMT')
  })

  it('make the importer do nothing when the source says nothing changed', async () => {
    const server = await serve(conditional)
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    const report = await importFeed(database.db, fetcherFor(servers), await storedFeed(feed.id), secondRun)

    expect(report).toEqual({ kind: 'not-modified', url: feed.url })
    expect((await itemsInDatabase())[0]?.lastSeenAt).toEqual(firstRun)
    expect(await storedFeed(feed.id)).toMatchObject({ etag: '"v1"' })
  })

  it('stay as they were when the feed cannot be read', async () => {
    const server = await serve(conditional)
    const feed = await addFeed(`${server.origin}/rss/`)

    await importFeed(database.db, fetcherFor(servers), feed, firstRun)
    await database.db.update(feeds).set({ etag: '"v0"' }).where(eq(feeds.id, feed.id))

    const broken = await serve((_request, response) => {
      response.writeHead(200, { ...xml, ETag: '"v2"' })
      response.end('<rss version="2.0"><channel><item><title>Kop')
    })
    const report = await importFeed(
      database.db,
      fetcherFor(servers),
      { ...(await storedFeed(feed.id)), url: `${broken.origin}/rss/` },
      secondRun,
    )

    expect(report).toMatchObject({ kind: 'error' })
    expect(await storedFeed(feed.id)).toMatchObject({ etag: '"v0"' })
    expect(await itemsInDatabase()).toHaveLength(1)
  })

  it('stay as they were, and no item is stored, when the database refuses the items', async () => {
    const server = await serve(conditional)
    const feed = await addFeed(`${server.origin}/rss/`)

    // A feed that is not in the register: the database refuses the items, and the transaction
    // takes everything back.
    await expect(
      importFeed(database.db, fetcherFor(servers), { ...feed, sourceId: feed.sourceId + 1000 }, firstRun),
    ).rejects.toThrow()

    expect(await storedFeed(feed.id)).toMatchObject({ etag: null, lastModified: null })
    expect(await itemsInDatabase()).toHaveLength(0)
  })
})

describe('a feed the source does not give', () => {
  it('is reported when robots.txt forbids it, and nothing is stored', async () => {
    const server = await serve(recording, { '/robots.txt': reply(200, 'User-agent: *\nDisallow: /rss/\n') })
    const feed = await addFeed(`${server.origin}/rss/`)

    expect(await importFeed(database.db, fetcherFor(servers), feed, firstRun)).toEqual({
      kind: 'blocked-by-robots',
      url: feed.url,
    })
    expect(await itemsInDatabase()).toHaveLength(0)
  })

  it('is reported when the source asks us to wait', async () => {
    const server = await serve(reply(429, 'Te druk', { 'Retry-After': '120' }))
    const feed = await addFeed(`${server.origin}/rss/`)

    expect(await importFeed(database.db, fetcherFor(servers), feed, firstRun)).toEqual({
      kind: 'wait',
      retryAfterSeconds: 120,
      url: feed.url,
    })
  })

  it.each([
    ['an error from the source', reply(500, 'Kapot'), 'HTTP 500'],
    [
      'a page that is no feed',
      reply(200, '<html><body>Accepteer de cookies</body></html>', { 'Content-Type': 'text/html' }),
      'not an RSS or Atom feed',
    ],
    [
      'a feed that stops halfway',
      reply(200, '<rss version="2.0"><channel><item><title>Kop</title>', xml),
      'not well-formed XML',
    ],
    [
      'a section that is not there, which answers 404 with an empty RSS body',
      reply(404, '<rss version="2.0"><channel><title>Sport</title></channel></rss>', xml),
      'HTTP 404',
    ],
  ])('is reported as an error for %s', async (_, handler, message) => {
    const server = await serve(handler)
    const feed = await addFeed(`${server.origin}/rss/`)

    const report = await importFeed(database.db, fetcherFor(servers), feed, firstRun)

    expect(report).toMatchObject({ kind: 'error', message: expect.stringContaining(message) as string, url: feed.url })
    expect(await itemsInDatabase()).toHaveLength(0)
  })
})

describe('importing all feeds', () => {
  it('reads the feeds of the sources that are switched on, and not those of a source that is switched off', async () => {
    const on = await serve(feedWith(entry('g1')))
    const off = await serve(feedWith(entry('g2')))

    await addFeed(`${on.origin}/rss/`, { domain: 'aan.test' })
    await addFeed(`${off.origin}/rss/`, { domain: 'uit.test', enabled: false })

    const reports = await importAll()

    expect(reports).toHaveLength(1)
    expect(off.requests).toHaveLength(0)
    expect((await itemsInDatabase()).map((row) => row.key)).toEqual(['g1'])
  })

  it('reports on every feed, and a feed that fails does not stop the next', async () => {
    const down = await serve(reply(503, 'Onderhoud'))
    const broken = await serve(reply(200, 'geen feed', xml))
    const good = await serve(feedWith(entry('g1'), entry('g2')))

    await addFeed(`${down.origin}/rss/`, { domain: 'a.test' })
    await addFeed(`${broken.origin}/rss/`, { domain: 'b.test' })
    await addFeed(`${good.origin}/rss/`, { domain: 'c.test' })

    const reports = await importAll()

    expect(reports.map((report) => report.kind)).toEqual(['wait', 'error', 'imported'])
    expect(reports[2]).toMatchObject({ added: 2 })
    expect(await itemsInDatabase()).toHaveLength(2)
  })

  it('lets a source have more than one feed, and reads the item of two feeds once', async () => {
    const one = await serve(feedWith(entry('g1', { title: 'Uit feed een' })))
    const two = await serve(feedWith(entry('g1', { title: 'Uit feed twee' }), entry('g2')))
    const first = await addFeed(`${one.origin}/rss/`)

    await database.db.insert(feeds).values({ sourceId: first.sourceId, url: `${two.origin}/rss/` })

    await importAll()

    const rows = await itemsInDatabase()

    expect(rows.map((row) => row.key)).toEqual(['g1', 'g2'])
    expect(rows[0]?.title).toBe('Uit feed twee')
  })

  it('reads the robots.txt of a host once for all its feeds', async () => {
    const server = await serve(feedWith(entry('g1')), { '/rss/twee': reply(200, feedWith(entry('g2')), xml) })
    const first = await addFeed(`${server.origin}/rss/`)

    await database.db.insert(feeds).values({ sourceId: first.sourceId, url: `${server.origin}/rss/twee` })
    await importAll()

    expect(server.paths().filter((path) => path === '/robots.txt')).toHaveLength(1)
  })

  it('has nothing to do without feeds', async () => {
    expect(await importAll()).toEqual([])
    expect(await listFeedsToImport(database.db)).toEqual([])
  })
})

const noRelevance = { doubtful: 0, irrelevant: 0, relevant: 0 }

describe('the report', () => {
  const url = 'https://krant.test/rss/'

  it('has a line for each feed with the counts', () => {
    expect(
      formatReport({ added: 3, kind: 'imported', relevance: noRelevance, skipped: [], unchanged: 40, updated: 2, url }),
    ).toBe('https://krant.test/rss/: 3 new, 2 updated, 40 unchanged, 0 skipped')
  })

  it('says how many items fell in each relevance', () => {
    const relevance = { doubtful: 4, irrelevant: 11, relevant: 30 }

    expect(formatReport({ added: 3, kind: 'imported', relevance, skipped: [], unchanged: 40, updated: 2, url })).toBe(
      'https://krant.test/rss/: 3 new, 2 updated, 40 unchanged, 0 skipped; 30 relevant, 4 doubtful, 11 irrelevant',
    )
  })

  it('has a line for each item that was skipped, with its place and the reason', () => {
    const skipped = [
      { position: 2, reason: 'there is no link' },
      { position: 9, reason: 'there is no headline' },
    ]

    expect(
      formatReport({
        added: 1,
        kind: 'imported',
        relevance: noRelevance,
        skipped,
        unchanged: 0,
        updated: 0,
        url,
      }).split('\n'),
    ).toEqual([
      'https://krant.test/rss/: 1 new, 0 updated, 0 unchanged, 2 skipped',
      '  item 2 skipped: there is no link',
      '  item 9 skipped: there is no headline',
    ])
  })

  it('says what happened when a feed was not read', () => {
    expect(formatReport({ kind: 'not-modified', url })).toBe(
      'https://krant.test/rss/: not modified since the last time',
    )
    expect(formatReport({ kind: 'blocked-by-robots', url })).toBe(
      'https://krant.test/rss/: not read, robots.txt does not allow it',
    )
    expect(formatReport({ kind: 'wait', retryAfterSeconds: 90, url })).toBe(
      'https://krant.test/rss/: not read, the source asks us to wait 90 seconds',
    )
    expect(formatReport({ kind: 'wait', retryAfterSeconds: null, url })).toBe(
      'https://krant.test/rss/: not read, the source asks us to wait',
    )
    expect(formatReport({ failuresInARow: 0, kind: 'postponed', retryAt: new Date('2026-10-22T11:30:00Z'), url })).toBe(
      'https://krant.test/rss/: not read, the source asked us to wait until 2026-10-22 11:30:00 UTC',
    )
    expect(formatReport({ failuresInARow: 4, kind: 'postponed', retryAt: new Date('2026-10-22T11:59:00Z'), url })).toBe(
      'https://krant.test/rss/: not read, it failed 4 runs in a row; next try from 2026-10-22 11:59:00 UTC',
    )
  })

  it('leaves control characters out of a message that came from outside, and cuts it off', () => {
    const line = formatReport({
      kind: 'error',
      message: `\u001b[31mrood\u001b[0m\nnieuwe regel ${'x'.repeat(400)}`,
      url,
    })

    expect(line).not.toMatch(/\p{Cc}/u)
    // 300 characters at most, the length of a reason in the database.
    expect(line.slice(`${url}: failed, `.length)).toHaveLength(300)
    expect(line.endsWith('…')).toBe(true)
  })
})
