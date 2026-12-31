import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import {
  countArchiveItems,
  countPodcastEpisodes,
  findPodcast,
  listAllMatchDays,
  listAllMatches,
  listAllMatchGoals,
  listAllSquadPages,
  listAllWikipediaPages,
  listArchivePage,
  listArchiveSources,
  listClubNews,
  listClubSpellings,
  listClubStandings,
  listEnabledSources,
  listLeagueResults,
  listMatchSeasons,
  listMatchSequence,
  listMatchSources,
  listNewestDiscussions,
  listPersonBirthDates,
  listPersonSeasons,
  listPersonTraits,
  listPodcastEpisodes,
  listPodcasts,
  listRecentItems,
  listRecordSeasons,
  listSeasonFormations,
  listSeasonMatches,
  listSeasonStandings,
  listSquadPeople,
  listStandingsFigures,
  listStandingsPlaces,
  listStandingsSeasons,
  listWikipediaPages,
  searchPublic,
} from './queries.ts'
import {
  clubNames,
  clubs,
  discussions,
  everyStory,
  feeds,
  itemClubs,
  items,
  leagueResults,
  matchAppearances,
  matches,
  matchGoals,
  matchIncidents,
  matchPenaltyMisses,
  matchRecords,
  matchSubstitutions,
  persons,
  players,
  sourceClubs,
  sources,
  standings,
  wikipediaPages,
} from './schema.ts'
import {
  madeUpMatches,
  madeUpSquadPage,
  madeUpTable,
  madeUpWikipediaPages,
  realSources,
  seedMatches,
  seedSources,
  testSources,
} from './seed.ts'
import { createTestDatabase } from './test-database.ts'
import { fillLineUps } from './test-line-ups.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM sources')
})

describe('listEnabledSources', () => {
  it('gives the sources that are switched on, by name', async () => {
    await seedSources(database.db)

    const names = (await listEnabledSources(database.db)).map((source) => source.name)

    expect(names).toEqual(
      [...testSources.filter((source) => source.enabled !== false), ...realSources]
        .map((source) => source.name)
        .sort((a, b) => a.localeCompare(b, 'nl')),
    )
    expect(names).not.toContain('Uitgezette testbron')
  })

  it('gives the name, the domain, the kind and the description, and leaves the policy and the permission out', async () => {
    await database.db.insert(sources).values({
      allowImage: true,
      attribution: 'Voorbeeldkrant, met dank aan de redactie',
      consentDate: '2026-01-15',
      consentNote: 'Verzonnen: intro en foto.',
      consentStatus: 'given',
      description: 'Een verzonnen regionale krant.',
      domain: 'voorbeeldkrant.test',
      introMaxLength: 200,
      kind: 'news',
      name: 'Voorbeeldkrant',
    })

    expect(await listEnabledSources(database.db)).toEqual([
      {
        description: 'Een verzonnen regionale krant.',
        domain: 'voorbeeldkrant.test',
        kind: 'news',
        name: 'Voorbeeldkrant',
      },
    ])
  })

  it('gives no description when a source has none', async () => {
    await database.db.insert(sources).values({ domain: 'proefforum.test', kind: 'forum', name: 'Proefforum' })

    expect((await listEnabledSources(database.db))[0]?.description).toBeNull()
  })

  it('gives an empty list when the register is empty', async () => {
    expect(await listEnabledSources(database.db)).toEqual([])
  })
})

describe('listRecentItems', () => {
  const now = new Date('2026-10-22T10:00:00Z')
  const day = 24 * 60 * 60 * 1000

  /** Puts a source with a feed in the register and returns the ids that an item needs. */
  async function addSource(overrides: Partial<typeof sources.$inferInsert> = {}) {
    const domain = overrides.domain ?? 'testkrant.test'
    const [source] = await database.db
      .insert(sources)
      .values({ domain, kind: 'news', name: 'Testkrant', ...overrides })
      .$returningId()
    const sourceId = source?.id ?? 0
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId, url: `https://${domain}/rss/` })
      .$returningId()

    return { feedId: feed?.id ?? 0, sourceId }
  }

  async function addItem(
    ids: { feedId: number; sourceId: number },
    key: string,
    publishedAt: Date,
    overrides: Partial<typeof items.$inferInsert> = {},
  ) {
    await database.db.insert(items).values({
      ...ids,
      key,
      publishedAt,
      title: `Kop ${key}`,
      url: `https://testkrant.test/${key}`,
      ...overrides,
    })
  }

  it('gives the items newest first, however old they are', async () => {
    const ids = await addSource()

    await addItem(ids, 'vorig-jaar', new Date('2025-10-21T12:05:00Z'))
    await addItem(ids, 'gisteren', new Date('2026-10-21T12:05:00Z'))
    await addItem(ids, 'vanochtend', new Date('2026-10-22T07:30:00Z'))
    await addItem(ids, 'drie-weken', new Date(now.getTime() - 21 * day))

    const result = await listRecentItems(database.db, { limit: 10, until: now })

    expect(result.map((item) => item.title)).toEqual([
      'Kop vanochtend',
      'Kop gisteren',
      'Kop drie-weken',
      'Kop vorig-jaar',
    ])
  })

  it('gives the newest items up to the limit and no more', async () => {
    const ids = await addSource()

    for (let number = 1; number <= 7; number++) {
      await addItem(ids, `kop-${number}`, new Date(now.getTime() - number * day))
    }

    expect((await listRecentItems(database.db, { limit: 3, until: now })).map((item) => item.title)).toEqual([
      'Kop kop-1',
      'Kop kop-2',
      'Kop kop-3',
    ])
    expect(await listRecentItems(database.db, { limit: 20, until: now })).toHaveLength(7)
  })

  it('gives no items of a source that is switched off, however new they are', async () => {
    const on = await addSource()
    const off = await addSource({ domain: 'uitgezet.test', enabled: false, name: 'Uitgezette testbron' })

    await addItem(on, 'aan', new Date(now.getTime() - 20 * day))
    await addItem(off, 'uitgezet', new Date(now.getTime() - 60_000))

    const result = await listRecentItems(database.db, { limit: 10, until: now })

    expect(result.map((item) => item.title)).toEqual(['Kop aan'])
  })

  it('gives an item published at exactly the end time, and not one a second after it', async () => {
    const ids = await addSource()

    await addItem(ids, 'nu', now)
    await addItem(ids, 'een-seconde-later', new Date(now.getTime() + 1000))

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop nu',
    ])
  })

  it('gives no item from the future, such as one whose feed was a day ahead', async () => {
    const ids = await addSource()

    await addItem(ids, 'vandaag', new Date('2026-10-22T07:30:00Z'))
    await addItem(ids, 'morgen', new Date(now.getTime() + 20 * 60 * 60 * 1000))

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop vandaag',
    ])
  })

  it('gives no items of a source that is switched off, and the items of the others', async () => {
    const on = await addSource()
    const off = await addSource({ domain: 'uitgezet.test', enabled: false, name: 'Uitgezette testbron' })

    await addItem(on, 'aan', new Date('2026-10-21T12:05:00Z'))
    await addItem(off, 'uit', new Date('2026-10-21T12:06:00Z'))

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop aan',
    ])
  })

  it('gives no item that is hidden, and the items around it, so the limit is filled with visible items', async () => {
    const ids = await addSource()
    const hiddenAt = new Date('2026-10-22T09:00:00Z')

    await addItem(ids, 'nieuwste', new Date('2026-10-22T08:00:00Z'), { hiddenAt })
    await addItem(ids, 'tweede', new Date('2026-10-22T07:00:00Z'))
    await addItem(ids, 'derde', new Date('2026-10-22T06:00:00Z'))

    expect((await listRecentItems(database.db, { limit: 2, until: now })).map((item) => item.title)).toEqual([
      'Kop tweede',
      'Kop derde',
    ])
  })

  it.each(['doubtful', 'irrelevant'] as const)(
    'gives no %s item, and the items around it, so the limit is filled with relevant items',
    async (relevance) => {
      const ids = await addSource()

      await addItem(ids, 'nieuwste', new Date('2026-10-22T08:00:00Z'), { relevance })
      await addItem(ids, 'tweede', new Date('2026-10-22T07:00:00Z'))
      await addItem(ids, 'derde', new Date('2026-10-22T06:00:00Z'))

      expect((await listRecentItems(database.db, { limit: 2, until: now })).map((item) => item.title)).toEqual([
        'Kop tweede',
        'Kop derde',
      ])
    },
  )

  it('gives a doubtful item that an editor approved, and not one that is hidden too', async () => {
    const ids = await addSource()
    const approvedAt = new Date('2026-10-22T09:00:00Z')

    await addItem(ids, 'goedgekeurd', new Date('2026-10-22T08:00:00Z'), { approvedAt, relevance: 'doubtful' })
    await addItem(ids, 'verborgen', new Date('2026-10-22T07:00:00Z'), {
      approvedAt,
      hiddenAt: approvedAt,
      relevance: 'irrelevant',
    })
    await addItem(ids, 'derde', new Date('2026-10-22T06:00:00Z'))

    expect((await listRecentItems(database.db, { limit: 5, until: now })).map((item) => item.title)).toEqual([
      'Kop goedgekeurd',
      'Kop derde',
    ])
  })

  it('gives an item again once it is shown', async () => {
    const ids = await addSource()

    await addItem(ids, 'bericht', new Date('2026-10-22T08:00:00Z'), { hiddenAt: new Date('2026-10-22T09:00:00Z') })
    await database.db.update(items).set({ hiddenAt: null })

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop bericht',
    ])
  })

  it('gives no episodes of a podcast that is switched on, and the items of the others', async () => {
    await seedSources(database.db)

    // The seed holds the made-up Testpodcast, which is switched on, and the Testkrant, which is
    // news.
    const idsOf = async (domain: string) => {
      const [source] = await database.db.select().from(sources).where(eq(sources.domain, domain))
      const [feed] = await database.db
        .insert(feeds)
        .values({ sourceId: source?.id ?? 0, url: `https://${domain}/rss/` })
        .$returningId()

      return { feedId: feed?.id ?? 0, sourceId: source?.id ?? 0 }
    }
    const podcast = await idsOf('testpodcast.test')

    await addItem(podcast, 'aflevering', new Date('2026-10-21T12:05:00Z'))
    await addItem(await idsOf('testkrant.test'), 'bericht', new Date('2026-10-21T12:00:00Z'))

    expect(await database.db.select().from(items)).toHaveLength(2)
    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop bericht',
    ])
  })

  it('gives the items of every source mixed, by time', async () => {
    const first = await addSource()
    const second = await addSource({ domain: 'proefnieuws.test', name: 'Proefnieuws' })

    await addItem(first, 'een', new Date('2026-10-21T08:00:00Z'))
    await addItem(second, 'twee', new Date('2026-10-21T09:00:00Z'))
    await addItem(first, 'drie', new Date('2026-10-21T10:00:00Z'))

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.sourceName)).toEqual([
      'Testkrant',
      'Proefnieuws',
      'Testkrant',
    ])
  })

  it('puts the newest stored item first when two were published in the same second', async () => {
    const ids = await addSource()
    const time = new Date('2026-10-21T12:05:00Z')

    await addItem(ids, 'eerst', time)
    await addItem(ids, 'daarna', time)

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop daarna',
      'Kop eerst',
    ])
  })

  it('gives only the headline, the link, the time, the paywall and the name of the source', async () => {
    const ids = await addSource({
      allowImage: true,
      consentDate: '2026-01-15',
      consentNote: 'Verzonnen: intro en foto.',
      consentStatus: 'given',
      introMaxLength: 200,
    })

    await addItem(ids, 'een', new Date('2026-10-21T12:05:00Z'), { paywalled: true })

    expect(await listRecentItems(database.db, { limit: 10, until: now })).toEqual([
      {
        paywalled: true,
        publishedAt: new Date('2026-10-21T12:05:00Z'),
        sourceName: 'Testkrant',
        title: 'Kop een',
        url: 'https://testkrant.test/een',
      },
    ])
  })

  it('names the source as it wants to be credited, or by its own name when it has no credit line', async () => {
    const credited = await addSource({
      attribution: 'Voorbeeldkrant, met dank aan de redactie',
      name: 'Voorbeeldkrant',
    })
    const empty = await addSource({ attribution: '', domain: 'proefnieuws.test', name: 'Proefnieuws' })
    const missing = await addSource({ attribution: null, domain: 'testclub.test', name: 'Testclub' })

    await addItem(credited, 'een', new Date('2026-10-21T08:00:00Z'))
    await addItem(empty, 'twee', new Date('2026-10-21T09:00:00Z'))
    await addItem(missing, 'drie', new Date('2026-10-21T10:00:00Z'))

    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.sourceName)).toEqual([
      'Testclub',
      'Proefnieuws',
      'Voorbeeldkrant, met dank aan de redactie',
    ])
  })

  it('gives the paywall as a boolean and the time as the moment it was stored in UTC', async () => {
    const ids = await addSource()

    await addItem(ids, 'open', new Date('2026-10-21T22:30:00Z'))
    await addItem(ids, 'betaald', new Date('2026-10-21T23:45:00Z'), { paywalled: true })

    const [paid, open] = await listRecentItems(database.db, { limit: 10, until: now })

    expect(paid).toMatchObject({ paywalled: true, publishedAt: new Date('2026-10-21T23:45:00Z') })
    expect(open).toMatchObject({ paywalled: false, publishedAt: new Date('2026-10-21T22:30:00Z') })
  })

  it('gives an empty list when there are no items', async () => {
    await addSource()

    expect(await listRecentItems(database.db, { limit: 10, until: now })).toEqual([])
  })
})

