import { and, asc, eq, isNotNull } from 'drizzle-orm'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import {
  consentStatuses,
  everyStory,
  feeds,
  items,
  leagueResults,
  matches,
  matchGoals,
  matchQuoteLimits,
  matchQuotes,
  persons,
  playerPositions,
  players,
  playerSeasonStats,
  sourceClubs,
  sourceKinds,
  sources,
  standings,
  wikipediaPages,
} from './schema.ts'
import { seasonOf } from './season.ts'
import {
  madeUpForumThread,
  madeUpGoals,
  madeUpLeagueResults,
  madeUpMatches,
  madeUpOldMatches,
  madeUpPlayerStats,
  madeUpReportMatch,
  madeUpSquad,
  realSources,
  removeTestSources,
  seedMatches,
  seedRealSources,
  seedSources,
  seedSquad,
  testSources,
} from './seed.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const seedScript = fileURLToPath(new URL('./seed.ts', import.meta.url))

/** Runs `pnpm db:seed` against the test database, with the given SITE_ENV. */
function runSeedScript(siteEnv: string) {
  return promisify(execFile)(process.execPath, [seedScript], {
    env: { ...process.env, DATABASE_URL: database.url, SITE_ENV: siteEnv },
  })
}

describe('the seed', () => {
  beforeEach(async () => {
    await database.pool.query('DELETE FROM sources')
  })

  it('makes no duplicates when it runs again', async () => {
    await seedSources(database.db)
    await seedSources(database.db)

    expect(await database.db.select().from(sources)).toHaveLength(testSources.length + realSources.length)
    expect(await database.db.select().from(feeds)).toHaveLength(
      realSources.reduce((count, source) => count + source.feeds.length, 0),
    )
  })

  it('leaves the ETag and Last-Modified of a feed alone when it runs again', async () => {
    await seedSources(database.db)
    await database.pool.query("UPDATE feeds SET etag = '\"v1\"', last_modified = 'Wed, 21 Oct 2026 07:28:00 GMT'")
    await seedSources(database.db)

    const rows = await database.db.select().from(feeds)

    expect(rows).not.toHaveLength(0)
    expect(rows.every((feed) => feed.etag === '"v1"' && feed.lastModified === 'Wed, 21 Oct 2026 07:28:00 GMT')).toBe(
      true,
    )
  })

  it('leaves the filter of a feed alone when it runs again, so a feed set to club stays so', async () => {
    await seedSources(database.db)
    await database.pool.query("UPDATE feeds SET filter = 'club'")
    await seedSources(database.db)

    const rows = await database.db.select().from(feeds)

    expect(rows).not.toHaveLength(0)
    expect(rows.every((feed) => feed.filter === 'club')).toBe(true)
  })

  it('does not put a feed back on the filter it started with when it runs again', async () => {
    await seedSources(database.db)
    await database.pool.query("UPDATE feeds SET filter = 'none'")
    await seedSources(database.db)

    const rows = await database.db.select().from(feeds)

    expect(rows).not.toHaveLength(0)
    expect(rows.every((feed) => feed.filter === 'none')).toBe(true)
  })

  it('starts every feed on none, except the feeds of the register that are about more than the club', async () => {
    await seedSources(database.db)

    const rows = await database.db.select({ filter: feeds.filter, url: feeds.url }).from(feeds)

    expect(rows.filter((feed) => feed.filter === 'club').map((feed) => feed.url)).toEqual([
      'https://www.lc.nl/sport/rss/',
      'https://www.telegraaf.nl/sport/rss/',
      'https://www.telegraaf.nl/sport/voetbal/rss/',
      'https://www.dvhn.nl/sport/rss/',
      'https://www.dvhn.nl/sport/fc-groningen/rss/',
      'https://www.frieschdagblad.nl/sport/rss/',
      'https://www.limburger.nl/sport/rss/',
      'https://www.limburger.nl/sport/voetbal/rss/',
      'https://www.noordhollandsdagblad.nl/sport/rss/',
      'https://www.noordhollandsdagblad.nl/sport/az/rss/',
      'https://www.gooieneemlander.nl/sport/rss/',
      'https://www.haarlemsdagblad.nl/sport/rss/',
      'https://www.leidschdagblad.nl/sport/rss/',
      'https://www.ijmuidercourant.nl/sport/rss/',
      'https://www.destentor.nl/sport/rss.xml',
      'https://www.bd.nl/sport/rss.xml',
      'https://www.tubantia.nl/sport/rss.xml',
      'https://www.ed.nl/sport/rss.xml',
      'https://www.bndestem.nl/sport/rss.xml',
      'https://www.pzc.nl/sport/rss.xml',
      'https://www.volkskrant.nl/sport/rss.xml',
      'https://www.trouw.nl/sport/rss.xml',
      'https://www.parool.nl/sport/rss.xml',
      'https://www.flevopost.nl/sport/rss/',
      'https://www.nd.nl/sport/rss',
      'https://www.omropfryslan.nl/rss/index.xml',
      'https://feeds.nos.nl/nosvoetbal',
      'https://www.ad.nl/voetbal/rss.xml',
      'https://www.gelderlander.nl/sport/rss.xml',
      'https://www.espn.nl/espn/rss/soccer/news',
      'https://www.espn.nl/espn/rss/news',
      'https://www.rijnmond.nl/rss/sport.xml',
      'https://www.rtvnoord.nl/rss/sport.xml',
      'https://www.oogtv.nl/tag/fc-groningen/feed/',
      'https://www.l1nieuws.nl/rss/sport.xml',
    ])
  })

  it('puts the dailies of Mediahuis in the register with their sports feeds on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const expected: Record<string, string[]> = {
      'www.dvhn.nl': ['/sport/rss/', '/sport/fc-groningen/rss/'],
      'www.frieschdagblad.nl': ['/sport/rss/'],
      'www.gooieneemlander.nl': ['/sport/rss/'],
      'www.haarlemsdagblad.nl': ['/sport/rss/'],
      'www.ijmuidercourant.nl': ['/sport/rss/'],
      'www.leidschdagblad.nl': ['/sport/rss/'],
      'www.limburger.nl': ['/sport/rss/', '/sport/voetbal/rss/'],
      'www.noordhollandsdagblad.nl': ['/sport/rss/', '/sport/az/rss/'],
    }

    for (const [domain, paths] of Object.entries(expected)) {
      const [paper] = await database.db.select().from(sources).where(eq(sources.domain, domain))
      const paperFeeds = await database.db
        .select()
        .from(feeds)
        .where(eq(feeds.sourceId, paper?.id ?? 0))

      expect(paper).toMatchObject({
        allowEmbed: false,
        allowImage: false,
        enabled: true,
        introMaxLength: 0,
        kind: 'news',
        publisher: 'mediahuis',
      })
      expect(paper?.consentStatus).not.toBe('given')
      expect(paper?.slug).toBeTruthy()
      expect(paper?.description).toBeTruthy()
      expect(paper?.description?.length).toBeLessThanOrEqual(300)
      expect(paperFeeds.map((feed) => [feed.url, feed.filter])).toEqual(
        paths.map((path) => [`https://${domain}${path}`, 'club']),
      )
    }
  })

  it('puts the other dailies in the register with their sports feeds on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const expected: Record<string, [string, null | string]> = {
      'www.bd.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.bndestem.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.destentor.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.ed.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.flevopost.nl': ['/sport/rss/', 'mediahuis'],
      'www.nd.nl': ['/sport/rss', null],
      'www.parool.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.pzc.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.trouw.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.tubantia.nl': ['/sport/rss.xml', 'dpg-media'],
      'www.volkskrant.nl': ['/sport/rss.xml', 'dpg-media'],
    }

    for (const [domain, [path, publisher]] of Object.entries(expected)) {
      const [paper] = await database.db.select().from(sources).where(eq(sources.domain, domain))
      const paperFeeds = await database.db
        .select()
        .from(feeds)
        .where(eq(feeds.sourceId, paper?.id ?? 0))

      expect(paper).toMatchObject({
        allowEmbed: false,
        allowImage: false,
        enabled: true,
        introMaxLength: 0,
        kind: 'news',
        publisher,
      })
      expect(paper?.consentStatus).not.toBe('given')
      expect(paper?.slug).toBeTruthy()
      expect(paper?.description).toBeTruthy()
      expect(paper?.description?.length).toBeLessThanOrEqual(300)
      expect(paperFeeds.map((feed) => [feed.url, feed.filter])).toEqual([[`https://${domain}${path}`, 'club']])
    }
  })

  it('puts Omrop Fryslân in the register with its feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [omrop] = await database.db.select().from(sources).where(eq(sources.domain, 'www.omropfryslan.nl'))
    const omropFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, omrop?.id ?? 0))

    expect(omrop).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'Omrop Fryslân',
    })
    expect(omrop?.consentStatus).not.toBe('given')
    expect(omrop?.description).toBeTruthy()
    expect(omrop?.description?.length).toBeLessThanOrEqual(300)
    expect(omropFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.omropfryslan.nl/rss/index.xml', 'club'],
    ])
  })

  it('puts NOS in the register with its football feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [nos] = await database.db.select().from(sources).where(eq(sources.domain, 'nos.nl'))
    const nosFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, nos?.id ?? 0))

    expect(nos).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'NOS',
    })
    expect(nos?.consentStatus).not.toBe('given')
    expect(nos?.description).toBeTruthy()
    expect(nos?.description?.length).toBeLessThanOrEqual(300)
    expect(nosFeeds.map((feed) => [feed.url, feed.filter])).toEqual([['https://feeds.nos.nl/nosvoetbal', 'club']])
  })

  it('puts the Algemeen Dagblad in the register with its football feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [ad] = await database.db.select().from(sources).where(eq(sources.domain, 'www.ad.nl'))
    const adFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, ad?.id ?? 0))

    expect(ad).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      local: false,
      name: 'Algemeen Dagblad',
      publisher: 'dpg-media',
    })
    expect(ad?.consentStatus).not.toBe('given')
    expect(ad?.description).toBeTruthy()
    expect(ad?.description?.length).toBeLessThanOrEqual(300)
    expect(adFeeds.map((feed) => [feed.url, feed.filter])).toEqual([['https://www.ad.nl/voetbal/rss.xml', 'club']])
  })

  it('puts De Gelderlander in the register with its sport feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [gelderlander] = await database.db.select().from(sources).where(eq(sources.domain, 'www.gelderlander.nl'))
    const gelderlanderFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, gelderlander?.id ?? 0))

    expect(gelderlander).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      local: true,
      name: 'De Gelderlander',
      publisher: 'dpg-media',
      slug: 'de-gelderlander',
    })
    expect(gelderlander?.consentStatus).not.toBe('given')
    expect(gelderlander?.description).toBeTruthy()
    expect(gelderlander?.description?.length).toBeLessThanOrEqual(300)
    expect(gelderlanderFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.gelderlander.nl/sport/rss.xml', 'club'],
    ])

    const followed = await database.db
      .select({ club: sourceClubs.club })
      .from(sourceClubs)
      .where(eq(sourceClubs.sourceId, gelderlander?.id ?? 0))

    expect(followed.map((row) => row.club).toSorted()).toEqual(['De Graafschap', 'De Treffers', 'N.E.C.', 'Vitesse'])
  })

  it('gives the Leeuwarder Courant of an existing database its publisher and its priority', async () => {
    await seedSources(database.db)
    await database.pool.query("UPDATE sources SET publisher = NULL, local = false WHERE domain = 'www.lc.nl'")
    await database.pool.query('DELETE FROM source_clubs')

    await seedRealSources(database.db)

    const [rows] = await database.pool.query(
      "SELECT publisher, `local`, club FROM sources JOIN source_clubs ON source_id = id WHERE domain = 'www.lc.nl'",
    )

    expect(rows).toEqual([{ club: everyStory, local: 1, publisher: 'mediahuis' }])
  })

  it('keeps the clubs of a regional source in step with the register, without duplicates', async () => {
    await seedSources(database.db)
    await database.pool.query(
      "INSERT INTO source_clubs (source_id, club) SELECT id, 'Ajax' FROM sources WHERE domain = ?",
      ['www.gelderlander.nl'],
    )
    await seedSources(database.db)

    const [rows] = await database.pool.query(
      "SELECT club FROM source_clubs WHERE source_id = (SELECT id FROM sources WHERE domain = 'www.gelderlander.nl') ORDER BY club",
    )

    expect((rows as { club: string }[]).map((row) => row.club)).toEqual([
      'De Graafschap',
      'De Treffers',
      'N.E.C.',
      'Vitesse',
    ])
  })

  it('puts ESPN in the register with its football feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [espn] = await database.db.select().from(sources).where(eq(sources.domain, 'www.espn.nl'))
    const espnFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, espn?.id ?? 0))

    expect(espn).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'ESPN',
    })
    expect(espn?.consentStatus).not.toBe('given')
    expect(espn?.description).toBeTruthy()
    expect(espn?.description?.length).toBeLessThanOrEqual(300)
    expect(espnFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.espn.nl/espn/rss/soccer/news', 'club'],
      ['https://www.espn.nl/espn/rss/news', 'club'],
    ])
  })

  it('puts Rijnmond in the register with its sports feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [rijnmond] = await database.db.select().from(sources).where(eq(sources.domain, 'www.rijnmond.nl'))
    const rijnmondFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, rijnmond?.id ?? 0))

    expect(rijnmond).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'Rijnmond',
      slug: 'rijnmond',
    })
    expect(rijnmond?.consentStatus).not.toBe('given')
    expect(rijnmond?.description).toBeTruthy()
    expect(rijnmond?.description?.length).toBeLessThanOrEqual(300)
    expect(rijnmondFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.rijnmond.nl/rss/sport.xml', 'club'],
    ])
  })

  it('puts RTV Noord in the register with its sports feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [rtv] = await database.db.select().from(sources).where(eq(sources.domain, 'www.rtvnoord.nl'))
    const rtvFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, rtv?.id ?? 0))

    expect(rtv).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'RTV Noord',
      slug: 'rtv-noord',
    })
    expect(rtv?.consentStatus).not.toBe('given')
    expect(rtv?.description).toBeTruthy()
    expect(rtv?.description?.length).toBeLessThanOrEqual(300)
    expect(rtvFeeds.map((feed) => [feed.url, feed.filter])).toEqual([['https://www.rtvnoord.nl/rss/sport.xml', 'club']])
  })

  it('puts L1 Nieuws in the register with its sports feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [l1] = await database.db.select().from(sources).where(eq(sources.domain, 'www.l1nieuws.nl'))
    const l1Feeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, l1?.id ?? 0))

    expect(l1).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'L1 Nieuws.nl',
      slug: 'l1-nieuws',
    })
    expect(l1?.consentStatus).not.toBe('given')
    expect(l1?.description).toBeTruthy()
    expect(l1?.description?.length).toBeLessThanOrEqual(300)
    expect(l1Feeds.map((feed) => [feed.url, feed.filter])).toEqual([['https://www.l1nieuws.nl/rss/sport.xml', 'club']])
  })

  it('puts OOG Groningen in the register with a plain feed of the club and a feed on the club filter', async () => {
    await seedSources(database.db)

    const [oog] = await database.db.select().from(sources).where(eq(sources.domain, 'www.oogtv.nl'))
    const oogFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, oog?.id ?? 0))

    expect(oog).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'OOG Groningen',
      slug: 'oog-groningen',
    })
    expect(oog?.consentStatus).not.toBe('given')
    expect(oog?.description).toBeTruthy()
    expect(oog?.description?.length).toBeLessThanOrEqual(300)
    expect(oogFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.oogtv.nl/tag/sc-heerenveen/feed/', 'none'],
      ['https://www.oogtv.nl/tag/fc-groningen/feed/', 'club'],
    ])
  })

  it('puts the Leeuwarder Courant in the register with a plain club feed, a sport feed on the club filter and the strictest policy', async () => {
    await seedSources(database.db)

    const [courant] = await database.db.select().from(sources).where(eq(sources.domain, 'www.lc.nl'))
    const courantFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, courant?.id ?? 0))

    expect(courant).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'Leeuwarder Courant',
    })
    expect(courant?.consentStatus).not.toBe('given')
    expect(courant?.description).toBeTruthy()
    expect(courant?.description?.length).toBeLessThanOrEqual(300)
    expect(courantFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.lc.nl/sport/sc-heerenveen/rss/', 'none'],
      ['https://www.lc.nl/sport/rss/', 'club'],
    ])
  })

  it('puts Voetbal International in the register with its feed and the strictest policy', async () => {
    await seedSources(database.db)

    const [vi] = await database.db.select().from(sources).where(eq(sources.domain, 'www.vi.nl'))
    const viFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, vi?.id ?? 0))

    expect(vi).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'Voetbal International',
    })
    expect(vi?.consentStatus).not.toBe('given')
    expect(vi?.description).toBeTruthy()
    expect(vi?.description?.length).toBeLessThanOrEqual(300)
    expect(viFeeds.map((feed) => feed.url)).toEqual(['https://www.vi.nl/feed/news.xml?tag=sc-heerenveen'])
  })

  it('puts De Telegraaf in the register with its feed and the strictest policy', async () => {
    await seedSources(database.db)

    const [telegraaf] = await database.db.select().from(sources).where(eq(sources.domain, 'www.telegraaf.nl'))
    const telegraafFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, telegraaf?.id ?? 0))

    expect(telegraaf).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'news',
      name: 'De Telegraaf',
    })
    expect(telegraaf?.consentStatus).not.toBe('given')
    expect(telegraaf?.description?.length).toBeLessThanOrEqual(300)
    expect(telegraafFeeds.map((feed) => [feed.url, feed.filter])).toEqual([
      ['https://www.telegraaf.nl/tag/sc-heerenveen/rss/', 'none'],
      ['https://www.telegraaf.nl/sport/rss/', 'club'],
      ['https://www.telegraaf.nl/sport/voetbal/rss/', 'club'],
    ])
  })

  it('puts the forum in the register as a forum, with its API as the feed and the strictest policy', async () => {
    await seedSources(database.db)

    const [forum] = await database.db.select().from(sources).where(eq(sources.domain, 'forum.heerenveen.org'))
    const forumFeeds = await database.db
      .select()
      .from(feeds)
      .where(eq(feeds.sourceId, forum?.id ?? 0))

    expect(forum).toMatchObject({
      allowEmbed: false,
      allowImage: false,
      enabled: true,
      introMaxLength: 0,
      kind: 'forum',
      name: 'sc Heerenveen Forum',
    })
    expect(forum?.consentStatus).not.toBe('given')
    expect(forum?.description).toBeTruthy()
    expect(forum?.description?.length).toBeLessThanOrEqual(300)
    expect(forumFeeds.map((feed) => feed.url)).toEqual([
      'https://forum.heerenveen.org/api/discussions?sort=-lastPostedAt&page[limit]=30&include=lastPostedUser,tags',
    ])
  })

  it.each([
    {
      apple: 'https://podcasts.apple.com/nl/podcast/omroep-abe/id1589027848',
      description:
        'Omroep Abe is de podcast over SC Heerenveen van de Leeuwarder Courant. Clubwatcher Sander de Vries bespreekt met oud-spelers Gerald Sibon, Geert Arend Roorda en Henrico Drost wekelijks de actualiteiten en achtergronden bij de club.',
      domain: 'omny.fm',
      feed: 'https://www.omnycontent.com/d/playlist/fdd7ab40-270d-4a1e-a257-acd200da1324/6470c909-db21-4ceb-a53d-b2940145c1ee/06a49ae8-2226-44c4-bbf0-b2940145c83c/podcast.rss',
      name: 'Omroep Abe',
      slug: 'omroep-abe',
      spotify: 'https://open.spotify.com/show/6agzU3xVFCZIHm4hrvnoHD',
    },
    {
      apple: 'https://podcasts.apple.com/nl/podcast/radio-camataru/id1436580634',
      description: 'Wekelijkse supporterspodcast over sc Heerenveen!',
      domain: 'radiocamataru.podbean.com',
      feed: 'https://feed.podbean.com/radiocamataru/feed.xml',
      name: 'Radio Camataru',
      slug: 'radio-camataru',
      spotify: 'https://open.spotify.com/show/51W3UP2B4H2kBK9Ukyv8et',
    },
    {
      apple: 'https://podcasts.apple.com/nl/podcast/de-bestuurskamer/id1846312642',
      description:
        'In De Bestuurskamer praten algemeen directeur Wilco van Schaik (NEC), Jan Willem van Dop (Go Ahead Eagles), Frank van Mosselveld (FC Groningen) en Ferry de Haan (SC Heerenveen) elke week bij over het reilen en zeilen van Nederlandse topvoetbal.',
      domain: 'audiohuis.com',
      feed: 'https://www.omnycontent.com/d/playlist/8eb8a8d4-9a01-4d7a-ba38-b2ff00825c5a/148d535c-b046-4e14-b6fd-b36100a38ef9/017f7c46-347b-4126-8ed4-b36100a38f09/podcast.rss',
      name: 'De Bestuurskamer',
      slug: 'de-bestuurskamer',
      spotify: 'https://open.spotify.com/show/5mOKuj62B8OWlacofh0bnV',
    },
  ])(
    'puts $name in the register as a podcast, with its feed and the strictest policy',
    async ({ apple, description, domain, feed, name, slug, spotify }) => {
      await seedSources(database.db)

      const [podcast] = await database.db.select().from(sources).where(eq(sources.domain, domain))
      const podcastFeeds = await database.db
        .select()
        .from(feeds)
        .where(eq(feeds.sourceId, podcast?.id ?? 0))

      expect(podcast).toMatchObject({
        allowEmbed: false,
        allowImage: false,
        applePodcastsUrl: apple,
        enabled: true,
        introMaxLength: 0,
        kind: 'podcast',
        name,
        slug,
        spotifyUrl: spotify,
      })
      expect(podcast?.consentStatus).not.toBe('given')
      // The maker's text from the channel of the feed, or its first sentence when it is too
      // long, as it is written but without the HTML.
      expect(podcast?.description).toBe(description)
      expect(podcast?.description?.length).toBeLessThanOrEqual(300)
      expect(podcast?.description).not.toMatch(/[<>]/u)
      expect(podcastFeeds.map((row) => [row.url, row.filter])).toEqual([[feed, 'none']])
    },
  )

  it('gives every podcast a slug of its own, in capitals-free words with hyphens, and https addresses', () => {
    const podcasts = [...testSources, ...realSources].filter((source) => source.kind === 'podcast')
    const slugs = podcasts.map((source) => source.slug)

    expect(podcasts.length).toBeGreaterThanOrEqual(4)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const podcast of podcasts) {
      expect(podcast.slug, podcast.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
      for (const address of [podcast.applePodcastsUrl, podcast.spotifyUrl]) {
        expect(address ?? 'https://', podcast.name).toMatch(/^https:\/\//u)
      }
    }
  })

  it('gives the dailies of DPG Media and of Mediahuis their publisher, and makes only the regional papers with a club and the Leeuwarder Courant local', () => {
    const namesOf = (publisher: string) =>
      realSources
        .filter((source) => 'publisher' in source && source.publisher === publisher)
        .map((source) => source.name)

    expect(namesOf('dpg-media')).toEqual([
      'De Stentor',
      'Brabants Dagblad',
      'Tubantia',
      'Eindhovens Dagblad',
      'BN DeStem',
      'PZC',
      'de Volkskrant',
      'Trouw',
      'Het Parool',
      'Algemeen Dagblad',
      'De Gelderlander',
    ])
    expect(namesOf('mediahuis')).toEqual([
      'Leeuwarder Courant',
      'De Telegraaf',
      'Dagblad van het Noorden',
      'Friesch Dagblad',
      'De Limburger',
      'Noordhollands Dagblad',
      'De Gooi- en Eemlander',
      'Haarlems Dagblad',
      'Leidsch Dagblad',
      'IJmuider Courant',
      'De Flevopost',
    ])
    expect(realSources.filter((source) => 'publisher' in source)).toHaveLength(22)
    expect(realSources.filter((source) => 'local' in source && source.local).map((source) => source.name)).toEqual([
      'Leeuwarder Courant',
      'De Stentor',
      'Brabants Dagblad',
      'Tubantia',
      'Eindhovens Dagblad',
      'BN DeStem',
      'De Gelderlander',
    ])
    expect(
      realSources
        .filter((source) => 'followedClubs' in source && source.followedClubs.includes(everyStory))
        .map((source) => source.name),
    ).toEqual(['Leeuwarder Courant'])
    expect(testSources.some((source) => 'publisher' in source || 'local' in source)).toBe(false)
  })

  it('gives every source that can have headlines a slug of its own, and the forum none', () => {
    const all = [...testSources, ...realSources]
    const withHeadlines = all.filter((source) => source.kind !== 'forum')
    const slugs = withHeadlines.map((source) => source.slug)

    expect(withHeadlines.length).toBeGreaterThanOrEqual(10)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const source of withHeadlines) {
      expect(source.slug, source.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
    }
    for (const forum of all.filter((source) => source.kind === 'forum')) {
      expect('slug' in forum, forum.name).toBe(false)
    }
  })

  it('gives a real source that is in the register without a slug its slug, and keeps what the admin changed', async () => {
    await database.db.insert(sources).values({
      domain: 'www.lc.nl',
      enabled: false,
      kind: 'news',
      name: 'Leeuwarder Courant (oud)',
    })

    await seedRealSources(database.db)

    const [courant] = await database.db.select().from(sources).where(eq(sources.domain, 'www.lc.nl'))

    expect(courant).toMatchObject({ enabled: false, name: 'Leeuwarder Courant', slug: 'leeuwarder-courant' })
  })

  it('holds made-up test sources only, and real sources that are not made up', () => {
    for (const source of testSources) {
      expect(source.domain, source.name).toMatch(/\.test$/)
    }
    for (const source of realSources) {
      expect(source.domain, source.name).not.toMatch(/\.test$/)
    }
  })

  it('gives every real source a description, a domain of its own and https feeds', () => {
    const domains = realSources.map((source) => source.domain)

    expect(new Set(domains).size).toBe(domains.length)
    for (const source of realSources) {
      expect(source.description, source.name).toBeTruthy()
      expect(source.description.length, source.name).toBeLessThanOrEqual(300)
      expect(source.feeds, source.name).not.toHaveLength(0)
      for (const feed of source.feeds) {
        expect(typeof feed === 'string' ? feed : feed.url, source.name).toMatch(/^https:\/\//)
      }
    }
  })

  it('covers every kind, every permission, and a source that is switched off', () => {
    expect(new Set(testSources.map((source) => source.kind))).toEqual(new Set(sourceKinds))
    expect(new Set(testSources.map((source) => source.consentStatus ?? 'none'))).toEqual(new Set(consentStatuses))
    expect(testSources.some((source) => source.enabled === false)).toBe(true)
  })

  it('has sources with different policies', () => {
    expect(testSources.some((source) => (source.introMaxLength ?? 0) > 0)).toBe(true)
    expect(testSources.some((source) => source.allowImage === true)).toBe(true)
    expect(testSources.some((source) => source.allowEmbed === true)).toBe(true)
    expect(testSources.some((source) => source.attribution !== undefined)).toBe(true)
  })

  it('has sources with a description and a source without one', () => {
    expect(testSources.some((source) => source.description !== undefined)).toBe(true)
    expect(testSources.some((source) => source.enabled !== false && source.description === undefined)).toBe(true)
  })

  it('runs from the command line when SITE_ENV is local', async () => {
    const { stdout } = await runSeedScript('local')

    expect(stdout).toContain(`${testSources.length} test sources`)
    expect(await database.db.select().from(sources)).toHaveLength(testSources.length + realSources.length)
  })

  it('refuses to run from the command line when SITE_ENV is production, and writes nothing', async () => {
    await expect(runSeedScript('production')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('SITE_ENV=production'),
    })
    expect(await database.db.select().from(sources)).toHaveLength(0)
    expect(await database.db.select().from(feeds)).toHaveLength(0)
  })
})

