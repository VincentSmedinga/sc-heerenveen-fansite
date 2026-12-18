import type { TestDatabase } from '@fansite/db/test-database'

import { feeds, importResults, importRuns, items, sources } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestServer } from './test-server.ts'
import type { MadeUpApi } from './test-youtube.ts'

import { importFeeds } from './import-feeds.ts'
import { startRun } from './run-log.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'
import { madeUpApi, madeUpKey, madeUpVideos, playlistPath, videoId } from './test-youtube.ts'

const hour = 60 * 60 * 1000
const start = new Date('2026-10-26T12:00:00Z')

let database: TestDatabase
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM sources')
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/** Starts the made-up API: every path and query is given to the handler. */
async function serve(api: MadeUpApi) {
  const handler = madeUpApi(api)
  const server = await startServer(new Proxy({}, { get: () => handler }))

  servers.push(server)

  return server
}

const newApi = (count: number): MadeUpApi => ({ pageSize: 50, videos: madeUpVideos(count) })

/** Puts the Sportcast in the register, with the feed on this server. */
async function addSportcast(server: TestServer) {
  const [source] = await database.db
    .insert(sources)
    .values({ domain: 'www.youtube.com', kind: 'podcast', name: 'Sportcast (Omrop Fryslân)' })
    .$returningId()

  await database.db.insert(feeds).values({ sourceId: source?.id ?? 0, url: `${server.origin}${playlistPath}` })

  return source?.id ?? 0
}

/** Runs the import of the feeds at `now`, with the made-up key unless `env` says otherwise. */
async function run(server: TestServer, now: Date, env: Record<string, string> = { YOUTUBE_API_KEY: madeUpKey }) {
  const lines: string[] = []
  const runId = await startRun(database.db, now)
  const reports = await importFeeds(database.db, fetcherFor([server]), {
    clock: () => now,
    runId,
    write: (line) => lines.push(line),
    youtubeEnv: env,
  })

  return { lines, reports }
}

const stored = () => database.db.select().from(items).orderBy(asc(items.publishedAt))

const asked = (server: TestServer, path: string) =>
  server.requests.filter((request) => request.url?.startsWith(path)).length