describe('the news archive', () => {
  const now = new Date('2026-10-22T10:00:00Z')
  const day = 24 * 60 * 60 * 1000

  /** Puts a source with a feed in the register and returns the ids that an item needs. */
  async function addSource(overrides: Partial<typeof sources.$inferInsert> = {}) {
    const domain = overrides.domain ?? 'testkrant.test'
    const [source] = await database.db
      .insert(sources)
      .values({ domain, kind: 'news', name: 'Testkrant', slug: 'testkrant', ...overrides })
      .$returningId()
    const sourceId = source?.id ?? 0
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId, url: `https://${domain}/rss/` })
      .$returningId()

    return { feedId: feed?.id ?? 0, sourceId }
  }

  async function addItem(
    ids: { feedId: number; sourceId: number },
    key: string,
    publishedAt: Date,
    overrides: Partial<typeof items.$inferInsert> = {},
  ) {
    await database.db.insert(items).values({
      ...ids,
      key,
      publishedAt,
      title: `Kop ${key}`,
      url: `https://testkrant.test/${key}`,
      ...overrides,
    })
  }

  const titles = async (options: { limit?: number; offset?: number; sources?: string[] } = {}) =>
    (await listArchivePage(database.db, { limit: 50, until: now, ...options })).map((item) => item.title)

  describe('listArchivePage', () => {
    it('gives the headlines newest first, however old they are', async () => {
      const ids = await addSource()

      await addItem(ids, 'vorig-jaar', new Date('2025-10-21T12:05:00Z'))
      await addItem(ids, 'gisteren', new Date('2026-10-21T12:05:00Z'))
      await addItem(ids, 'twintig-jaar', new Date('2006-05-01T12:05:00Z'))
      await addItem(ids, 'vanochtend', new Date('2026-10-22T07:30:00Z'))

      expect(await titles()).toEqual(['Kop vanochtend', 'Kop gisteren', 'Kop vorig-jaar', 'Kop twintig-jaar'])
    })

    it('starts at the offset and gives at most the limit, so the pages follow each other without a gap', async () => {
      const ids = await addSource()

      for (const index of [1, 2, 3, 4, 5]) {
        await addItem(ids, String(index), new Date(now.getTime() - index * day))
      }

      expect(await titles({ limit: 2 })).toEqual(['Kop 1', 'Kop 2'])
      expect(await titles({ limit: 2, offset: 2 })).toEqual(['Kop 3', 'Kop 4'])
      expect(await titles({ limit: 2, offset: 4 })).toEqual(['Kop 5'])
      expect(await titles({ limit: 2, offset: 6 })).toEqual([])
    })

    it('puts the item that was stored last first when two were published in the same second', async () => {
      const ids = await addSource()
      const same = new Date('2026-10-22T08:00:00Z')

      await addItem(ids, 'eerst', same)
      await addItem(ids, 'daarna', same)

      expect(await titles()).toEqual(['Kop daarna', 'Kop eerst'])
    })

    it('gives the headlines of the sources that get a slug, and of all sources without or with none', async () => {
      const krant = await addSource()
      const nieuws = await addSource({ domain: 'proefnieuws.test', name: 'Proefnieuws', slug: 'proefnieuws' })
      const omroep = await addSource({ domain: 'omroep.test', name: 'Omroep', slug: 'omroep' })

      await addItem(krant, 'krant', new Date('2026-10-22T08:00:00Z'))
      await addItem(nieuws, 'nieuws', new Date('2026-10-22T07:00:00Z'))
      await addItem(omroep, 'omroep', new Date('2026-10-22T06:00:00Z'))

      expect(await titles()).toEqual(['Kop krant', 'Kop nieuws', 'Kop omroep'])
      expect(await titles({ sources: [] })).toEqual(['Kop krant', 'Kop nieuws', 'Kop omroep'])
      expect(await titles({ sources: ['proefnieuws'] })).toEqual(['Kop nieuws'])
      expect(await titles({ sources: ['omroep', 'testkrant'] })).toEqual(['Kop krant', 'Kop omroep'])
      expect(await titles({ sources: ['bestaat-niet'] })).toEqual([])
      expect(await titles({ sources: ['bestaat-niet', 'proefnieuws'] })).toEqual(['Kop nieuws'])
    })

    it('finds a source by its slug exactly, and not by the same letters in another case or with accents', async () => {
      const ids = await addSource({ slug: 'omrop-fryslan' })

      await addItem(ids, 'bericht', new Date('2026-10-22T08:00:00Z'))

      expect(await titles({ sources: ['omrop-fryslan'] })).toEqual(['Kop bericht'])
      expect(await titles({ sources: ['OMROP-FRYSLAN'] })).toEqual([])
      expect(await titles({ sources: ['omrop-fryslán'] })).toEqual([])
    })

    it('gives no headline of a source that is switched off, and the headlines of the others', async () => {
      const off = await addSource({ domain: 'uit.test', enabled: false, name: 'Uit', slug: 'uit' })
      const on = await addSource()

      await addItem(off, 'uit', new Date('2026-10-22T08:00:00Z'))
      await addItem(on, 'aan', new Date('2026-10-22T07:00:00Z'))

      expect(await titles()).toEqual(['Kop aan'])
      expect(await titles({ sources: ['uit'] })).toEqual([])
    })

    it('gives no headline that is hidden, and the headlines around it', async () => {
      const ids = await addSource()

      await addItem(ids, 'nieuwste', new Date('2026-10-22T08:00:00Z'), { hiddenAt: new Date('2026-10-22T09:00:00Z') })
      await addItem(ids, 'tweede', new Date('2026-10-22T07:00:00Z'))

      expect(await titles()).toEqual(['Kop tweede'])
    })

    it.each(['doubtful', 'irrelevant'] as const)(
      'gives no %s headline, and the headlines around it',
      async (relevance) => {
        const ids = await addSource()

        await addItem(ids, 'nieuwste', new Date('2026-10-22T08:00:00Z'), { relevance })
        await addItem(ids, 'tweede', new Date('2026-10-22T07:00:00Z'))

        expect(await titles()).toEqual(['Kop tweede'])
      },
    )

    it('gives an irrelevant headline that an editor approved, and not one that is hidden too', async () => {
      const ids = await addSource()
      const approvedAt = new Date('2026-10-22T09:00:00Z')

      await addItem(ids, 'goedgekeurd', new Date('2026-10-22T08:00:00Z'), { approvedAt, relevance: 'irrelevant' })
      await addItem(ids, 'verborgen', new Date('2026-10-22T07:00:00Z'), {
        approvedAt,
        hiddenAt: approvedAt,
        relevance: 'doubtful',
      })

      expect(await titles()).toEqual(['Kop goedgekeurd'])
    })

    it('gives an item again once it is shown', async () => {
      const ids = await addSource()

      await addItem(ids, 'bericht', new Date('2026-10-22T08:00:00Z'), { hiddenAt: new Date('2026-10-22T09:00:00Z') })
      await database.db.update(items).set({ hiddenAt: null })

      expect(await titles()).toEqual(['Kop bericht'])
    })

    it('gives an item published at exactly the end time, and not one a second after it', async () => {
      const ids = await addSource()

      await addItem(ids, 'precies', now)
      await addItem(ids, 'later', new Date(now.getTime() + 1000))

      expect(await titles()).toEqual(['Kop precies'])
    })

    it('gives no episodes of a podcast, even with a slug, and the headlines of the others', async () => {
      const podcast = await addSource({ domain: 'testpodcast.test', kind: 'podcast', slug: 'testpodcast' })
      const news = await addSource()

      await addItem(podcast, 'aflevering', new Date('2026-10-22T08:00:00Z'))
      await addItem(news, 'bericht', new Date('2026-10-22T07:00:00Z'))

      expect(await titles()).toEqual(['Kop bericht'])
      expect(await titles({ sources: ['testpodcast'] })).toEqual([])
    })

    it('gives the headlines of sources of every kind but a podcast', async () => {
      const club = await addSource({ domain: 'testclub.test', kind: 'club', slug: 'testclub' })
      const video = await addSource({ domain: 'voorbeeldvideo.test', kind: 'video', slug: 'voorbeeldvideo' })

      await addItem(club, 'club', new Date('2026-10-22T08:00:00Z'))
      await addItem(video, 'video', new Date('2026-10-22T07:00:00Z'))

      expect(await titles()).toEqual(['Kop club', 'Kop video'])
    })

    it('gives the headlines of a source without a slug in the archive of all sources only', async () => {
      const ids = await addSource({ slug: null })

      await addItem(ids, 'bericht', new Date('2026-10-22T08:00:00Z'))

      expect(await titles()).toEqual(['Kop bericht'])
    })

    it('gives only the headline, the link, the time, the paywall and the name of the source as it wants to be credited', async () => {
      const ids = await addSource({
        allowImage: true,
        attribution: 'Voorbeeldkrant, met dank aan de redactie',
        consentStatus: 'given',
        introMaxLength: 200,
      })

      await addItem(ids, 'een', new Date('2026-10-21T12:05:00Z'), { paywalled: true })

      expect(await listArchivePage(database.db, { limit: 10, until: now })).toEqual([
        {
          paywalled: true,
          publishedAt: new Date('2026-10-21T12:05:00Z'),
          sourceName: 'Voorbeeldkrant, met dank aan de redactie',
          title: 'Kop een',
          url: 'https://testkrant.test/een',
        },
      ])
    })

    it('gives an empty list when there are no items', async () => {
      expect(await titles()).toEqual([])
    })
  })

  describe('countArchiveItems', () => {
    it('counts what listArchivePage gives in all: the same headlines, for all sources, one or more', async () => {
      const krant = await addSource()
      const nieuws = await addSource({ domain: 'proefnieuws.test', name: 'Proefnieuws', slug: 'proefnieuws' })
      const off = await addSource({ domain: 'uit.test', enabled: false, name: 'Uit', slug: 'uit' })
      const podcast = await addSource({ domain: 'testpodcast.test', kind: 'podcast', slug: 'testpodcast' })

      await addItem(krant, 'een', new Date('2026-10-22T08:00:00Z'))
      await addItem(krant, 'twee', new Date('2020-01-01T08:00:00Z'))
      await addItem(krant, 'verborgen', new Date('2026-10-22T08:00:00Z'), {
        hiddenAt: new Date('2026-10-22T09:00:00Z'),
      })
      await addItem(krant, 'twijfel', new Date('2026-10-22T08:00:00Z'), { relevance: 'doubtful' })
      await addItem(krant, 'toekomst', new Date('2026-10-23T08:00:00Z'))
      await addItem(nieuws, 'drie', new Date('2026-10-22T07:00:00Z'))
      await addItem(off, 'uit', new Date('2026-10-22T07:00:00Z'))
      await addItem(podcast, 'aflevering', new Date('2026-10-22T07:00:00Z'))

      expect(await countArchiveItems(database.db, { until: now })).toBe(3)
      expect(await countArchiveItems(database.db, { sources: ['testkrant'], until: now })).toBe(2)
      expect(await countArchiveItems(database.db, { sources: ['proefnieuws'], until: now })).toBe(1)
      expect(await countArchiveItems(database.db, { sources: ['proefnieuws', 'testkrant'], until: now })).toBe(3)
      expect(await countArchiveItems(database.db, { sources: ['uit'], until: now })).toBe(0)
      expect(await countArchiveItems(database.db, { sources: ['TESTKRANT'], until: now })).toBe(0)
      expect(await listArchivePage(database.db, { limit: 50, until: now })).toHaveLength(3)
    })

    it('is zero when there are no items', async () => {
      expect(await countArchiveItems(database.db, { until: now })).toBe(0)
    })
  })

  describe('listArchiveSources', () => {
    it('gives the sources with a slug and a headline that the archive shows, by name, with their slug', async () => {
      const zeta = await addSource({ domain: 'zeta.test', name: 'Zeta', slug: 'zeta' })
      const alfa = await addSource({ domain: 'alfa.test', name: 'Alfa', slug: 'alfa' })
      const club = await addSource({ domain: 'club.test', kind: 'club', name: 'Club', slug: 'club' })

      await addItem(zeta, 'zeta', new Date('2026-10-20T08:00:00Z'))
      await addItem(alfa, 'alfa', new Date('2010-10-20T08:00:00Z'))
      await addItem(club, 'club', new Date('2026-10-20T08:00:00Z'))

      expect(await listArchiveSources(database.db, now)).toEqual([
        { name: 'Alfa', slug: 'alfa' },
        { name: 'Club', slug: 'club' },
        { name: 'Zeta', slug: 'zeta' },
      ])
    })

    it('names a source as it wants to be credited', async () => {
      const ids = await addSource({ attribution: 'Voorbeeldkrant, met dank aan de redactie' })

      await addItem(ids, 'een', new Date('2026-10-20T08:00:00Z'))

      expect(await listArchiveSources(database.db, now)).toEqual([
        { name: 'Voorbeeldkrant, met dank aan de redactie', slug: 'testkrant' },
      ])
    })

    it('leaves out a source that is switched off, a podcast, a source without a slug and a source without headlines', async () => {
      const off = await addSource({ domain: 'uit.test', enabled: false, slug: 'uit' })
      const podcast = await addSource({ domain: 'testpodcast.test', kind: 'podcast', slug: 'testpodcast' })
      const withoutSlug = await addSource({ domain: 'zonder.test', slug: null })

      await addSource({ domain: 'leeg.test', slug: 'leeg' })
      for (const [ids, key] of [
        [off, 'uit'],
        [podcast, 'aflevering'],
        [withoutSlug, 'zonder'],
      ] as const) {
        await addItem(ids, key, new Date('2026-10-20T08:00:00Z'))
      }

      expect(await listArchiveSources(database.db, now)).toEqual([])
    })

    it('leaves out a source whose headlines are all hidden, not relevant or in the future', async () => {
      const hidden = await addSource({ domain: 'verborgen.test', slug: 'verborgen' })
      const doubtful = await addSource({ domain: 'twijfel.test', slug: 'twijfel' })
      const later = await addSource({ domain: 'later.test', slug: 'later' })

      await addItem(hidden, 'verborgen', new Date('2026-10-20T08:00:00Z'), {
        hiddenAt: new Date('2026-10-21T08:00:00Z'),
      })
      await addItem(doubtful, 'twijfel', new Date('2026-10-20T08:00:00Z'), { relevance: 'doubtful' })
      await addItem(later, 'later', new Date('2026-10-23T08:00:00Z'))

      expect(await listArchiveSources(database.db, now)).toEqual([])
    })

    it('gives a source once, however many headlines it has', async () => {
      const ids = await addSource()

      await addItem(ids, 'een', new Date('2026-10-20T08:00:00Z'))
      await addItem(ids, 'twee', new Date('2026-10-21T08:00:00Z'))

      expect(await listArchiveSources(database.db, now)).toHaveLength(1)
    })
  })
})