describe('the real sources', () => {
  beforeEach(async () => {
    await database.pool.query('DELETE FROM sources')
  })

  it('puts only the real sources in the register, with their feeds, and makes no duplicates', async () => {
    await seedRealSources(database.db)
    await seedRealSources(database.db)

    const rows = await database.db.select({ domain: sources.domain }).from(sources)

    expect(rows.map((row) => row.domain).sort()).toEqual(realSources.map((source) => source.domain).sort())
    expect(await database.db.select().from(feeds)).toHaveLength(
      realSources.reduce((count, source) => count + source.feeds.length, 0),
    )
  })

  it('updates a source by its domain, but not the fields the admin changes', async () => {
    await seedRealSources(database.db)
    await database.pool.query(
      `UPDATE sources SET name = 'Oude naam', description = 'Oude tekst', enabled = false,
         consent_status = 'given', consent_date = '2026-10-01', consent_note = 'Per mail',
         attribution = 'Met dank aan de redactie', allow_image = true, intro_max_length = 150
       WHERE domain = 'www.lc.nl'`,
    )
    await seedRealSources(database.db)

    const [row] = await database.db.select().from(sources).where(eq(sources.domain, 'www.lc.nl'))

    expect(row).toMatchObject({
      allowImage: true,
      attribution: 'Met dank aan de redactie',
      consentDate: '2026-10-01',
      consentNote: 'Per mail',
      consentStatus: 'given',
      enabled: false,
      introMaxLength: 150,
      name: 'Leeuwarder Courant',
    })
    expect(row?.description).toBe(realSources[0]?.description)
  })
})