describe('the Sportcast, read with the YouTube Data API', () => {
  it('stores an episode with the video id as key, the title, the address on YouTube, the time and the duration', async () => {
    const server = await serve(newApi(3))
    const sourceId = await addSportcast(server)

    const { reports } = await run(server, start)

    expect(reports).toMatchObject([{ added: 3, kind: 'imported', skipped: [], unchanged: 0, updated: 0 }])
    expect(await stored()).toMatchObject([
      {
        durationSeconds: 3543,
        key: videoId(3),
        publishedAt: new Date('2026-10-05T00:00:00Z'),
        sourceId,
        title: 'Sportcast aflevering 1',
        url: `https://www.youtube.com/watch?v=${videoId(3)}`,
      },
      { key: videoId(2) },
      { key: videoId(1), title: 'Sportcast aflevering 3' },
    ])
  })

  it('leaves out a video that is private or deleted', async () => {
    const api = newApi(4)

    api.videos[1] = { id: videoId(2), privacy: 'private' }
    api.videos[2] = { id: videoId(3), privacy: 'deleted' }

    const server = await serve(api)

    await addSportcast(server)

    const { reports } = await run(server, start)

    expect(reports).toMatchObject([
      {
        added: 2,
        kind: 'imported',
        skipped: [
          { position: 2, reason: 'the video is private or deleted' },
          { position: 3, reason: 'the video is private or deleted' },
        ],
      },
    ])
    expect((await stored()).map((item) => item.key).toSorted()).toEqual([videoId(1), videoId(4)])
  })

  it('sends the key in the header x-goog-api-key, and in no address', async () => {
    const server = await serve(newApi(3))

    await addSportcast(server)
    await run(server, start)

    const api = server.requests.filter((request) => request.url !== '/robots.txt')

    expect(api).toHaveLength(2)
    for (const request of api) {
      expect(request.headers['x-goog-api-key']).toBe(madeUpKey)
      expect(request.url).not.toContain(madeUpKey)
      expect(request.url).not.toContain('key=')
    }
  })

  it('writes the key nowhere: not in the log, a message, the reports or the database', async () => {
    const api = newApi(3)
    const server = await serve(api)

    await addSportcast(server)

    const good = await run(server, start)

    api.failWith = 403

    const refused = await run(server, new Date(start.getTime() + hour))
    const everything = JSON.stringify([
      good,
      refused,
      await database.db.select().from(feeds),
      await database.db.select().from(importResults),
      await database.db.select().from(importRuns),
      await stored(),
    ])

    expect(refused.reports).toMatchObject([{ kind: 'error', message: expect.stringContaining('403') as string }])
    expect(everything).not.toContain(madeUpKey)
    expect(everything).not.toContain('MADE-UP-KEY')
  })

  it('skips the source without a key, with the reason in the log, and reads the other sources', async () => {
    const server = await serve(newApi(3))

    await addSportcast(server)

    const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>Krant</title><item><title>Een kop</title><link>https://krant.test/een</link><guid>een</guid><pubDate>Mon, 26 Oct 2026 10:00:00 GMT</pubDate></item></channel></rss>`
    const krant = await startServer({ '/feed.xml': reply(200, rss, { 'Content-Type': 'application/rss+xml' }) })

    servers.push(krant)

    const [otherSource] = await database.db
      .insert(sources)
      .values({ domain: 'krant.test', kind: 'news', name: 'Krant' })
      .$returningId()

    await database.db.insert(feeds).values({ sourceId: otherSource?.id ?? 0, url: `${krant.origin}/feed.xml` })

    const lines: string[] = []
    const runId = await startRun(database.db, start)
    const reports = await importFeeds(database.db, fetcherFor(servers), {
      clock: () => start,
      runId,
      write: (line) => lines.push(line),
      youtubeEnv: {},
    })

    expect(reports).toHaveLength(2)
    expect(reports[0]).toMatchObject({
      kind: 'error',
      message: 'YOUTUBE_API_KEY is not set, so the YouTube Data API is not read',
      notConfigured: true,
    })
    expect(reports[1]).toMatchObject({ added: 1, kind: 'imported' })
    expect(server.requests).toHaveLength(0)
    expect((await stored()).map((item) => item.title)).toEqual(['Een kop'])

    const results = await database.db.select().from(importResults).where(eq(importResults.runId, runId))

    expect(results.map((result) => result.reason)).toContain(
      'YOUTUBE_API_KEY is not set, so the YouTube Data API is not read',
    )
  })

  it('is no failure when there is no key: no failures in a row, and the error is told in the health', async () => {
    const server = await serve(newApi(3))

    await addSportcast(server)
    await run(server, start, {})
    await run(server, new Date(start.getTime() + hour), {})
    await run(server, new Date(start.getTime() + 2 * hour), {})
    await run(server, new Date(start.getTime() + 3 * hour), {})

    const [feed] = await database.db.select().from(feeds)

    expect(feed).toMatchObject({ failuresInARow: 0, retryAt: null })
    expect(feed?.lastError).toContain('YOUTUBE_API_KEY is not set')
  })

  it('reports a key that is no key without quoting it', async () => {
    const server = await serve(newApi(3))

    await addSportcast(server)

    const { reports } = await run(server, start, { YOUTUBE_API_KEY: 'a key with spaces' })

    expect(reports).toMatchObject([{ kind: 'error', notConfigured: true }])
    expect(JSON.stringify(reports)).not.toContain('with spaces')
    expect(server.requests).toHaveLength(0)
  })
})