describe('the versions of a story', () => {
  const now = new Date('2026-10-22T10:00:00Z')

  /** Puts a source with a feed in the register and returns the ids that an item needs. */
  async function addSource(overrides: Partial<typeof sources.$inferInsert> = {}) {
    const domain = overrides.domain ?? 'testkrant.test'
    const [source] = await database.db
      .insert(sources)
      .values({ domain, kind: 'news', name: 'Testkrant', slug: 'testkrant', ...overrides })
      .$returningId()
    const sourceId = source?.id ?? 0
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId, url: `https://${domain}/rss/` })
      .$returningId()

    return { feedId: feed?.id ?? 0, sourceId }
  }

  async function addItem(
    ids: { feedId: number; sourceId: number },
    key: string,
    publishedAt: string,
    overrides: Partial<typeof items.$inferInsert> = {},
  ) {
    await database.db.insert(items).values({
      ...ids,
      key,
      publishedAt: new Date(publishedAt),
      title: `Kop ${key}`,
      url: `https://testkrant.test/${key}`,
      ...overrides,
    })
  }

  const archive = async (options: { limit?: number; offset?: number; sources?: string[] } = {}) =>
    (await listArchivePage(database.db, { limit: 50, until: now, ...options })).map((item) => item.title)

  /** A story of three versions at 08:00, 08:30 and 09:00, and an item of its own at 08:45. */
  async function addLiveBlog(ids: { feedId: number; sourceId: number }, overrides = {}) {
    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111', ...overrides })
    await addItem(ids, 'blog-2', '2026-10-22T08:30:00Z', { threadKey: '~aaaa1111', ...overrides })
    await addItem(ids, 'blog-3', '2026-10-22T09:00:00Z', { threadKey: '~aaaa1111', ...overrides })
    await addItem(ids, 'los', '2026-10-22T08:45:00Z')
  }

  it('gives the newest version of a story and the items that have no key, newest first', async () => {
    const ids = await addSource()

    await addLiveBlog(ids)

    expect(await archive()).toEqual(['Kop blog-3', 'Kop los'])
    expect((await listRecentItems(database.db, { limit: 10, until: now })).map((item) => item.title)).toEqual([
      'Kop blog-3',
      'Kop los',
    ])
  })

  it('counts a story once, so the pages follow the list and not the rows', async () => {
    const ids = await addSource()

    await addLiveBlog(ids)

    expect(await countArchiveItems(database.db, { until: now })).toBe(2)
    expect(await countArchiveItems(database.db, { sources: ['testkrant'], until: now })).toBe(2)
    expect(await archive({ limit: 1 })).toEqual(['Kop blog-3'])
    expect(await archive({ limit: 1, offset: 1 })).toEqual(['Kop los'])
    expect(await archive({ limit: 1, offset: 2 })).toEqual([])
  })

  it('puts a story where its newest version is, and gives the paywall of that version', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T07:00:00Z', { paywalled: true, threadKey: '~aaaa1111' })
    await addItem(ids, 'los', '2026-10-22T08:00:00Z')
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { paywalled: false, threadKey: '~aaaa1111' })

    const [first] = await listArchivePage(database.db, { limit: 50, until: now })

    expect(first).toMatchObject({ paywalled: false, title: 'Kop blog-2' })
    expect(await archive()).toEqual(['Kop blog-2', 'Kop los'])
  })

  it('gives the version with the highest id when two have the same time', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-2'])
  })

  it('keeps two stories with different keys apart', async () => {
    const ids = await addSource()

    await addItem(ids, 'een-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'twee-1', '2026-10-22T08:10:00Z', { threadKey: '~bbbb2222' })
    await addItem(ids, 'een-2', '2026-10-22T08:20:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'twee-2', '2026-10-22T08:30:00Z', { threadKey: '~bbbb2222' })

    expect(await archive()).toEqual(['Kop twee-2', 'Kop een-2'])
  })

  it('shows the newest version of a story when any version was relevant, whatever the newest says', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { relevance: 'irrelevant', threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-2'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(1)
  })

  it('shows nothing of a story when no version was relevant, not even when the newest is', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { relevance: 'doubtful', threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { relevance: 'irrelevant', threadKey: '~aaaa1111' })

    expect(await archive()).toEqual([])
    expect(await countArchiveItems(database.db, { until: now })).toBe(0)
  })

  it('shows the newest version of a story when an editor approved one version', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', {
      approvedAt: new Date('2026-10-22T09:30:00Z'),
      relevance: 'doubtful',
      threadKey: '~aaaa1111',
    })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { relevance: 'irrelevant', threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-2'])
  })

  it('shows the version before the newest when an editor hid the newest, and nothing when all are hidden', async () => {
    const ids = await addSource()
    const hiddenAt = new Date('2026-10-22T09:30:00Z')

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { hiddenAt, threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-1'])

    await database.db.update(items).set({ hiddenAt }).where(eq(items.key, 'blog-1'))

    expect(await archive()).toEqual([])
    expect(await countArchiveItems(database.db, { until: now })).toBe(0)
  })

  it('does not count a hidden version when it is the only relevant one', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { hiddenAt: now, threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { relevance: 'irrelevant', threadKey: '~aaaa1111' })

    expect(await archive()).toEqual([])
  })

  it('leaves out the versions that are later than the end time', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T10:30:00Z', { threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-1'])
  })

  it('never joins two sources that have the same key', async () => {
    const krant = await addSource()
    const nieuws = await addSource({ domain: 'proefnieuws.test', name: 'Proefnieuws', slug: 'proefnieuws' })

    await addItem(krant, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(krant, 'blog-2', '2026-10-22T09:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(nieuws, 'blog-1', '2026-10-22T08:30:00Z', { threadKey: '~aaaa1111' })

    expect(await archive()).toEqual(['Kop blog-2', 'Kop blog-1'])
    expect(await archive({ sources: ['proefnieuws'] })).toEqual(['Kop blog-1'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(2)
  })

  it('keeps the source in the filter when only an older version is relevant', async () => {
    const ids = await addSource()

    await addItem(ids, 'blog-1', '2026-10-22T08:00:00Z', { threadKey: '~aaaa1111' })
    await addItem(ids, 'blog-2', '2026-10-22T09:00:00Z', { relevance: 'irrelevant', threadKey: '~aaaa1111' })

    expect((await listArchiveSources(database.db, now)).map((source) => source.slug)).toEqual(['testkrant'])
  })

  it('searches the newest version of a story only', async () => {
    const ids = await addSource()

    await addLiveBlog(ids)

    const { hits, total } = await searchPublic(database.db, { limit: 10, until: now, words: ['kop'] })

    expect(hits.map((hit) => (hit.kind === 'article' ? hit.slug : hit.title))).toEqual(['Kop blog-3', 'Kop los'])
    expect(total).toBe(2)
  })
})

describe('a story that two sources of one publisher have', () => {
  const now = new Date('2026-10-22T10:00:00Z')
  const key = '~aaaa1111'

  /** Puts a source with a feed in the register and returns the ids that an item needs. */
  async function addSource(slug: string, overrides: Partial<typeof sources.$inferInsert> = {}) {
    const domain = `${slug}.test`
    const [source] = await database.db
      .insert(sources)
      .values({ domain, kind: 'news', name: slug, publisher: 'uitgever-a', slug, ...overrides })
      .$returningId()
    const sourceId = source?.id ?? 0
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId, url: `https://${domain}/rss/` })
      .$returningId()

    return { feedId: feed?.id ?? 0, sourceId }
  }

  async function addItem(
    ids: { feedId: number; sourceId: number },
    title: string,
    publishedAt: string,
    { clubs = ['N.E.C.'], ...overrides }: Partial<typeof items.$inferInsert> & { clubs?: string[] } = {},
  ) {
    const [item] = await database.db
      .insert(items)
      .values({
        ...ids,
        key: title,
        publishedAt: new Date(publishedAt),
        threadKey: key,
        title,
        url: `https://proef.test/${title}`,
        ...overrides,
      })
      .$returningId()

    if (item !== undefined && clubs.length > 0) {
      await database.db.insert(itemClubs).values(clubs.map((club) => ({ club, itemId: item.id })))
    }
  }

  /** The clubs that a regional paper follows. */
  async function follow(ids: { sourceId: number }, ...clubs: string[]) {
    await database.db.insert(sourceClubs).values(clubs.map((club) => ({ club, sourceId: ids.sourceId })))
  }

  /** A local and a national paper of one publisher, and a paper of another. */
  async function addPapers() {
    const lokaal = await addSource('lokaal', { local: true })

    await follow(lokaal, 'N.E.C.', 'Vitesse')

    return {
      andere: await addSource('andere', { publisher: 'uitgever-b' }),
      landelijk: await addSource('landelijk'),
      lokaal,
    }
  }

  const archive = async (options: { limit?: number; offset?: number; sources?: string[] } = {}) =>
    (await listArchivePage(database.db, { limit: 50, until: now, ...options })).map((item) => item.title)

  const recent = async () => (await listRecentItems(database.db, { limit: 50, until: now })).map((item) => item.title)

  const searched = async () =>
    (await searchPublic(database.db, { limit: 50, until: now, words: ['nieuws'] })).hits.map((hit) =>
      hit.kind === 'article' ? hit.slug : hit.title,
    )

  it('shows the item of the local source, whichever source had it first', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z')

    expect(await archive()).toEqual(['Nieuws lokaal'])
    expect(await recent()).toEqual(['Nieuws lokaal'])
    expect(await searched()).toEqual(['Nieuws lokaal'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(1)
  })

  it('takes the name, the link, the time and the paywall of the winner', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { paywalled: false })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { paywalled: true })

    expect(await listArchivePage(database.db, { limit: 50, until: now })).toEqual([
      {
        paywalled: true,
        publishedAt: new Date('2026-10-22T08:05:00Z'),
        sourceName: 'lokaal',
        title: 'Nieuws lokaal',
        url: 'https://proef.test/Nieuws lokaal',
      },
    ])
  })

  it('shows the item that was published first when no source or both are local', async () => {
    const { landelijk, lokaal } = await addPapers()
    const tweede = await addSource('tweede-lokaal', { local: true })

    await follow(tweede, 'N.E.C.')

    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z')
    await addItem(tweede, 'Nieuws tweede lokaal', '2026-10-22T08:01:00Z')
    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')

    expect(await archive()).toEqual(['Nieuws tweede lokaal'])
  })

  it('shows the item of the national source when the headline names a club the local source does not follow', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { clubs: ['sc Heerenveen'] })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { clubs: ['sc Heerenveen'] })

    expect(await archive()).toEqual(['Nieuws landelijk'])
    expect(await recent()).toEqual(['Nieuws landelijk'])
    expect(await searched()).toEqual(['Nieuws landelijk'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(1)
    expect(await listArchivePage(database.db, { limit: 50, until: now })).toEqual([
      {
        paywalled: false,
        publishedAt: new Date('2026-10-22T08:00:00Z'),
        sourceName: 'landelijk',
        title: 'Nieuws landelijk',
        url: 'https://proef.test/Nieuws landelijk',
      },
    ])
  })

  it('shows the item of the national source when no headline names a club', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { clubs: [] })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { clubs: [] })

    expect(await archive()).toEqual(['Nieuws landelijk'])
  })

  it('shows the item of the local source when the headline of the other source names its club', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { clubs: ['Vitesse', 'sc Heerenveen'] })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { clubs: [] })

    expect(await archive()).toEqual(['Nieuws lokaal'])
  })

  it('shows the item of the other source for every story when the local source follows no club', async () => {
    const { landelijk } = await addPapers()
    const zonder = await addSource('zonder-lijst', { local: true })

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(zonder, 'Nieuws zonder lijst', '2026-10-22T07:00:00Z')

    expect(await archive()).toEqual(['Nieuws landelijk'])
  })

  it('judges each local source by its own list, and keeps the old order when both or neither follow', async () => {
    const eerste = await addSource('eerste-lokaal', { local: true })
    const tweede = await addSource('tweede-lokaal', { local: true })
    const namesClubs = async (...clubs: string[]) => {
      await database.pool.query('DELETE FROM item_clubs')
      await database.pool.query('INSERT INTO item_clubs (item_id, club) SELECT id, ? FROM items WHERE title = ?', [
        clubs[0] ?? '',
        'Nieuws eerste',
      ])
    }

    await follow(eerste, 'N.E.C.')
    await follow(tweede, 'Vitesse')
    await addItem(eerste, 'Nieuws eerste', '2026-10-22T08:00:00Z', { clubs: [] })
    await addItem(tweede, 'Nieuws tweede', '2026-10-22T08:05:00Z', { clubs: [] })

    // Only the second source follows Vitesse, so it wins although it was later.
    await namesClubs('Vitesse')
    expect(await archive()).toEqual(['Nieuws tweede'])

    // Neither follows sc Heerenveen: the first published wins.
    await namesClubs('sc Heerenveen')
    expect(await archive()).toEqual(['Nieuws eerste'])

    // Both follow the club: the first published wins.
    await follow(eerste, 'Vitesse')
    await namesClubs('Vitesse')
    expect(await archive()).toEqual(['Nieuws eerste'])
  })

  it('shows the item of the other source about another club when the local winner is hidden', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { hiddenAt: new Date('2026-10-22T09:00:00Z') })

    expect(await archive()).toEqual(['Nieuws landelijk'])
  })

  it('shows the item of the lowest id when the time is the same too', async () => {
    const eerste = await addSource('eerste')
    const tweede = await addSource('tweede')

    await addItem(tweede, 'Nieuws tweede', '2026-10-22T08:00:00Z')
    await addItem(eerste, 'Nieuws eerste', '2026-10-22T08:00:00Z')

    expect(await archive()).toEqual(['Nieuws tweede'])
  })

  it('shows the item of the other source when the winner is hidden or was never in its feed', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { hiddenAt: new Date('2026-10-22T09:00:00Z') })

    expect(await archive()).toEqual(['Nieuws landelijk'])
    expect(await recent()).toEqual(['Nieuws landelijk'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(1)

    await database.pool.query('DELETE FROM items WHERE title = ?', ['Nieuws lokaal'])

    expect(await archive()).toEqual(['Nieuws landelijk'])
  })

  it('shows nothing when every item of the story is hidden', async () => {
    const { landelijk, lokaal } = await addPapers()
    const hiddenAt = new Date('2026-10-22T09:00:00Z')

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { hiddenAt })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { hiddenAt })

    expect(await archive()).toEqual([])
    expect(await searched()).toEqual([])
  })

  it('shows the story when one of its items is relevant, with the headline of the winner', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { relevance: 'irrelevant' })

    expect(await archive()).toEqual(['Nieuws lokaal'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(1)
    expect(await searched()).toEqual(['Nieuws lokaal'])
  })

  it('shows nothing when no item of the story is relevant', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z', { relevance: 'doubtful' })
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { relevance: 'irrelevant' })

    expect(await archive()).toEqual([])
  })

  it('compares the newest version of each source', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk 1', '2026-10-22T07:00:00Z')
    await addItem(landelijk, 'Nieuws landelijk 2', '2026-10-22T09:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal 1', '2026-10-22T08:00:00Z')

    expect(await archive()).toEqual(['Nieuws lokaal 1'])

    await addItem(lokaal, 'Nieuws lokaal 2', '2026-10-22T09:30:00Z')

    expect(await archive()).toEqual(['Nieuws lokaal 2'])
  })

  it('shows everything of a source when the visitor chooses it, with the same count', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z')

    expect(await archive({ sources: ['landelijk'] })).toEqual(['Nieuws landelijk'])
    expect(await archive({ sources: ['lokaal'] })).toEqual(['Nieuws lokaal'])
    expect(await archive({ sources: ['landelijk', 'lokaal'] })).toEqual(['Nieuws lokaal', 'Nieuws landelijk'])
    expect(await countArchiveItems(database.db, { sources: ['landelijk'], until: now })).toBe(1)
    expect(await countArchiveItems(database.db, { sources: ['landelijk', 'lokaal'], until: now })).toBe(2)
    expect((await listArchiveSources(database.db, now)).map((source) => source.slug)).toEqual(['landelijk', 'lokaal'])
  })

  describe('with a local source that follows every story, as the Leeuwarder Courant', () => {
    async function addMediahuis() {
      const eerste = await addSource('eerste')
      const tweede = await addSource('tweede')
      const voorrang = await addSource('voorrang', { local: true })

      await follow(voorrang, everyStory)

      return { eerste, tweede, voorrang }
    }

    it('shows its item, also when no headline names a club and it was published last', async () => {
      const { eerste, tweede, voorrang } = await addMediahuis()

      await addItem(eerste, 'Nieuws eerste', '2026-10-22T08:00:00Z', { clubs: [] })
      await addItem(tweede, 'Nieuws tweede', '2026-10-22T08:01:00Z')
      await addItem(voorrang, 'Nieuws voorrang', '2026-10-22T09:00:00Z', { clubs: [] })

      expect(await archive()).toEqual(['Nieuws voorrang'])
      expect(await recent()).toEqual(['Nieuws voorrang'])
      expect(await searched()).toEqual(['Nieuws voorrang'])
      expect(await countArchiveItems(database.db, { until: now })).toBe(1)
    })

    it('shows the item published first, then the one stored first, without it or when it is hidden', async () => {
      const { eerste, tweede, voorrang } = await addMediahuis()

      await addItem(tweede, 'Nieuws tweede', '2026-10-22T08:00:00Z')
      await addItem(eerste, 'Nieuws eerste', '2026-10-22T08:00:00Z')
      await addItem(voorrang, 'Nieuws voorrang', '2026-10-22T07:00:00Z', { hiddenAt: now })

      expect(await archive()).toEqual(['Nieuws tweede'])
    })
  })

  it('never joins sources of different publishers or without a publisher', async () => {
    const { andere, landelijk } = await addPapers()
    const zonder = await addSource('zonder', { publisher: null })
    const ook = await addSource('ook-zonder', { publisher: null })

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(andere, 'Nieuws andere', '2026-10-22T08:01:00Z')
    await addItem(zonder, 'Nieuws zonder', '2026-10-22T08:02:00Z')
    await addItem(ook, 'Nieuws ook zonder', '2026-10-22T08:03:00Z')

    expect(await archive()).toEqual(['Nieuws ook zonder', 'Nieuws zonder', 'Nieuws andere', 'Nieuws landelijk'])
    expect(await countArchiveItems(database.db, { until: now })).toBe(4)
  })

  it('keeps two stories of the same publisher with different keys apart', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z', { threadKey: '~bbbb2222' })

    expect(await archive()).toEqual(['Nieuws lokaal', 'Nieuws landelijk'])
  })

  it('leaves out a source that is switched off, and an item with no key', async () => {
    const { landelijk, lokaal } = await addPapers()
    const uit = await addSource('uit', { enabled: false, local: true })

    await addItem(uit, 'Nieuws uit', '2026-10-22T07:00:00Z')
    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Los lokaal', '2026-10-22T08:05:00Z', { threadKey: null })
    await addItem(landelijk, 'Los landelijk', '2026-10-22T08:06:00Z', { threadKey: null })

    expect(await archive()).toEqual(['Los landelijk', 'Los lokaal', 'Nieuws landelijk'])
  })

  it('does not count a later item of the other source before it is published', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T11:00:00Z')

    expect(await archive()).toEqual(['Nieuws landelijk'])
  })

  it('pages through the list the visitor sees', async () => {
    const { landelijk, lokaal } = await addPapers()

    await addItem(landelijk, 'Nieuws landelijk', '2026-10-22T08:00:00Z')
    await addItem(lokaal, 'Nieuws lokaal', '2026-10-22T08:05:00Z')
    await addItem(landelijk, 'Los een', '2026-10-22T07:00:00Z', { threadKey: null })
    await addItem(lokaal, 'Los twee', '2026-10-22T06:00:00Z', { threadKey: null })

    expect(await countArchiveItems(database.db, { until: now })).toBe(3)
    expect(await archive({ limit: 2 })).toEqual(['Nieuws lokaal', 'Los een'])
    expect(await archive({ limit: 2, offset: 2 })).toEqual(['Los twee'])
    expect(await archive({ limit: 2, offset: 4 })).toEqual([])
  })
})