describe('removing the test sources', () => {
  beforeEach(async () => {
    await database.pool.query('DELETE FROM sources')
  })

  async function addItemTo(domain: string) {
    const [source] = await database.db.select().from(sources).where(eq(sources.domain, domain))
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId: source?.id ?? 0, url: `https://${domain}/eigen-feed/` })
      .$returningId()

    await database.db.insert(items).values({
      feedId: feed?.id ?? 0,
      key: 'eigen-bericht',
      publishedAt: new Date(),
      sourceId: source?.id ?? 0,
      title: 'Een bericht',
      url: `https://${domain}/bericht`,
    })
  }

  it('removes the test sources with their feeds and items, and leaves a real source with its own feed and items', async () => {
    await seedSources(database.db)
    await addItemTo('testkrant.test')
    await addItemTo('www.lc.nl')

    expect(await removeTestSources(database.db)).toBe(testSources.length)

    const rows = await database.db.select({ domain: sources.domain }).from(sources)
    const remaining = await database.db.select({ title: items.title, url: items.url }).from(items)
    const feedUrls = (await database.db.select({ url: feeds.url }).from(feeds)).map((feed) => feed.url)

    expect(rows.map((row) => row.domain).sort()).toEqual(realSources.map((source) => source.domain).sort())
    expect(remaining).toEqual([{ title: 'Een bericht', url: 'https://www.lc.nl/bericht' }])
    expect(feedUrls).toContain('https://www.lc.nl/eigen-feed/')
    expect(feedUrls.some((url) => url.includes('.test/'))).toBe(false)
  })

  it('changes nothing the second time', async () => {
    await seedSources(database.db)
    await removeTestSources(database.db)

    expect(await removeTestSources(database.db)).toBe(0)
    expect(await database.db.select().from(sources)).toHaveLength(realSources.length)
  })

  it('leaves a source alone that is not in the list, even when its domain ends in .test', async () => {
    await seedRealSources(database.db)
    await database.db.insert(sources).values({ domain: 'andere.test', kind: 'news', name: 'Andere bron' })

    expect(await removeTestSources(database.db)).toBe(0)
    expect(await database.db.select().from(sources)).toHaveLength(realSources.length + 1)
  })
})