describe('the rounds', () => {
  it('reads the whole playlist the first time, page after page', async () => {
    const server = await serve(newApi(120))

    await addSportcast(server)

    const { reports } = await run(server, start)

    expect(reports).toMatchObject([{ added: 120, kind: 'imported' }])
    // Three pages of the playlist and three requests for the facts: six points of the quota.
    expect(asked(server, '/youtube/v3/playlistItems')).toBe(3)
    expect(asked(server, '/youtube/v3/videos')).toBe(3)
  })

  it('reads only the newest 50 in the runs after it, and stores what is new', async () => {
    const api = newApi(120)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)
    server.requests.length = 0
    api.videos.unshift({
      duration: 'PT30M',
      id: videoId(121),
      publishedAt: '2026-10-26T08:00:00Z',
      title: 'Sportcast aflevering 121',
    })

    const { reports } = await run(server, new Date(start.getTime() + hour))

    expect(reports).toMatchObject([{ added: 1, kind: 'imported', unchanged: 49, updated: 0 }])
    expect(asked(server, '/youtube/v3/playlistItems')).toBe(1)
    expect(asked(server, '/youtube/v3/videos')).toBe(1)
    expect(await stored()).toHaveLength(121)
    expect((await stored()).at(-1)).toMatchObject({ durationSeconds: 1800, title: 'Sportcast aflevering 121' })
  })

  it('stores a changed title and a changed duration', async () => {
    const api = newApi(3)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)
    api.videos[0] = { ...api.videos[0], duration: 'PT1H1M1S', id: videoId(1), title: 'Een nieuwe titel' }

    const { reports } = await run(server, new Date(start.getTime() + hour))

    expect(reports).toMatchObject([{ added: 0, kind: 'imported', unchanged: 2, updated: 1 }])
    expect((await stored()).at(-1)).toMatchObject({ durationSeconds: 3661, title: 'Een nieuwe titel' })
  })

  it('reads the whole playlist again after a day, refreshes what is old and removes what the playlist no longer has', async () => {
    const api = newApi(120)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)
    server.requests.length = 0
    // Number 100 is far down the playlist: only a whole round sees it change.
    api.videos[99] = { ...api.videos[99], duration: 'PT10M', id: videoId(100), title: 'Een oude titel, nu anders' }
    // Number 110 is made private, number 111 is deleted and number 120 is taken out.
    api.videos[109] = { id: videoId(110), privacy: 'private' }
    api.videos[110] = { id: videoId(111), privacy: 'deleted' }
    api.videos.splice(119, 1)

    const early = await run(server, new Date(start.getTime() + 23 * hour))

    expect(early.reports).toMatchObject([{ added: 0, kind: 'imported', updated: 0 }])
    expect(await stored()).toHaveLength(120)

    const { reports } = await run(server, new Date(start.getTime() + 25 * hour))

    expect(reports).toMatchObject([{ added: 0, kind: 'imported', updated: 1 }])

    const keys = (await stored()).map((item) => item.key)

    expect(keys).toHaveLength(117)
    expect(keys).not.toContain(videoId(110))
    expect(keys).not.toContain(videoId(111))
    expect(keys).not.toContain(videoId(120))
    expect((await stored()).find((item) => item.key === videoId(100))).toMatchObject({
      durationSeconds: 600,
      title: 'Een oude titel, nu anders',
    })
  })

  it('makes the next whole round a day after the last one, not after the last run', async () => {
    const api = newApi(120)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)
    await run(server, new Date(start.getTime() + 12 * hour))
    server.requests.length = 0
    await run(server, new Date(start.getTime() + 25 * hour))

    expect(asked(server, '/youtube/v3/playlistItems')).toBe(3)
  })
})

describe('a failure of the API', () => {
  it.each([403, 429, 500])(
    'keeps what we have after the answer %i, and the source gets the usual error',
    async (status) => {
      const api = newApi(3)
      const server = await serve(api)

      await addSportcast(server)
      await run(server, start)
      api.failWith = status

      const { reports } = await run(server, new Date(start.getTime() + hour))

      expect(reports[0]?.kind).toMatch(/^(error|wait)$/)
      expect(await stored()).toHaveLength(3)
    },
  )

  it('counts the failure in the health of the feed', async () => {
    const api = newApi(3)
    const server = await serve(api)
    const sourceId = await addSportcast(server)

    api.failWith = 403

    const { reports } = await run(server, start)
    const [feed] = await database.db.select().from(feeds).where(eq(feeds.sourceId, sourceId))

    expect(reports).toMatchObject([{ kind: 'error' }])
    expect(feed).toMatchObject({ failuresInARow: 1 })
  })

  it('stores nothing when a later page fails: half a playlist would look like removed videos', async () => {
    const api = newApi(120)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)

    const handler = madeUpApi(api)
    const failing = await startServer(
      new Proxy(
        {},
        {
          get: () => (request: Parameters<typeof handler>[0], response: Parameters<typeof handler>[1]) => {
            if (request.url?.includes('pageToken=50')) {
              response.writeHead(500)
              response.end()
            } else {
              handler(request, response)
            }
          },
        },
      ),
    )

    servers.push(failing)
    await database.pool.query('UPDATE feeds SET url = ?', [`${failing.origin}${playlistPath}`])

    const { reports } = await run(failing, new Date(start.getTime() + 25 * hour))

    expect(reports).toMatchObject([{ kind: 'error' }])
    expect(await stored()).toHaveLength(120)
  })

  it('keeps what we have when the whole playlist comes back empty', async () => {
    const api = newApi(3)
    const server = await serve(api)

    await addSportcast(server)
    await run(server, start)
    api.videos = []

    const { reports } = await run(server, new Date(start.getTime() + 25 * hour))

    expect(reports).toMatchObject([{ kind: 'error' }])
    expect(await stored()).toHaveLength(3)
  })
})