describe('listNewestDiscussions', () => {
  async function addForum(overrides: Partial<typeof sources.$inferInsert> = {}) {
    const [forum] = await database.db
      .insert(sources)
      .values({ domain: 'proefforum.test', kind: 'forum', name: 'Proefforum', ...overrides })
      .$returningId()

    return forum?.id ?? 0
  }

  async function addDiscussion(
    sourceId: number,
    number: number,
    lastPostedAt: Date,
    overrides: Partial<typeof discussions.$inferInsert> = {},
  ) {
    await database.db.insert(discussions).values({
      lastPostedAt,
      lastPostedBy: 'Tribunetijger',
      replyCount: number,
      sourceId,
      title: `Discussie ${number}`,
      url: `https://proefforum.test/d/${number}-discussie`,
      ...overrides,
    })
  }

  it('gives the discussion with the latest post first', async () => {
    const forum = await addForum()

    await addDiscussion(forum, 1, new Date('2026-10-22T10:00:00Z'))
    await addDiscussion(forum, 2, new Date('2026-10-23T09:00:00Z'))
    await addDiscussion(forum, 3, new Date('2026-10-21T08:00:00Z'))

    expect((await listNewestDiscussions(database.db)).map((discussion) => discussion.title)).toEqual([
      'Discussie 2',
      'Discussie 1',
      'Discussie 3',
    ])
  })

  it('puts the newest stored discussion first when two have the same time', async () => {
    const forum = await addForum()
    const time = new Date('2026-10-23T09:00:00Z')

    await addDiscussion(forum, 1, time)
    await addDiscussion(forum, 2, time)

    expect((await listNewestDiscussions(database.db)).map((discussion) => discussion.title)).toEqual([
      'Discussie 2',
      'Discussie 1',
    ])
  })

  it('gives no discussions of a forum that is switched off, and the discussions of the others', async () => {
    const on = await addForum()
    const off = await addForum({ domain: 'uitgezet.test', enabled: false, name: 'Uitgezet forum' })

    await addDiscussion(on, 1, new Date('2026-10-22T10:00:00Z'))
    await addDiscussion(off, 2, new Date('2026-10-23T10:00:00Z'))

    expect((await listNewestDiscussions(database.db)).map((discussion) => discussion.title)).toEqual(['Discussie 1'])
  })

  it('gives only the title, the address, the replies, the time and the screen name', async () => {
    const forum = await addForum()

    await addDiscussion(forum, 1, new Date('2026-10-23T11:28:00Z'), { replyCount: 83 })

    expect(await listNewestDiscussions(database.db)).toEqual([
      {
        lastPostedAt: new Date('2026-10-23T11:28:00Z'),
        lastPostedBy: 'Tribunetijger',
        replyCount: 83,
        title: 'Discussie 1',
        url: 'https://proefforum.test/d/1-discussie',
      },
    ])
  })

  it('gives a missing screen name as null', async () => {
    const forum = await addForum()

    await addDiscussion(forum, 1, new Date('2026-10-23T11:28:00Z'), { lastPostedBy: null })

    expect((await listNewestDiscussions(database.db))[0]?.lastPostedBy).toBeNull()
  })

  it('gives at most the number it is asked for, five by default', async () => {
    const forum = await addForum()

    for (let number = 1; number <= 7; number++) {
      await addDiscussion(forum, number, new Date(Date.UTC(2026, 9, 20 + number)))
    }

    expect(await listNewestDiscussions(database.db)).toHaveLength(5)
    expect(await listNewestDiscussions(database.db, 2)).toHaveLength(2)
  })

  it('gives an empty list when there are no discussions', async () => {
    await addForum()

    expect(await listNewestDiscussions(database.db)).toEqual([])
  })

  it('loses the discussions of a forum when the forum leaves the register', async () => {
    const forum = await addForum()

    await addDiscussion(forum, 1, new Date('2026-10-23T11:28:00Z'))
    await database.db.delete(sources).where(eq(sources.id, forum))

    expect(await database.db.select().from(discussions)).toEqual([])
  })
})