describe('the made-up matches', () => {
  const now = new Date('2026-10-25T12:00:00Z')

  beforeEach(async () => {
    await database.pool.query('DELETE FROM matches')
    await database.pool.query('DELETE FROM standings')
    await database.pool.query('DELETE FROM league_results')
  })

  it('puts matches and a table in the current season, once', async () => {
    expect(await seedMatches(database.db, now)).toBe(true)
    expect(await seedMatches(database.db, now)).toBe(false)

    const rows = (await database.db.select().from(matches)).filter((match) => match.dataSource === 'wikipedia')

    expect(rows).toHaveLength(madeUpMatches(now).length)
    expect(rows.every((match) => match.season === '2026/27')).toBe(true)
    expect(await database.db.select().from(standings)).toHaveLength(6)
    expect(await database.db.select().from(leagueResults)).toHaveLength(madeUpLeagueResults(now).length)
  })

  it('puts a link to a thread and two made-up quotes at the first match of the Eredivisie, without an account, once', async () => {
    await seedMatches(database.db, now)

    const [match] = await database.db
      .select()
      .from(matches)
      .where(and(eq(matches.competition, madeUpReportMatch.competition), eq(matches.round, madeUpReportMatch.round)))
    const quotes = await database.db.select().from(matchQuotes).orderBy(asc(matchQuotes.id))

    expect(match?.forumThread).toBe(madeUpForumThread)
    expect(quotes.map((quote) => [quote.matchId, quote.screenName, quote.addedBy])).toEqual([
      [match?.id, 'Zuidtribune', null],
      [match?.id, 'Thialfjochie', null],
    ])
    expect(quotes.every((quote) => quote.text.length <= matchQuoteLimits.text)).toBe(true)
    expect(
      [madeUpForumThread, ...quotes.map((quote) => quote.url)].every((url) =>
        url.startsWith('https://forum.heerenveen.org/'),
      ),
    ).toBe(true)
    expect(await database.db.select().from(matches).where(isNotNull(matches.forumThread))).toHaveLength(1)

    await seedMatches(database.db, now)

    expect(await database.db.select().from(matchQuotes)).toHaveLength(2)
  })

  it('puts six made-up matches of the old fansite in old seasons, five of them without a time', async () => {
    await seedMatches(database.db, now)

    const old = await database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite'))

    expect(old.map((match) => [match.season, match.competition, match.kickoffAt === null]).sort()).toEqual([
      ['1992/93', 'Eerste divisie', true],
      ['1992/93', 'KNVB Beker', true],
      ['1996/97', 'Intertoto Cup', true],
      ['1996/97', 'KNVB Beker', true],
      ['2004/05', 'Johan Cruijff Schaal', true],
      ['2004/05', 'UEFA Cup', false],
    ])
    expect(old.every((match) => match.status === 'played' && match.dateText === null)).toBe(true)
    expect(madeUpOldMatches()).toHaveLength(6)
  })

  it('leaves the old fansite alone when the database has matches of it already', async () => {
    const [first] = madeUpOldMatches()

    await database.db
      .insert(matches)
      .values((await withClubs(database.db, [{ ...first!, opponent: 'Echte Club', round: 'Wedstrijd 99' }]))[0]!)
    await seedMatches(database.db, now)

    expect(await database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite'))).toHaveLength(1)
  })

  it('gives every club of the made-up table as many results as the table says it played', async () => {
    await seedMatches(database.db, now)

    const table = await database.db.select().from(standings)
    const results = await database.db.select().from(leagueResults)

    for (const row of table) {
      expect(results.filter((r) => r.homeClub === row.club || r.awayClub === row.club)).toHaveLength(row.played)
    }
    expect(results.every((r) => table.some((row) => row.club === r.homeClub))).toBe(true)
    expect(results.every((r) => table.some((row) => row.club === r.awayClub))).toBe(true)
  })

  it('has every case a page must show', async () => {
    await seedMatches(database.db, now)

    const rows = await database.db.select().from(matches)
    const has = (test: (match: (typeof rows)[number]) => boolean) => rows.some(test)

    expect(has((match) => match.status === 'played' && match.home)).toBe(true)
    expect(has((match) => match.status === 'played' && !match.home)).toBe(true)
    expect(has((match) => match.status === 'scheduled' && match.kickoffAt !== null)).toBe(true)
    expect(has((match) => match.status === 'scheduled' && match.kickoffAt === null && match.dateText !== null)).toBe(
      true,
    )
    expect(has((match) => match.status === 'postponed')).toBe(true)
    expect(has((match) => match.competition === 'KNVB Beker')).toBe(true)
    // The cup ties with extra time: a win, a win on penalties and a loss on penalties.
    expect(
      has((match) => match.extraTime && match.penaltiesFor === null && match.goalsFor! > match.goalsAgainst!),
    ).toBe(true)
    expect(has((match) => match.penaltiesFor !== null && match.penaltiesFor > match.penaltiesAgainst!)).toBe(true)
    expect(has((match) => match.penaltiesFor !== null && match.penaltiesFor < match.penaltiesAgainst!)).toBe(true)
    // The score after 90 minutes: known and below the result, equal to it, and missing.
    expect(
      has((match) => match.extraTime && match.afterNinetyFor !== null && match.afterNinetyFor < match.goalsFor!),
    ).toBe(true)
    expect(has((match) => match.extraTime && match.afterNinetyFor === match.goalsFor)).toBe(true)
    expect(has((match) => match.extraTime && match.afterNinetyFor === null)).toBe(true)
    // One played match was stopped and finished the next day, and has a note; no other has one.
    expect(rows.filter((match) => match.note !== null).map((match) => [match.round, match.home])).toEqual([
      ['Speelronde 2', false],
    ])
    expect(rows.find((match) => match.note !== null)?.note).toBe(
      'Gestaakt in minuut 82. Het restant is op 19 oktober gespeeld in het Stadion Proeflaan.',
    )
    // The dates of the made-up matches count from the day of the seed: this one is 10 days on.
    expect(rows.find((match) => match.dateText !== null)?.dateText).toBe('4-6 november 2026')
  })

  it('gives every played match scorers that add up to its result, in the order of the clock', async () => {
    await seedMatches(database.db, now)

    // The made-up matches of the old fansite have a score and no scorers, like many old ones.
    const rows = (await database.db.select().from(matches)).filter((match) => match.dataSource === 'wikipedia')
    const goals = await database.db.select().from(matchGoals).orderBy(matchGoals.id)

    for (const match of rows) {
      const own = goals.filter((goal) => goal.matchId === match.id)

      expect(own.filter((goal) => goal.ours)).toHaveLength(match.goalsFor ?? 0)
      expect(own.filter((goal) => !goal.ours)).toHaveLength(match.goalsAgainst ?? 0)

      // A goal without a minute comes last.
      const clock = own.map((goal) =>
        goal.minute === null ? Infinity : goal.minute * 100 + (goal.stoppageMinutes ?? 0),
      )

      expect(clock).toEqual([...clock].sort((a, b) => a - b))
    }
    // The cases a page must show: both clubs, a penalty, an own goal, added time, a player with
    // two goals, extra time and a long name.
    expect(goals.some((goal) => !goal.ours)).toBe(true)
    expect(goals.some((goal) => goal.penalty)).toBe(true)
    expect(goals.some((goal) => goal.ownGoal)).toBe(true)
    expect(goals.some((goal) => goal.stoppageMinutes !== null)).toBe(true)
    expect(goals.some((goal) => (goal.minute ?? 0) > 90)).toBe(true)
    expect(goals.some((goal) => goal.minute === null)).toBe(true)
    expect(goals.some((goal) => goal.sourceName.length > 25)).toBe(true)
    // Named by competition and round: the database gives rows in no promised order.
    const twice = rows.find((match) => match.competition === 'KNVB Beker' && match.round === 'Eerste ronde')

    expect(goals.filter((goal) => goal.sourceName === 'Proefman' && goal.matchId === twice?.id)).toHaveLength(2)
  })

  it('gives at least twelve players a goal for sc Heerenveen, with levels, for a long list of top scorers', async () => {
    await seedMatches(database.db, now)

    const goals = await database.db.select().from(matchGoals)
    const perPlayer = new Map<string, number>()

    for (const goal of goals.filter((item) => item.ours && !item.ownGoal)) {
      // Two players can have the same surname: the page is what tells them apart.
      const key = goal.wikipediaPage ?? goal.sourceName

      perPlayer.set(key, (perPlayer.get(key) ?? 0) + 1)
    }

    const counts = [...perPlayer.values()]

    expect(counts.length).toBeGreaterThanOrEqual(12)
    expect(new Set(counts).size).toBeLessThan(counts.length)
    expect(counts.filter((count) => count === Math.max(...counts))).toHaveLength(1)
    expect(counts.filter((count) => count === 2).length).toBeGreaterThanOrEqual(2)
  })

  describe('the links between the made-up goals and the made-up players', () => {
    const linked = async () =>
      (
        await database.db
          .select({ goal: matchGoals, inSquad: players.inSquad, name: players.sourceName })
          .from(matchGoals)
          .leftJoin(players, eq(matchGoals.playerId, players.id))
          .orderBy(asc(matchGoals.id))
      ).map(({ goal, inSquad, name }) => ({
        inSquad,
        name,
        ours: goal.ours,
        ownGoal: goal.ownGoal,
        page: goal.wikipediaPage,
        player: goal.sourceName,
      }))

    const bothSeeds = async (first: 'matches' | 'squad') => {
      await database.pool.query('DELETE FROM players')
      await database.pool.query('DELETE FROM matches')
      await database.pool.query('DELETE FROM standings')
      await database.pool.query('DELETE FROM league_results')
      await database.pool.query('DELETE FROM wikipedia_pages')

      if (first === 'matches') {
        await seedMatches(database.db, now)
        await seedSquad(database.db, now)
      } else {
        await seedSquad(database.db, now)
        await seedMatches(database.db, now)
      }
    }

    it.each(['matches', 'squad'] as const)(
      'links every goal of a player of ours when the %s are seeded first',
      async (first) => {
        await bothSeeds(first)

        const goals = await linked()
        const ofOurPlayers = goals.filter((goal) => goal.ours !== goal.ownGoal)

        expect(ofOurPlayers.length).toBeGreaterThanOrEqual(12)
        expect(ofOurPlayers.every((goal) => goal.name === goal.page)).toBe(true)
        // The opponent's goals and the own goal of an opponent have no page and no player.
        expect(
          goals.filter((goal) => goal.ours === goal.ownGoal).every((goal) => goal.name === null && goal.page === null),
        ).toBe(true)
      },
    )

    it('has a goal of a player who has left the squad, who is no longer in the squad', async () => {
      await bothSeeds('matches')

      const left = (await linked()).filter((goal) => goal.inSquad === false)

      expect(left).toEqual([
        {
          inSquad: false,
          name: 'Sander Monster',
          ours: true,
          ownGoal: false,
          page: 'Sander Monster',
          player: 'Monster',
        },
      ])
      expect(madeUpSquad(now).filter((player) => player.inSquad === false)).toMatchObject([
        { leftSquadAt: new Date('2026-10-22T12:00:00Z'), sourceName: 'Sander Monster' },
      ])
    })

    it('has two players with the same surname, whose goals are told apart by the page', async () => {
      await bothSeeds('matches')

      const testvoort = (await linked()).filter((goal) => goal.player === 'Testvoort')

      expect(testvoort.map((goal) => goal.name)).toEqual(['Joris Testvoort', 'Bas Testvoort'])
    })

    it.each(['matches', 'squad'] as const)(
      'gives the goals and the players a person with the name in parts, whichever seed runs first (%s)',
      async (first) => {
        await database.pool.query('DELETE FROM persons')
        await bothSeeds(first)

        const rows = await database.db
          .select({
            family: persons.familyName,
            given: persons.givenName,
            page: matchGoals.wikipediaPage,
            person: matchGoals.personId,
            playerPerson: players.personId,
            prefix: persons.familyNamePrefix,
          })
          .from(matchGoals)
          .innerJoin(players, eq(matchGoals.playerId, players.id))
          .innerJoin(persons, eq(matchGoals.personId, persons.id))

        expect(rows.every((row) => row.person === row.playerPerson)).toBe(true)
        expect(rows.find((row) => row.page === 'Joris Testvoort')).toMatchObject({
          family: 'Testvoort',
          given: 'Joris',
          prefix: null,
        })
        expect(rows.find((row) => row.page === 'Jan van der Voorbeeldstraat-Proefmans')).toMatchObject({
          family: 'Voorbeeldstraat-Proefmans',
          given: 'Jan',
          prefix: 'van der',
        })
      },
    )

    it('keeps every player of the squad with a page of his own, and the surname twice in it', () => {
      const squad = madeUpSquad(now)

      expect(new Set(squad.map((player) => player.wikipediaPage)).size).toBe(squad.length)
      expect(squad.every((player) => player.wikipediaPage === player.sourceName)).toBe(true)
      expect(squad.filter((player) => player.searchTerm === 'Testvoort')).toHaveLength(2)
    })
  })

  it('gives the made-up squad countries: a white flag, a country without a flag and players without one', () => {
    const countries = madeUpSquad(now).map((player) => player.country)

    expect(countries).toEqual(expect.arrayContaining(['NL', 'FI', 'JP', 'BR', null]))
    expect(countries.every((country) => /^[A-Z]{2}$/u.test(country ?? 'NL'))).toBe(true)
  })

  it('puts the pages the made-up matches credit in too, and moves on when they are already there', async () => {
    await database.pool.query('DELETE FROM wikipedia_pages')
    await database.db.insert(wikipediaPages).values({
      kind: 'cup',
      readAt: new Date('2026-10-01T12:00:00Z'),
      season: '2026/27',
      title: 'KNVB Beker 2026/27 (mannen)',
      version: null,
    })
    await seedMatches(database.db, now)

    const pages = await database.db.select().from(wikipediaPages)

    expect(pages.map((page) => page.title).sort()).toEqual([
      'Eredivisie 2026/27 (mannenvoetbal)',
      'Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden',
      'KNVB Beker 2026/27 (mannen)',
      'Play-offs Nederlands voetbal 2027',
    ])
    expect(pages.every((page) => page.readAt.getTime() === now.getTime())).toBe(true)
  })

  it('has a table that agrees with its own results', async () => {
    await seedMatches(database.db, now)

    const table = await database.db.select().from(standings)
    const played = (await database.db.select().from(matches)).filter(
      (match) => match.competition === 'Eredivisie' && match.status === 'played',
    )
    const ours = table.find((row) => row.club === 'sc Heerenveen')

    expect(ours).toMatchObject({
      goalsAgainst: played.reduce((total, match) => total + (match.goalsAgainst ?? 0), 0),
      goalsFor: played.reduce((total, match) => total + (match.goalsFor ?? 0), 0),
      played: played.length,
    })
    expect(table.reduce((total, row) => total + row.goalsFor, 0)).toBe(
      table.reduce((total, row) => total + row.goalsAgainst, 0),
    )
    expect(table.reduce((total, row) => total + row.won, 0)).toBe(table.reduce((total, row) => total + row.lost, 0))
    expect(table.every((row) => row.points === 3 * row.won + row.drawn)).toBe(true)
    expect(new Set(table.map((row) => row.validOn))).toEqual(new Set(['2026-10-18']))
  })

  it('leaves the matches of the season alone when it already has some, such as the real ones', async () => {
    await seedMatches(database.db, now)
    await database.pool.query("UPDATE matches SET opponent = 'FC Echt' WHERE round = 'Speelronde 1'")

    expect(await seedMatches(database.db, now)).toBe(false)
    expect((await database.db.select().from(matches)).find((match) => match.round === 'Speelronde 1')?.opponent).toBe(
      'FC Echt',
    )
  })

  it('puts them in a new season too, and leaves the rows of the earlier season as they are', async () => {
    await seedMatches(database.db, now)

    const before = (await database.db.select().from(matches).orderBy(asc(matches.id))).filter(
      (match) => match.dataSource === 'wikipedia',
    )

    expect(await seedMatches(database.db, new Date('2027-08-01T12:00:00Z'))).toBe(true)

    const rows = await database.db.select().from(matches).orderBy(asc(matches.id))

    expect(rows.filter((match) => match.season === seasonOf(now))).toEqual(before)
    expect(rows.filter((match) => match.season === '2027/28')).toHaveLength(before.length)
    // The old matches are not put in again for the new season.
    expect(rows.filter((match) => match.dataSource === 'oude-fansite')).toHaveLength(madeUpOldMatches().length)
  })
})

describe('the made-up squad', () => {
  const now = new Date('2026-10-25T12:00:00Z')

  beforeEach(async () => {
    await database.pool.query('DELETE FROM players')
    await database.pool.query('DELETE FROM squad_completeness')
    await database.pool.query('DELETE FROM wikipedia_pages')
  })

  it('says that the squad is complete, with the number of players it has', async () => {
    await seedSquad(database.db, now)

    expect(
      await database.pool.query(
        'SELECT season, level, player_count AS count, best_source AS source FROM squad_completeness',
      ),
    ).toEqual([
      [{ count: madeUpSquad(now).length, level: 'compleet', season: '2026/27', source: 'selectie' }],
      expect.anything(),
    ])
  })

  it('puts the squad in the current season, once, with the page it credits', async () => {
    expect(await seedSquad(database.db, now)).toBe(true)
    expect(await seedSquad(database.db, now)).toBe(false)

    const rows = await database.db.select().from(players)

    expect(rows).toHaveLength(madeUpSquad(now).length)
    expect(rows.every((player) => player.season === '2026/27')).toBe(true)
    expect((await database.db.select().from(wikipediaPages)).map((page) => [page.kind, page.title])).toEqual([
      ['squad', 'Sc Heerenveen in het seizoen 2026/27 (mannen)'],
    ])
  })

  it('leaves a squad that is there alone', async () => {
    await database.db.insert(players).values({
      position: 'doelman',
      searchTerm: 'Speler',
      season: '2026/27',
      shirtNumber: 1,
      sourceName: 'Echte Speler',
    })

    expect(await seedSquad(database.db, now)).toBe(false)
    expect(await database.db.select().from(players)).toHaveLength(1)
  })

  it('has every case a page must show and passes the checks of the importer', () => {
    const squad = madeUpSquad(now)

    expect(squad.length).toBeGreaterThanOrEqual(18)
    expect(squad.length).toBeLessThanOrEqual(45)
    for (const position of playerPositions) {
      expect(squad.filter((player) => player.position === position).length).toBeGreaterThanOrEqual(
        position === 'doelman' ? 2 : 1,
      )
    }
    expect(squad.some((player) => player.shirtNumber === null)).toBe(true)
    expect(squad.some((player) => !player.sourceName.includes(' '))).toBe(true)
    expect(new Set(squad.map((player) => player.sourceName)).size).toBe(squad.length)
  })

  it('has appearances for the made-up scorers, in the Eredivisie and the cup, that agree with the made-up goals', () => {
    // The goals of a player of ours in the matches of a competition, without own goals.
    const goalsOf = (page: string, competition: string) =>
      Object.entries(madeUpGoals)
        .filter(([key]) => key.startsWith(`${competition}|`))
        .flatMap(([, goals]) => goals)
        .filter((goal) => goal.ours && goal.ownGoal !== true && goal.wikipediaPage === page).length

    for (const [page, rows] of Object.entries(madeUpPlayerStats)) {
      for (const [competition, appearances, goals] of rows) {
        expect(appearances, page).toBeGreaterThanOrEqual(1)
        expect(goals, `${page} ${competition}`).toBe(goalsOf(page, competition))
      }
    }
    // Everybody who scored has a row for the competition they scored in.
    for (const competition of ['Eredivisie', 'KNVB Beker'] as const) {
      for (const goal of Object.entries(madeUpGoals)
        .filter(([key]) => key.startsWith(`${competition}|`))
        .flatMap(([, goals]) => goals)
        .filter((item) => item.ours && item.ownGoal !== true)) {
        expect(
          madeUpPlayerStats[goal.wikipediaPage ?? '']?.some(([name]) => name === competition),
          goal.sourceName,
        ).toBe(true)
      }
    }
  })

  it('puts the appearances in the database for the made-up players, in the made-up season', async () => {
    await database.pool.query('DELETE FROM player_season_stats')
    await seedSquad(database.db, now)

    const rows = await database.db.select().from(playerSeasonStats)

    expect(rows).toHaveLength(Object.values(madeUpPlayerStats).flat().length)
    expect(rows.every((row) => row.season === '2026/27')).toBe(true)
  })
})