describe('the podcasts', () => {
  const now = new Date('2026-10-22T10:00:00Z')

  /** Puts a source with a feed in the register and returns the ids that an item needs. */
  async function addSource(overrides: Partial<typeof sources.$inferInsert>) {
    const domain = overrides.domain ?? 'testpodcast.test'
    const [source] = await database.db
      .insert(sources)
      .values({ domain, kind: 'podcast', name: 'Testpodcast', ...overrides })
      .$returningId()
    const sourceId = source?.id ?? 0
    const [feed] = await database.db
      .insert(feeds)
      .values({ sourceId, url: `https://${domain}/rss/` })
      .$returningId()

    return { feedId: feed?.id ?? 0, sourceId }
  }

  async function addItem(ids: { feedId: number; sourceId: number }, key: string, publishedAt: Date) {
    await database.db
      .insert(items)
      .values({ ...ids, key, publishedAt, title: `Aflevering ${key}`, url: `https://testpodcast.test/e/${key}` })
  }

  /**
   * The made-up podcasts of the seed, with an episode each, a news source and a podcast that is
   * switched off.
   */
  async function fill() {
    await seedSources(database.db)

    const idsOf = async (domain: string) => {
      const [source] = await database.db.select().from(sources).where(eq(sources.domain, domain))
      const [feed] = await database.db
        .insert(feeds)
        .values({ sourceId: source?.id ?? 0, url: `https://${domain}/rss/` })
        .$returningId()

      return { feedId: feed?.id ?? 0, sourceId: source?.id ?? 0 }
    }

    return {
      news: await idsOf('testkrant.test'),
      proef: await idsOf('proefpodcast.test'),
      test: await idsOf('testpodcast.test'),
    }
  }

  // Which query may read the items in order of date (#2428): a plan on a few made-up rows says
  // nothing, so this reads the hint in the query.
  describe('the index on the date of the items', () => {
    const hint = 'from `items` IGNORE INDEX (items_published_at_id_idx)'
    const until = new Date()

    it('is left to the headlines of the homepage and the first news page', () => {
      expect(listRecentItems(database.db, { limit: 5, until }).toSQL().sql).not.toContain(hint)
      expect(listArchivePage(database.db, { limit: 5, until }).toSQL().sql).not.toContain(hint)
      expect(listArchivePage(database.db, { limit: 5, sources: [], until }).toSQL().sql).not.toContain(hint)
    })

    it('is not for a later page, a choice of sources or the podcasts', () => {
      expect(listArchivePage(database.db, { limit: 5, offset: 5, until }).toSQL().sql).toContain(hint)
      expect(listArchivePage(database.db, { limit: 5, sources: ['krant'], until }).toSQL().sql).toContain(hint)
      expect(listPodcastEpisodes(database.db, { limit: 5, until }).toSQL().sql).toContain(hint)
    })

    // These give rows and no query to look at, so this reads what goes to the database.
    async function sent(run: () => PromiseLike<unknown>) {
      const spy = vi.spyOn(database.pool, 'query')

      try {
        await run()

        return spy.mock.calls.map(([query]) => (typeof query === 'string' ? query : query.sql))
      } finally {
        spy.mockRestore()
      }
    }

    it.each([
      ['the count of the news', () => countArchiveItems(database.db, { until })],
      ['the count of the episodes', () => countPodcastEpisodes(database.db, { until })],
      ['the sources of the archive', () => listArchiveSources(database.db, until)],
      ['the news of a club', () => listClubNews(database.db, { limit: 5, names: ['Ajax'], until })],
      ['the podcasts', () => listPodcasts(database.db)],
    ])('is not for %s', async (_, run) => {
      const [query, ...more] = await sent(run)

      expect(more).toEqual([])
      expect(query).toContain(hint)
    })

    it('is not for the search', async () => {
      const queries = await sent(() => searchPublic(database.db, { limit: 5, until, words: ['kop'] }))

      expect(queries.filter((query) => query.includes(hint))).toHaveLength(1)
    })

    // Each look at the other items of a story says it too, also in the query that may use it.
    it('is not for the other items of a story', () => {
      const { sql } = listRecentItems(database.db, { limit: 5, until }).toSQL()
      const looks = sql.match(/items (sibling|later|other|of_story) /g) ?? []

      expect(looks.length).toBeGreaterThan(0)
      expect(
        sql.match(/items (sibling|later|other|of_story) ignore index \(items_published_at_id_idx\)/g),
      ).toHaveLength(looks.length)
    })
  })

  describe('listPodcastEpisodes', () => {
    it('gives the episodes of the podcasts and no news, newest first, with the name of the podcast', async () => {
      const ids = await fill()

      await addItem(ids.test, 'oud', new Date('2026-10-01T08:00:00Z'))
      await addItem(ids.proef, 'nieuw', new Date('2026-10-20T08:00:00Z'))
      await addItem(ids.news, 'bericht', new Date('2026-10-21T08:00:00Z'))

      const result = await listPodcastEpisodes(database.db, { limit: 25, until: now })

      expect(result.map((episode) => [episode.title, episode.sourceName])).toEqual([
        ['Aflevering nieuw', 'Proefpodcast'],
        ['Aflevering oud', 'Testpodcast'],
      ])
    })

    it('gives only the title, the link, the time, the name, and the duration, the season and the number', async () => {
      const ids = await fill()

      await addItem(ids.test, 'een', new Date('2026-10-20T08:00:00Z'))

      const [episode] = await listPodcastEpisodes(database.db, { limit: 25, until: now })

      expect(Object.keys(episode ?? {}).sort()).toEqual([
        'durationSeconds',
        'episodeNumber',
        'publishedAt',
        'seasonNumber',
        'sourceDomain',
        'sourceName',
        'title',
        'url',
      ])
    })

    it('gives the duration, the season and the number of an episode, and null for what the feed did not give', async () => {
      const ids = await fill()

      await database.db.insert(items).values([
        {
          ...ids.test,
          durationSeconds: 2944,
          episodeNumber: 16,
          key: 'met',
          publishedAt: new Date('2026-10-20T08:00:00Z'),
          seasonNumber: 9,
          title: 'Met alles',
          url: 'https://testpodcast.test/e/met',
        },
        {
          ...ids.test,
          key: 'zonder',
          publishedAt: new Date('2026-10-19T08:00:00Z'),
          title: 'Zonder',
          url: 'https://testpodcast.test/e/zonder',
        },
      ])

      expect(
        (await listPodcastEpisodes(database.db, { limit: 25, until: now })).map(
          ({ durationSeconds, episodeNumber, seasonNumber }) => [durationSeconds, seasonNumber, episodeNumber],
        ),
      ).toEqual([
        [2944, 9, 16],
        [null, null, null],
      ])
    })

    it('credits the podcast the way it wants to be credited', async () => {
      const ids = await addSource({ attribution: 'Abe, met dank aan de LC', name: 'Omroep Abe', slug: 'abe' })

      await addItem(ids, 'een', new Date('2026-10-20T08:00:00Z'))

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.sourceName)).toEqual([
        'Abe, met dank aan de LC',
      ])
    })

    it('gives no episode that is hidden, and does not count it', async () => {
      const ids = await addSource({ slug: 'abe' })
      const hiddenAt = new Date('2026-10-21T12:00:00Z')

      await addItem(ids, 'zichtbaar', new Date('2026-10-20T08:00:00Z'))
      await database.db.insert(items).values({
        ...ids,
        hiddenAt,
        key: 'verborgen',
        publishedAt: new Date('2026-10-21T08:00:00Z'),
        title: 'Aflevering verborgen',
        url: 'https://testpodcast.test/e/verborgen',
      })

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.title)).toEqual([
        'Aflevering zichtbaar',
      ])
      expect((await listPodcastEpisodes(database.db, { limit: 25, podcasts: ['abe'], until: now })).length).toBe(1)
      expect(await countPodcastEpisodes(database.db, { until: now })).toBe(1)
      expect(await countPodcastEpisodes(database.db, { podcasts: ['abe'], until: now })).toBe(1)
    })

    it.each(['doubtful', 'irrelevant'] as const)('gives no %s episode, and does not count it', async (relevance) => {
      const ids = await addSource({ slug: 'abe' })

      await addItem(ids, 'zichtbaar', new Date('2026-10-20T08:00:00Z'))
      await database.db.insert(items).values({
        ...ids,
        key: 'twijfel',
        publishedAt: new Date('2026-10-21T08:00:00Z'),
        relevance,
        title: 'Aflevering twijfel',
        url: 'https://testpodcast.test/e/twijfel',
      })

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.title)).toEqual([
        'Aflevering zichtbaar',
      ])
      expect((await listPodcastEpisodes(database.db, { limit: 25, podcasts: ['abe'], until: now })).length).toBe(1)
      expect(await countPodcastEpisodes(database.db, { until: now })).toBe(1)
      expect(await countPodcastEpisodes(database.db, { podcasts: ['abe'], until: now })).toBe(1)
    })

    it('leaves a podcast out of the filter when none of its episodes is relevant', async () => {
      const ids = await addSource({ slug: 'abe' })

      await database.db.insert(items).values({
        ...ids,
        key: 'twijfel',
        publishedAt: new Date('2026-10-21T08:00:00Z'),
        relevance: 'doubtful',
        title: 'Aflevering twijfel',
        url: 'https://testpodcast.test/e/twijfel',
      })

      expect(await listPodcasts(database.db)).toEqual([])
    })

    it('leaves a podcast out of the filter when all its episodes are hidden', async () => {
      const ids = await addSource({ slug: 'abe' })

      await database.db.insert(items).values({
        ...ids,
        hiddenAt: new Date('2026-10-21T12:00:00Z'),
        key: 'verborgen',
        publishedAt: new Date('2026-10-21T08:00:00Z'),
        title: 'Aflevering verborgen',
        url: 'https://testpodcast.test/e/verborgen',
      })

      expect(await listPodcasts(database.db)).toEqual([])
    })

    it('gives no episodes of a podcast that is switched off', async () => {
      const on = await addSource({ domain: 'aan.test', name: 'Aan', slug: 'aan' })
      const off = await addSource({ domain: 'uit.test', enabled: false, name: 'Uit', slug: 'uit' })

      await addItem(on, 'aan', new Date('2026-10-20T08:00:00Z'))
      await addItem(off, 'uit', new Date('2026-10-21T08:00:00Z'))

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.title)).toEqual([
        'Aflevering aan',
      ])
      expect(await countPodcastEpisodes(database.db, { until: now })).toBe(1)
    })

    it('gives the episodes of one podcast, by slug, and none for a slug that no podcast has', async () => {
      const ids = await fill()

      await addItem(ids.test, 'test', new Date('2026-10-01T08:00:00Z'))
      await addItem(ids.proef, 'proef', new Date('2026-10-20T08:00:00Z'))

      expect(
        (await listPodcastEpisodes(database.db, { limit: 25, podcasts: ['testpodcast'], until: now })).map(
          (e) => e.title,
        ),
      ).toEqual(['Aflevering test'])
      expect(await countPodcastEpisodes(database.db, { podcasts: ['testpodcast'], until: now })).toBe(1)
      expect(await listPodcastEpisodes(database.db, { limit: 25, podcasts: ['testkrant'], until: now })).toEqual([])
      expect(await countPodcastEpisodes(database.db, { podcasts: ['nergens'], until: now })).toBe(0)
    })

    it('gives the episodes of more podcasts, by slug, and the total of them', async () => {
      const ids = await fill()

      await addItem(ids.test, 'test', new Date('2026-10-01T08:00:00Z'))
      await addItem(ids.proef, 'proef', new Date('2026-10-20T08:00:00Z'))

      const both = { limit: 25, podcasts: ['testpodcast', 'proefpodcast'], until: now }

      expect((await listPodcastEpisodes(database.db, both)).map((e) => e.title)).toEqual([
        'Aflevering proef',
        'Aflevering test',
      ])
      expect(await countPodcastEpisodes(database.db, both)).toBe(2)
      // A slug that no podcast has adds nothing, and no slugs is every podcast.
      expect(await countPodcastEpisodes(database.db, { podcasts: ['testpodcast', 'nergens'], until: now })).toBe(1)
      expect(await countPodcastEpisodes(database.db, { podcasts: [], until: now })).toBe(2)
    })

    it('gives a page, and the total of all pages', async () => {
      const ids = await fill()

      for (let day = 1; day <= 7; day++) {
        await addItem(ids.test, `dag-${day}`, new Date(Date.UTC(2026, 9, day, 8)))
      }

      const page = (offset: number) =>
        listPodcastEpisodes(database.db, { limit: 3, offset, until: now }).then((rows) => rows.map((e) => e.title))

      expect(await page(0)).toEqual(['Aflevering dag-7', 'Aflevering dag-6', 'Aflevering dag-5'])
      expect(await page(3)).toEqual(['Aflevering dag-4', 'Aflevering dag-3', 'Aflevering dag-2'])
      expect(await page(6)).toEqual(['Aflevering dag-1'])
      expect(await page(9)).toEqual([])
      expect(await countPodcastEpisodes(database.db, { until: now })).toBe(7)
    })

    it('gives no episode from the future, and the episode at exactly the end time', async () => {
      const ids = await fill()

      await addItem(ids.test, 'nu', now)
      await addItem(ids.test, 'later', new Date(now.getTime() + 1000))

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.title)).toEqual([
        'Aflevering nu',
      ])
      expect(await countPodcastEpisodes(database.db, { until: now })).toBe(1)
    })

    it('puts the newest stored episode first when two were published in the same second', async () => {
      const ids = await fill()
      const time = new Date('2026-10-20T08:00:00Z')

      await addItem(ids.test, 'eerst', time)
      await addItem(ids.test, 'daarna', time)

      expect((await listPodcastEpisodes(database.db, { limit: 25, until: now })).map((e) => e.title)).toEqual([
        'Aflevering daarna',
        'Aflevering eerst',
      ])
    })
  })

  describe('listPodcasts', () => {
    it('gives the podcasts that are switched on and have an episode, by name, with their slug', async () => {
      const ids = await fill()
      const off = await addSource({ domain: 'uit.test', enabled: false, name: 'Uit', slug: 'uit' })
      const withoutSlug = await addSource({ domain: 'zonder.test', name: 'Zonder slug' })

      await addItem(ids.test, 'test', new Date('2026-10-01T08:00:00Z'))
      await addItem(ids.proef, 'proef', new Date('2026-10-20T08:00:00Z'))
      await addItem(off, 'uit', new Date('2026-10-20T08:00:00Z'))
      await addItem(withoutSlug, 'zonder', new Date('2026-10-20T08:00:00Z'))
      await addItem(ids.news, 'bericht', new Date('2026-10-20T08:00:00Z'))

      expect(await listPodcasts(database.db)).toEqual([
        { name: 'Proefpodcast', slug: 'proefpodcast' },
        { name: 'Testpodcast', slug: 'testpodcast' },
      ])
    })

    it('leaves out a podcast without episodes', async () => {
      await seedSources(database.db)

      expect(await listPodcasts(database.db)).toEqual([])
    })
  })

  describe('findPodcast', () => {
    it('gives the name and the addresses of a podcast, null for an address it does not have, and nothing else', async () => {
      await seedSources(database.db)

      const both = await findPodcast(database.db, 'testpodcast')
      const apple = await findPodcast(database.db, 'proefpodcast')

      expect(both).toEqual({
        applePodcastsUrl: 'https://apple.test/podcast/testpodcast',
        description: 'Een verzonnen podcast waarin fans na elke wedstrijd napraten.',
        name: 'Testpodcast',
        slug: 'testpodcast',
        spotifyUrl: 'https://spotify.test/show/testpodcast',
      })
      expect(apple).toMatchObject({ applePodcastsUrl: 'https://apple.test/podcast/proefpodcast', spotifyUrl: null })
    })

    it('gives a description of null for a podcast that has none, and no other columns', async () => {
      await database.db
        .insert(sources)
        .values({ domain: 'zonder.test', kind: 'podcast', name: 'Zonder', slug: 'zonder' })

      const podcast = await findPodcast(database.db, 'zonder')

      expect(podcast).toEqual({
        applePodcastsUrl: null,
        description: null,
        name: 'Zonder',
        slug: 'zonder',
        spotifyUrl: null,
      })
    })

    it('gives nothing for an unknown slug, a source that is no podcast, or a podcast that is switched off', async () => {
      await seedSources(database.db)
      await database.db.update(sources).set({ slug: 'testkrant' }).where(eq(sources.domain, 'testkrant.test'))
      await database.db.update(sources).set({ enabled: false }).where(eq(sources.domain, 'proefpodcast.test'))

      expect(await findPodcast(database.db, 'bestaat-niet')).toBeUndefined()
      expect(await findPodcast(database.db, 'testkrant')).toBeUndefined()
      expect(await findPodcast(database.db, 'proefpodcast')).toBeUndefined()
    })

    it('finds a podcast by its slug exactly, and not by the same letters in another case or with accents', async () => {
      await seedSources(database.db)

      expect(await findPodcast(database.db, 'testpodcast')).toBeDefined()
      expect(await findPodcast(database.db, 'Testpodcast')).toBeUndefined()
      expect(await findPodcast(database.db, 'testpodcást')).toBeUndefined()
      expect(await countPodcastEpisodes(database.db, { podcasts: ['TESTPODCAST'], until: now })).toBe(0)
    })
  })
})

describe('the matches and the table of a season', () => {
  const now = new Date('2026-10-25T12:00:00Z')

  beforeEach(async () => {
    await database.pool.query('DELETE FROM matches')
    await database.pool.query('DELETE FROM players')
    await database.pool.query('DELETE FROM standings')
    await database.pool.query('DELETE FROM wikipedia_pages')
  })

  describe('listMatchSequence', () => {
    it('gives the matches of every season in the order of play, with the slug of the club', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db
        .insert(matches)
        .values(await withClubs(database.db, madeUpMatches(new Date('2025-10-25T12:00:00Z'))))

      const sequence = await listMatchSequence(database.db)
      const days = sequence.map((match) => match.matchDate)

      expect(sequence.length).toBeGreaterThan(2)
      expect(days).toEqual(days.toSorted())
      expect(new Set(sequence.map((match) => match.season))).toEqual(new Set(['2025/26', '2026/27']))
      expect(sequence.at(0)?.season).toBe('2025/26')
      expect(sequence.at(-1)?.season).toBe('2026/27')
      expect(sequence.every((match) => match.clubSlug.length > 0)).toBe(true)
    })

    it('gives nothing without matches', async () => {
      expect(await listMatchSequence(database.db)).toEqual([])
    })
  })

  describe('listMatchSeasons', () => {
    it('gives the seasons that have matches, the newest first and each once', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db
        .insert(matches)
        .values(await withClubs(database.db, madeUpMatches(new Date('2025-10-25T12:00:00Z'))))
      await database.db
        .insert(matches)
        .values(await withClubs(database.db, madeUpMatches(new Date('1999-10-25T12:00:00Z'))))

      expect(await listMatchSeasons(database.db)).toEqual(['2026/27', '2025/26', '1999/00'])
    })

    it('leaves out a season that has only a table', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db.insert(standings).values({ ...madeUpTable(now)[0]!, season: '2025/26' })

      expect(await listMatchSeasons(database.db)).toEqual(['2026/27'])
    })

    it('gives nothing without matches', async () => {
      expect(await listMatchSeasons(database.db)).toEqual([])
    })
  })

  describe('listAllMatches', () => {
    it('gives the matches of every season with their season and goals, in the order season, day and id', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            competition: 'Eredivisie',
            goalsAgainst: 1,
            goalsFor: 2,
            home: true,
            kickoffAt: new Date('2001-09-01T14:30:00Z'),
            matchDate: '2001-09-01',
            opponent: 'Oude Gast',
            round: 'Speelronde 4',
            season: '2001/02',
            status: 'played',
          },
        ]),
      )

      const all = await listAllMatches(database.db)
      const season = await listSeasonMatches(database.db, '2026/27')

      expect(all[0]).toMatchObject({ opponent: 'Oude Gast', season: '2001/02' })
      expect(
        all
          .filter((match) => match.season === '2026/27')
          .map(({ clubName, clubSlug, ...match }) => {
            void clubName
            void clubSlug

            return match
          }),
      ).toEqual(season.map((match) => ({ ...match, opponentCountry: null, season: '2026/27' })))
      expect(all.map((match) => match.season)).toEqual([...all.map((match) => match.season)].sort())
    })

    it('gives each match the country of the club of the opponent, or null for a club without one', async () => {
      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            competition: 'UEFA Cup',
            goalsAgainst: 1,
            goalsFor: 2,
            home: true,
            kickoffAt: new Date('2001-09-01T14:30:00Z'),
            matchDate: '2001-09-01',
            opponent: 'Oude Gast',
            round: 'Eerste ronde',
            season: '2001/02',
            status: 'played',
          },
          {
            competition: 'UEFA Cup',
            goalsAgainst: 0,
            goalsFor: 0,
            home: false,
            kickoffAt: new Date('2001-09-15T14:30:00Z'),
            matchDate: '2001-09-15',
            opponent: 'Verre Gast',
            round: 'Tweede ronde',
            season: '2001/02',
            status: 'played',
          },
        ]),
      )
      await database.db.update(clubs).set({ country: 'DE', countrySource: 'manual' }).where(eq(clubs.name, 'Oude Gast'))

      expect(
        (await listAllMatches(database.db)).map(({ opponent, opponentCountry }) => [opponent, opponentCountry]),
      ).toEqual([
        ['Oude Gast', 'DE'],
        ['Verre Gast', null],
      ])
    })

    it('gives each match the name and the slug of its club, whatever the name was that day', async () => {
      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            competition: 'KNVB Beker',
            goalsAgainst: 2,
            goalsFor: 1,
            home: false,
            kickoffAt: new Date('2001-10-01T18:30:00Z'),
            matchDate: '2001-10-01',
            opponent: 'Oude Gast',
            round: 'Tweede ronde',
            season: '2001/02',
            status: 'played',
          },
        ]),
      )
      // The name of that day stays on the match; the club has the name of now.
      await database.db.update(matches).set({ opponent: 'Oude Gast Lwd.' })

      expect(
        (await listAllMatches(database.db)).map(({ clubName, clubSlug, opponent }) => [opponent, clubName, clubSlug]),
      ).toEqual([['Oude Gast Lwd.', 'Oude Gast', 'oude-gast']])
    })

    it('is empty without a match', async () => {
      expect(await listAllMatches(database.db)).toEqual([])
    })
  })

  describe('listSeasonMatches', () => {
    it('gives the matches of the season in the order they are played, a match without a kick-off first on its day', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            competition: 'KNVB Beker',
            home: true,
            kickoffAt: new Date('2026-10-28T19:30:00Z'),
            matchDate: '2026-10-28',
            opponent: 'Late Gast',
            round: 'Derde ronde',
            season: '2026/27',
            status: 'scheduled',
          },
          {
            competition: 'Eredivisie',
            dateText: '28 oktober 2026',
            home: false,
            matchDate: '2026-10-28',
            opponent: 'Vroege Gast',
            round: 'Speelronde 9',
            season: '2026/27',
            status: 'scheduled',
          },
        ]),
      )

      const rows = await listSeasonMatches(database.db, '2026/27')
      const days = rows.map((match) => match.matchDate)

      expect(days).toEqual([...days].sort())
      expect(rows.map((match) => match.opponent).filter((name) => name.endsWith('Gast'))).toEqual([
        'Vroege Gast',
        'Late Gast',
      ])
    })

    it('gives a played match its goals and the others none, and keeps the kick-off in UTC', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await listSeasonMatches(database.db, '2026/27')
      const played = rows.find((match) => match.round === 'Speelronde 1')
      const planned = rows.find((match) => match.round === 'Speelronde 3')

      expect(played).toMatchObject({ goalsAgainst: 0, goalsFor: 6, home: true, status: 'played' })
      expect(planned).toMatchObject({ goalsAgainst: null, goalsFor: null, status: 'scheduled' })
      expect(planned?.kickoffAt).toEqual(new Date('2026-10-28T18:45:00Z'))
    })

    it('says when the scorer of a goal came on, known by the line-up of the record (#2801)', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await database.db.select().from(matches)
      const matchId = rows.find((row) => row.round === 'Speelronde 1')!.id

      await database.db.insert(matchRecords).values({ matchId, status: 'klaar' })

      const [out, on] = await database.db
        .insert(matchAppearances)
        .values([
          { matchId, ours: true, place: 1, sourceName: 'Basis', starter: true },
          { matchId, ours: true, place: 2, sourceName: 'Bank', starter: false },
        ])
        .$returningId()

      await database.db
        .insert(matchSubstitutions)
        .values({ appearanceInId: on!.id, appearanceOutId: out!.id, matchId, minute: 58, ours: true })
      await database.db.insert(matchGoals).values([
        { appearanceId: out!.id, matchId, minute: 12, ours: true, sourceName: 'Basis' },
        { appearanceId: on!.id, matchId, minute: 82, ours: true, sourceName: 'Bank' },
        { matchId, minute: 85, ours: true, sourceName: 'Onbekend' },
      ])

      for (const found of [await listSeasonMatches(database.db, '2026/27'), await listAllMatchGoals(database.db)]) {
        const goals = found.find((match) => match.round === 'Speelronde 1')!.goals

        expect(goals.map((goal) => goal.cameOn)).toEqual([undefined, { minute: 58, stoppageMinutes: null }, undefined])
      }
    })

    it('gives a played match its missed penalties, from its record and else from Wikipedia', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await database.db.select().from(matches)
      const idOf = (round: string) => rows.find((row) => row.round === round)!.id
      const recorded = idOf('Speelronde 1')
      const unrecorded = idOf('Eerste ronde')
      const unplayed = idOf('Speelronde 3')

      await database.db.insert(matchRecords).values({ matchId: recorded, status: 'klaar' })

      const [taker] = await database.db
        .insert(matchAppearances)
        .values({ matchId: recorded, ours: false, place: 1, sourceName: 'Testnemer', starter: true })
        .$returningId()

      const [ourTaker] = await database.db
        .insert(matchAppearances)
        .values({ matchId: recorded, ours: true, place: 1, sourceName: 'Eigen nemer', starter: true })
        .$returningId()

      await database.db.insert(matchIncidents).values([
        { appearanceId: taker!.id, kind: 'strafschop-gestopt', matchId: recorded, minute: 12, ours: false },
        { appearanceId: ourTaker!.id, kind: 'strafschop-gemist', matchId: recorded, minute: 34, ours: true },
      ])
      await database.db.insert(matchPenaltyMisses).values(
        [
          { matchId: recorded, ours: true },
          { matchId: unrecorded, ours: true },
          { matchId: unrecorded, ours: false },
          { matchId: unplayed, ours: true },
          // Their row beside a record with players of them does not count.
          { matchId: recorded, ours: false },
        ].map((miss) => ({ ...miss, createdAt: now, name: 'Testnemer' })),
      )

      const season = await listSeasonMatches(database.db, '2026/27')
      const missedOf = (round: string) => season.find((match) => match.round === round)?.missedPenalties

      // The row of Wikipedia of the match with a record does not count: only the record does.
      expect(missedOf('Speelronde 1')).toHaveLength(2)
      expect(missedOf('Speelronde 1')).toEqual(expect.arrayContaining([{ ours: true }, { ours: false }]))
      expect(missedOf('Eerste ronde')).toHaveLength(2)
      expect(missedOf('Eerste ronde')).toEqual(expect.arrayContaining([{ ours: true }, { ours: false }]))
      expect(missedOf('Kwartfinale')).toEqual([])
      expect(missedOf('Speelronde 3')).toEqual([])
      expect((await listAllMatches(database.db)).flatMap((match) => match.missedPenalties)).toHaveLength(4)
    })

    it('counts the rows of the opponent beside a record without players of them (#2209)', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await database.db.select().from(matches)
      const matchId = rows.find((row) => row.round === 'Speelronde 1')!.id

      await database.db.insert(matchRecords).values({ matchId, status: 'klaar' })
      await database.db
        .insert(matchAppearances)
        .values({ matchId, ours: true, place: 1, sourceName: 'Eigen speler', starter: true })
      await database.db
        .insert(matchPenaltyMisses)
        .values([true, false].map((ours) => ({ createdAt: now, matchId, name: 'Testnemer', ours })))

      const season = await listSeasonMatches(database.db, '2026/27')

      // Ours is only in the record, which names none.
      expect(season.find((match) => match.round === 'Speelronde 1')?.missedPenalties).toEqual([{ ours: false }])
    })

    it('gives a cup match its extra time and its shoot-out from the side of sc Heerenveen', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await listSeasonMatches(database.db, '2026/27')
      const extra = rows.find((match) => match.round === 'Eerste ronde')
      const shootOut = rows.find((match) => match.round === 'Kwartfinale')
      const league = rows.find((match) => match.round === 'Speelronde 1')

      expect(extra).toMatchObject({ extraTime: true, penaltiesAgainst: null, penaltiesFor: null })
      expect(shootOut).toMatchObject({ extraTime: true, penaltiesAgainst: 5, penaltiesFor: 4 })
      expect(league).toMatchObject({ extraTime: false, penaltiesAgainst: null, penaltiesFor: null })
    })

    it('gives every match of every season with its goals and nothing else, for the all-time list', async () => {
      const [first, second] = madeUpMatches(now)
      const earlier = { ...second!, season: '2010/11' }

      await database.db.insert(matches).values(await withClubs(database.db, [first!, earlier]))

      const [row] = await database.db.select({ id: matches.id }).from(matches).where(eq(matches.season, '2010/11'))

      await database.db.insert(matchGoals).values({ matchId: row?.id ?? 0, minute: 3, ours: true, sourceName: 'Oud' })

      const rows = await listAllMatchGoals(database.db)

      expect(rows.map((match) => match.season)).toEqual(['2010/11', first!.season])
      expect(Object.keys(rows[0]!).sort()).toEqual(
        [
          'competition',
          'dataSource',
          'extraTime',
          'goals',
          'goalsAgainst',
          'goalsFor',
          'home',
          'matchDate',
          'neutral',
          'opponent',
          'penaltiesAgainst',
          'penaltiesFor',
          'previousSources',
          'round',
          'season',
          'stadium',
          'status',
        ].sort(),
      )
      expect(rows[0]?.goals.map((goal) => goal.player)).toEqual(['Oud'])
      expect(rows[1]?.goals).toEqual([])
    })

    it('gives the seasons each person was in the squad with the source, once each, and none for a player without a person', async () => {
      const [{ insertId: personId }] = await database.db
        .insert(persons)
        .values({ familyName: 'Oud', givenName: 'Jan', name: 'Jan Oud' })

      await database.db.insert(players).values([
        { personId: personId, searchTerm: 'Oud Jan', season: '2011/12', sourceName: 'Jan Oud' },
        { personId: personId, searchTerm: 'Oud J', season: '2011/12', sourceName: 'J. Oud' },
        { personId: personId, searchTerm: 'Oud Jan', season: '2010/11', sourceName: 'Jan Oud' },
        { personId: personId, searchTerm: 'Oud', season: '2010/11', source: 'wedstrijdgegevens', sourceName: 'Oud' },
        { searchTerm: 'Zonder', season: '2010/11', sourceName: 'Zonder Persoon' },
      ])

      // Two titles from one source are one row; a row from the records is its own (#1954).
      expect(await listPersonSeasons(database.db)).toEqual([
        { personId: personId, season: '2010/11', source: 'selectie' },
        { personId: personId, season: '2010/11', source: 'wedstrijdgegevens' },
        { personId: personId, season: '2011/12', source: 'selectie' },
      ])
      expect(await listSquadPeople(database.db)).toEqual([
        { familyName: 'Oud', familyNamePrefix: null, givenName: 'Jan', personId: personId, slug: null },
      ])
    })

    it('gives the line and the country of each person who has one, and leaves out a person with neither', async () => {
      await database.db.insert(persons).values([
        { country: 'DK', familyName: 'Beide', givenName: 'Jan', line: 'aanvaller', name: 'Jan Beide' },
        { familyName: 'Lijn', givenName: 'Jan', line: 'doelman', name: 'Jan Lijn' },
        { country: 'SE', familyName: 'Land', givenName: 'Jan', name: 'Jan Land' },
        { familyName: 'Niets', givenName: 'Jan', name: 'Jan Niets' },
      ])

      const rows = await listPersonTraits(database.db)

      expect(rows.map(({ country, line }) => ({ country, line }))).toEqual([
        { country: 'DK', line: 'aanvaller' },
        { country: null, line: 'doelman' },
        { country: 'SE', line: null },
      ])
    })

    it('gives the birth date of each person who has a full one, and none for a month or a year', async () => {
      const [{ insertId: day }] = await database.db.insert(persons).values({
        birthDate: '1999-03-04',
        birthDatePrecision: 'day',
        familyName: 'Dag',
        givenName: 'Jan',
        name: 'Jan Dag',
      })

      await database.db.insert(persons).values([
        {
          birthDate: '1999-03-01',
          birthDatePrecision: 'month',
          familyName: 'Maand',
          givenName: 'Jan',
          name: 'Jan Maand',
        },
        { birthDate: '1999-01-01', birthDatePrecision: 'year', familyName: 'Jaar', givenName: 'Jan', name: 'Jan Jaar' },
        { familyName: 'Geen', givenName: 'Jan', name: 'Jan Geen' },
      ])

      expect(await listPersonBirthDates(database.db)).toEqual([{ birthDate: '1999-03-04', personId: day }])
    })

    it('gives the seasons of the played matches whose record has our eleven, oldest first', async () => {
      const [first, second] = madeUpMatches(now)
      const earlier = { ...second!, season: '2010/11' }

      await database.db.insert(matches).values(await withClubs(database.db, [first!, earlier]))

      const rows = await database.db.select({ id: matches.id, season: matches.season }).from(matches)
      const idOf = (season: string) => rows.find((row) => row.season === season)?.id ?? 0

      expect(await listRecordSeasons(database.db)).toEqual([])

      // A record without the eleven of ours counts for nothing, also when it is finished.
      await database.db.insert(matchRecords).values({ matchId: idOf(first!.season), status: 'klaar' })
      await database.db.insert(matchRecords).values({ matchId: idOf('2010/11'), status: 'bezig' })
      expect(await listRecordSeasons(database.db)).toEqual([])

      await fillLineUps(database.db, [idOf(first!.season)])
      expect(await listRecordSeasons(database.db)).toEqual(['2010/11'])
    })

    it('gives the formation of ours of each played match of the season that has a finished record with one', async () => {
      const [first, second] = madeUpMatches(now)
      const played = (match: typeof first, extra = {}) => ({
        ...match!,
        afterNinetyAgainst: null,
        afterNinetyFor: null,
        extraTime: false,
        goalsAgainst: 1,
        goalsFor: 2,
        penaltiesAgainst: null,
        penaltiesFor: null,
        status: 'played' as const,
        ...extra,
      })

      await database.db.insert(matches).values(
        await withClubs(database.db, [
          played(first, { opponent: 'Een', round: 'Ronde 1' }),
          played(first, { opponent: 'Twee', round: 'Ronde 2' }),
          played(first, { opponent: 'Drie', round: 'Ronde 3' }),
          played(first, { opponent: 'Vier', round: 'Ronde 4' }),
          played(second, {
            attendance: null,
            goalsAgainst: null,
            goalsFor: null,
            opponent: 'Vijf',
            round: 'Ronde 5',
            status: 'scheduled',
          }),
          played(first, { opponent: 'Zes', season: '2010/11' }),
        ]),
      )

      const rows = await database.db.select({ id: matches.id, opponent: matches.opponent }).from(matches)
      const idOf = (opponent: string) => rows.find((row) => row.opponent === opponent)?.id ?? 0

      expect(await listSeasonFormations(database.db, first!.season)).toEqual([])

      await database.db.insert(matchRecords).values([
        { formationOurs: '4-3-3', matchId: idOf('Een'), status: 'klaar' },
        { formationOurs: '4-2-3-1', matchId: idOf('Twee'), status: 'bezig' },
        { formationOurs: null, matchId: idOf('Drie'), status: 'klaar' },
        { formationOurs: '3-5-2', matchId: idOf('Zes'), status: 'klaar' },
      ])

      expect(await listSeasonFormations(database.db, first!.season)).toEqual([
        {
          competition: first!.competition,
          formation: '4-3-3',
          goalsAgainst: 1,
          goalsFor: 2,
          penaltiesAgainst: null,
          penaltiesFor: null,
        },
      ])
      expect(await listSeasonFormations(database.db, '2010/11')).toMatchObject([{ formation: '3-5-2' }])
    })

    it('gives the sources the matches come from, each combination once', async () => {
      const [first, second] = madeUpMatches(now)

      expect(await listMatchSources(database.db)).toEqual([])

      await database.db.insert(matches).values(await withClubs(database.db, [first!, second!]))

      const own = { dataSource: 'wikipedia', editorEntered: false, previousSources: null, season: first!.season }

      expect(await listMatchSources(database.db)).toEqual([own])

      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            ...second!,
            dataSource: 'jubileumboek',
            previousSources: ['oude-fansite', 'wikipedia'],
            season: '1999/00',
          },
        ]),
      )

      expect(await listMatchSources(database.db)).toEqual([
        {
          dataSource: 'jubileumboek',
          editorEntered: false,
          previousSources: ['wikipedia', 'oude-fansite'],
          season: '1999/00',
        },
        own,
      ])
    })

    it('gives the season, day, competition and score of every match of every season, by day, for the results per coach', async () => {
      const [first, second] = madeUpMatches(now)
      const earlier = { ...second!, matchDate: '2010-09-12', season: '2010/11' }

      await database.db.insert(matches).values(await withClubs(database.db, [first!, earlier]))

      const rows = await listAllMatchDays(database.db)

      expect(rows.map((match) => match.matchDate)).toEqual(['2010-09-12', first!.matchDate])
      expect(rows[0]!.season).toBe('2010/11')
      expect(Object.keys(rows[0]!).sort()).toEqual(
        [
          'competition',
          'goalsAgainst',
          'goalsFor',
          'matchDate',
          'penaltiesAgainst',
          'penaltiesFor',
          'season',
          'status',
        ].sort(),
      )
    })

    it('gives a cup match with extra time the score after 90 minutes when the seed has it', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const rows = await listSeasonMatches(database.db, '2026/27')
      const byRound = (round: string) => rows.find((match) => match.round === round)

      expect(byRound('Eerste ronde')).toMatchObject({ afterNinetyAgainst: 1, afterNinetyFor: 1 })
      expect(byRound('Achtste finale')).toMatchObject({ afterNinetyAgainst: null, afterNinetyFor: null })
      expect(byRound('Speelronde 1')).toMatchObject({ afterNinetyAgainst: null, afterNinetyFor: null })
    })

    it('gives a goal without a minute after the goals with a minute', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const [cupMatch] = await database.db
        .select({ id: matches.id })
        .from(matches)
        .where(eq(matches.round, 'Kwartfinale'))
      const id = cupMatch?.id ?? 0

      await database.db.insert(matchGoals).values([
        { matchId: id, minute: null, ours: false, sourceName: 'Onbekend' },
        { matchId: id, minute: 88, ours: false, sourceName: 'Late' },
        { matchId: id, minute: 18, ours: true, sourceName: 'Vroeg' },
      ])

      const rows = await listSeasonMatches(database.db, '2026/27')
      const cup = rows.find((match) => match.round === 'Kwartfinale')

      expect(cup?.goals.map((goal) => [goal.player, goal.minute])).toEqual([
        ['Vroeg', 18],
        ['Late', 88],
        ['Onbekend', null],
      ])
    })

    it('gives a played match its scorers in the order of the clock, and the others none', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const [cupMatch] = await database.db
        .select({ id: matches.id })
        .from(matches)
        .where(eq(matches.round, 'Kwartfinale'))
      const id = cupMatch?.id ?? 0

      await database.db.insert(matchGoals).values([
        { matchId: id, minute: 88, ours: false, sourceName: 'Late' },
        { matchId: id, minute: 45, ours: false, sourceName: 'Blessuretijd', stoppageMinutes: 2 },
        { matchId: id, minute: 46, ours: true, sourceName: 'Na rust' },
        { matchId: id, minute: 45, ours: true, sourceName: 'Voor rust' },
        { matchId: id, minute: 18, ours: true, penalty: true, sourceName: 'Vroeg' },
      ])

      const rows = await listSeasonMatches(database.db, '2026/27')
      const cup = rows.find((match) => match.round === 'Kwartfinale')

      expect(cup?.goals).toEqual([
        {
          minute: 18,
          ours: true,
          ownGoal: false,
          penalty: true,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Vroeg',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 45,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Voor rust',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 45,
          ours: false,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Blessuretijd',
          playerId: null,
          playerPage: null,
          stoppageMinutes: 2,
        },
        {
          minute: 46,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Na rust',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 88,
          ours: false,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Late',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
      ])
      expect(rows.filter((match) => match !== cup).every((match) => match.goals.length === 0)).toBe(true)
    })

    it("gives a goal the player and the name kept for the person, ours or an opponent's", async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const [cupMatch] = await database.db
        .select({ id: matches.id })
        .from(matches)
        .where(eq(matches.round, 'Kwartfinale'))
      const id = cupMatch?.id ?? 0
      const [{ insertId: oyen }] = await database.db.insert(players).values({
        position: 'aanvaller',
        searchTerm: 'Oyen',
        season: '2026/27',
        sourceName: 'Luca Oyen',
        wikipediaPage: 'Luca Oyen',
      })
      const [{ insertId: farji }] = await database.db.insert(players).values({
        inSquad: false,
        leftSquadAt: now,
        position: 'aanvaller',
        searchTerm: 'Farji',
        season: '2026/27',
        sourceName: 'Marko Farji',
        wikipediaPage: 'Marko Farji',
      })
      const [{ insertId: lucaPerson }] = await database.db
        .insert(persons)
        .values({ familyName: 'Oyen', givenName: 'Luca', name: 'Luca Oyen', wikipediaPage: 'Luca Oyen' })
      const [{ insertId: opponentPerson }] = await database.db.insert(persons).values({
        familyName: 'Aken',
        familyNamePrefix: 'van',
        givenName: 'Joost',
        name: 'Joost van Aken',
        wikipediaPage: 'Joost van Aken',
      })

      await database.db.insert(matchGoals).values([
        {
          matchId: id,
          minute: 10,
          ours: true,
          personId: lucaPerson,
          playerId: oyen,
          sourceName: 'Oyen',
          wikipediaPage: 'Luca Oyen',
        },
        { matchId: id, minute: 20, ours: true, playerId: farji, sourceName: 'Farji' },
        { matchId: id, minute: 25, ours: true, sourceName: 'Kemper', wikipediaPage: 'Boy Kemper' },
        // A surname alone, without a person: it gets a capital (#1714).
        { matchId: id, minute: 27, ours: true, sourceName: 'van Testma' },
        {
          matchId: id,
          minute: 30,
          ours: false,
          personId: opponentPerson,
          sourceName: 'Van Aken',
          wikipediaPage: 'Joost van Aken',
        },
      ])

      await database.db.update(persons).set({ slug: 'luca-oyen' }).where(eq(persons.id, lucaPerson))

      const cup = (await listSeasonMatches(database.db, '2026/27')).find((match) => match.round === 'Kwartfinale')

      expect(
        cup?.goals.map((goal) => [
          goal.player,
          goal.playerId,
          goal.personId,
          goal.personGivenName,
          goal.personFamilyNamePrefix,
          goal.personFamilyName,
        ]),
      ).toEqual([
        ['Luca Oyen', oyen, lucaPerson, 'Luca', null, 'Oyen'],
        ['Farji', farji, null, null, null, null],
        ['Kemper', null, null, null, null, null],
        ['Van Testma', null, null, null, null, null],
        ['Joost van Aken', null, opponentPerson, 'Joost', 'van', 'Aken'],
      ])
      // The address name of the person goes with the goal: only a person who has one gives it.
      expect(cup?.goals.map((goal) => goal.personSlug)).toEqual(['luca-oyen', null, null, null, null])
    })

    it('gives a goal of ours that has only a squad row the person of that row', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const [cupMatch] = await database.db
        .select({ id: matches.id })
        .from(matches)
        .where(eq(matches.round, 'Kwartfinale'))
      const id = cupMatch?.id ?? 0
      const [{ insertId: person }] = await database.db
        .insert(persons)
        .values({ familyName: 'Dijk', givenName: 'Sven', name: 'Sven Dijk', slug: 'sven-dijk' })
      const [{ insertId: squadRow }] = await database.db.insert(players).values({
        personId: person,
        position: 'aanvaller',
        searchTerm: 'Dijk',
        season: '2026/27',
        sourceName: 'Sven Dijk',
      })

      await database.db
        .insert(matchGoals)
        .values({ matchId: id, minute: 10, ours: true, playerId: squadRow, sourceName: 'Dijk' })

      const cup = (await listSeasonMatches(database.db, '2026/27')).find((match) => match.round === 'Kwartfinale')

      expect(cup?.goals.map((goal) => [goal.personId, goal.personGivenName, goal.personSlug])).toEqual([
        [person, 'Sven', 'sven-dijk'],
      ])
    })

    it('gives only the season it is asked for', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
      await database.db
        .insert(matches)
        .values(await withClubs(database.db, madeUpMatches(new Date('2027-08-01T12:00:00Z'))))

      const rows = await listSeasonMatches(database.db, '2026/27')

      expect(rows).toHaveLength(madeUpMatches(now).length)
      expect(await listSeasonMatches(database.db, '2025/26')).toEqual([])
    })

    it('leaves the columns that are internal out', async () => {
      await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))

      const [row] = await listSeasonMatches(database.db, '2026/27')

      expect(Object.keys(row ?? {}).sort()).toEqual([
        'afterNinetyAgainst',
        'afterNinetyFor',
        'attendance',
        'competition',
        'dataSource',
        'dateText',
        'editorEntered',
        'extraTime',
        'goals',
        'goalsAgainst',
        'goalsFor',
        'home',
        'kickoffAt',
        'matchDate',
        'missedPenalties',
        'neutral',
        'note',
        'opponent',
        'penaltiesAgainst',
        'penaltiesFor',
        'previousSources',
        'referee',
        'refereeCountry',
        'refereeFamilyName',
        'refereeGivenName',
        'round',
        'stadium',
        'status',
      ])
    })
  })

  describe('listSeasonStandings', () => {
    it('gives the table of the season from the first place down', async () => {
      await database.db.insert(standings).values(madeUpTable(now).reverse())

      const rows = await listSeasonStandings(database.db, '2026/27')

      expect(rows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5, 6])
      expect(rows[0]).toMatchObject({ club: 'sc Heerenveen', goalDifference: 12, points: 7, validOn: '2026-10-18' })
    })

    it('gives only the season it is asked for, so a table of an earlier season is not shown', async () => {
      await database.db.insert(standings).values(madeUpTable(now))
      await database.db.insert(standings).values(madeUpTable(new Date('2025-10-25T12:00:00Z')))

      expect(await listSeasonStandings(database.db, '2026/27')).toHaveLength(6)
      expect(await listSeasonStandings(database.db, '2025/26')).toHaveLength(6)
      expect(await listSeasonStandings(database.db, '2027/28')).toEqual([])
    })

    it('gives the points a club lost to a deduction, 0 for the others', async () => {
      const [first, ...others] = madeUpTable(now)

      await database.db.insert(standings).values([{ ...first!, pointsDeducted: 6 }, ...others])

      const rows = await listSeasonStandings(database.db, '2026/27')

      expect(rows.map((row) => row.pointsDeducted)).toEqual([6, 0, 0, 0, 0, 0])
    })

    it('keeps a negative goal difference', async () => {
      await database.db.insert(standings).values(madeUpTable(now))

      const rows = await listSeasonStandings(database.db, '2026/27')

      expect(rows.at(-1)?.goalDifference).toBe(-2)
    })
  })

  describe('listClubStandings and listStandingsSeasons', () => {
    const season = (date: string, positionOfUs: number, pointsDeducted = 0) =>
      madeUpTable(new Date(date)).map((row, index) => ({
        ...row,
        club: positionOfUs === index + 1 ? 'sc Heerenveen' : `Club ${index + 1}`,
        pointsDeducted: positionOfUs === index + 1 ? pointsDeducted : 0,
        position: index + 1,
      }))

    it('gives the row of one club in every season, the oldest first, and no other club', async () => {
      await database.db.insert(standings).values(season('2026-10-25T12:00:00Z', 1))
      await database.db.insert(standings).values(season('2024-10-25T12:00:00Z', 5, 2))

      const rows = await listClubStandings(database.db, 'sc Heerenveen')

      expect(rows.map((row) => [row.season, row.position])).toEqual([
        ['2024/25', 5],
        ['2026/27', 1],
      ])
      expect(rows[0]).toMatchObject({ pointsDeducted: 2 })
      expect(rows[0]!.played).toBe(madeUpTable(new Date('2024-10-25T12:00:00Z'))[4]!.played)
      // The wins and the goals scored come with it, for the card Mijlpalen.
      expect(rows[0]).toMatchObject({
        goalsFor: madeUpTable(new Date('2024-10-25T12:00:00Z'))[4]!.goalsFor,
        won: madeUpTable(new Date('2024-10-25T12:00:00Z'))[4]!.won,
      })
      expect(await listClubStandings(database.db, 'Onbekend')).toEqual([])
    })

    it('gives the league of each table, the Eerste divisie for a season in it', async () => {
      await database.db.insert(standings).values(season('2026-10-25T12:00:00Z', 1))
      await database.db
        .insert(standings)
        .values(season('1991-10-25T12:00:00Z', 3).map((row) => ({ ...row, competition: 'Eerste divisie' as const })))

      const rows = await listClubStandings(database.db, 'sc Heerenveen')

      expect(rows.map((row) => [row.season, row.competition, row.position])).toEqual([
        ['1991/92', 'Eerste divisie', 3],
        ['2026/27', 'Eredivisie', 1],
      ])
    })

    it('gives the place of every club in every season, the oldest season first and from the top', async () => {
      await database.db.insert(standings).values(season('2026-10-25T12:00:00Z', 2))
      await database.db.insert(standings).values(season('2024-10-25T12:00:00Z', 1))

      const rows = await listStandingsPlaces(database.db)

      expect(rows).toHaveLength(12)
      expect(rows.slice(0, 2)).toEqual([
        { club: 'sc Heerenveen', competition: 'Eredivisie', position: 1, season: '2024/25' },
        { club: 'Club 2', competition: 'Eredivisie', position: 2, season: '2024/25' },
      ])
      expect(rows.at(-1)).toMatchObject({ position: 6, season: '2026/27' })
      expect(await listStandingsPlaces(database.db)).toEqual(rows)
    })

    it('gives every season that has a table once, the oldest first, also one without our club', async () => {
      await database.db.insert(standings).values(season('2026-10-25T12:00:00Z', 1))
      await database.db.insert(standings).values(season('2023-10-25T12:00:00Z', 0))

      expect(await listStandingsSeasons(database.db)).toEqual(['2023/24', '2026/27'])
    })
  })

  describe('listStandingsFigures and listClubSpellings', () => {
    it('gives the figures of every row of every season, the oldest first and from the top', async () => {
      const [first, ...others] = madeUpTable(now)

      await database.db.insert(standings).values([{ ...first!, pointsDeducted: 3 }, ...others])
      await database.db.insert(standings).values(madeUpTable(new Date('2024-10-25T12:00:00Z')))

      const rows = await listStandingsFigures(database.db)

      expect(rows).toHaveLength(12)
      expect(rows.map((row) => row.season)).toEqual([
        ...Array<string>(6).fill('2024/25'),
        ...Array<string>(6).fill('2026/27'),
      ])
      expect(rows[6]).toEqual({
        club: first!.club,
        competition: 'Eredivisie',
        drawn: first!.drawn,
        goalsAgainst: first!.goalsAgainst,
        goalsFor: first!.goalsFor,
        lost: first!.lost,
        played: first!.played,
        points: first!.points,
        pointsDeducted: 3,
        season: '2026/27',
        won: first!.won,
      })
    })

    it('gives every spelling of a club with its name of the list, the name itself included', async () => {
      await database.pool.query('DELETE FROM clubs')
      const [inserted] = await database.db.insert(clubs).values({ name: 'FC Verzonnen', slug: 'fc-verzonnen' })
      await database.db.insert(clubNames).values({ clubId: inserted.insertId, name: 'Verzonnen Boys' })

      expect(await listClubSpellings(database.db)).toEqual([
        { club: 'FC Verzonnen', spelling: 'FC Verzonnen' },
        { club: 'FC Verzonnen', spelling: 'Verzonnen Boys' },
      ])
    })
  })

  describe('listLeagueResults', () => {
    const result = (overrides: Partial<typeof leagueResults.$inferInsert>): typeof leagueResults.$inferInsert => ({
      awayClub: 'FC Twente',
      awayGoals: 0,
      homeClub: 'Ajax',
      homeGoals: 1,
      playedOn: '2026-10-18',
      round: 9,
      season: '2026/27',
      ...overrides,
    })

    beforeEach(async () => {
      await database.pool.query('DELETE FROM league_results')
    })

    it('gives the results of the season by day and round, and leaves out the other seasons', async () => {
      await database.db
        .insert(leagueResults)
        .values([
          result({ awayClub: 'PSV', homeClub: 'Feyenoord', playedOn: '2026-10-25', round: 10 }),
          result({ playedOn: '2026-10-18', round: 9 }),
          result({ playedOn: '2025-10-19', round: 9, season: '2025/26' }),
        ])

      const rows = await listLeagueResults(database.db, '2026/27')

      expect(rows).toEqual([
        { awayClub: 'FC Twente', awayGoals: 0, homeClub: 'Ajax', homeGoals: 1, playedOn: '2026-10-18', round: 9 },
        { awayClub: 'PSV', awayGoals: 0, homeClub: 'Feyenoord', homeGoals: 1, playedOn: '2026-10-25', round: 10 },
      ])
      expect(await listLeagueResults(database.db, '2027/28')).toEqual([])
    })
  })

  describe('listAllWikipediaPages', () => {
    it('gives the pages of every season, the newest season first, and leaves out the squad', async () => {
      await database.db.insert(wikipediaPages).values([
        ...madeUpWikipediaPages(now).reverse(),
        madeUpSquadPage(now),
        {
          kind: 'standings',
          readAt: new Date('2025-10-25T12:00:00Z'),
          season: '2025/26',
          title: 'Eredivisie 2025/26 (mannenvoetbal)',
          version: null,
        },
      ])

      const rows = await listAllWikipediaPages(database.db)

      expect(rows.map((page) => `${page.season} ${page.kind}`)).toEqual([
        '2026/27 standings',
        '2026/27 programme',
        '2026/27 cup',
        '2026/27 playoffs',
        '2025/26 standings',
      ])
      expect(rows[4]).toEqual({
        kind: 'standings',
        language: 'nl',
        readAt: new Date('2025-10-25T12:00:00Z'),
        season: '2025/26',
        title: 'Eredivisie 2025/26 (mannenvoetbal)',
      })
    })

    it('gives nothing while no page was read', async () => {
      expect(await listAllWikipediaPages(database.db)).toEqual([])
    })
  })

  describe('listAllSquadPages', () => {
    it('gives the pages of every squad, the newest season first, and no page of the matches', async () => {
      await database.db
        .insert(wikipediaPages)
        .values([
          ...madeUpWikipediaPages(now),
          { ...madeUpSquadPage(now), season: '2025/26', title: 'Selectie 2025/26' },
          madeUpSquadPage(now),
        ])

      expect((await listAllSquadPages(database.db)).map((page) => page.season)).toEqual(['2026/27', '2025/26'])
    })
  })

  describe('listWikipediaPages', () => {
    it('gives the pages of the season, the standings first, with the moment they were read', async () => {
      await database.db.insert(wikipediaPages).values(madeUpWikipediaPages(now).reverse())
      await database.db.insert(wikipediaPages).values({
        kind: 'standings',
        readAt: new Date('2025-10-25T12:00:00Z'),
        season: '2025/26',
        title: 'Eredivisie 2025/26 (mannenvoetbal)',
        version: null,
      })

      const rows = await listWikipediaPages(database.db, '2026/27')

      expect(rows).toEqual([
        { kind: 'standings', language: 'nl', readAt: now, title: 'Eredivisie 2026/27 (mannenvoetbal)' },
        { kind: 'programme', language: 'nl', readAt: now, title: 'Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden' },
        { kind: 'cup', language: 'nl', readAt: now, title: 'KNVB Beker 2026/27 (mannen)' },
        { kind: 'playoffs', language: 'nl', readAt: now, title: 'Play-offs Nederlands voetbal 2027' },
      ])
    })

    it('leaves out the page of the squad', async () => {
      await database.db.insert(wikipediaPages).values([...madeUpWikipediaPages(now), madeUpSquadPage(now)])

      expect((await listWikipediaPages(database.db, '2026/27')).map((page) => page.kind)).toEqual([
        'standings',
        'programme',
        'cup',
        'playoffs',
      ])
    })

    it('has the pages of the made-up matches once they are seeded', async () => {
      await seedMatches(database.db, now)

      expect((await listWikipediaPages(database.db, '2026/27')).map((page) => page.kind)).toEqual([
        'standings',
        'programme',
        'cup',
        'playoffs',
      ])
    })
  })
})
