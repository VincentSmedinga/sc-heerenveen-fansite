import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  matchAppearances,
  matchEdits,
  matches,
  matchPenaltyMisses,
  matchReports,
  persons,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Handler, TestServer } from './test-server.ts'

import { importMatches } from './import-matches.ts'
import { pageTitles, pageUrl } from './read-wikipedia.ts'
import { articleRoutes } from './test-articles.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

// What the match import does with the missed penalties of Wikipedia (#408). The pages of
// Wikipedia are served from this computer; the tests never ask the real site.

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Wed, 21 Oct 2026 14:40:44 GMT' }

const original = {
  cup: fixture('wikipedia-cup.wiki'),
  programme: fixture('wikipedia-programme.wiki'),
  standings: fixture('wikipedia-standings.wiki'),
}

const hours = (count: number) => count * 60 * 60 * 1000

/** Sunday 25 October 2026, after the table was updated for the 10th round. */
const first = new Date('2026-10-25T12:00:00Z')

const later = (count: number) => new Date(first.getTime() + hours(count))

/** Round 1: sc Heerenveen - FC Twente 1-0, with a goal of Oyen in minute 52. */
const roundOne = 'Speelronde 1'

/**
 * The programme with a missed penalty of ours and one of FC Twente in round 1, as the season
 * pages write them: `{{Penmis|gepakt|88}}` and `{{Penmis|naast|14}}`.
 */
const withMisses = () => fixture('wikipedia-programme-penalty-misses.wiki')

let database: TestDatabase
let adminId: number
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of [
    'match_changes',
    'matches',
    'persons',
    'club_names',
    'clubs',
    'players',
    'league_results',
    'standings',
    'wikipedia_pages',
    'match_imports',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

type Pages = typeof original

/** Serves the pages as Wikipedia does, from `current`, which a test can change between runs. */
async function serve() {
  const current: Pages = { ...original }
  const routes: Record<string, Handler> = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }

  for (const kind of ['cup', 'playoffs', 'programme', 'standings'] as const) {
    routes[pageUrl('', pageTitles('2026/27')[kind])] = (_request, response) => {
      const text = kind === 'playoffs' ? undefined : current[kind]

      response.writeHead(text === undefined ? 404 : 200, wiki)
      response.end(text ?? 'Niet gevonden')
    }
  }

  const server = await startServer({ ...articleRoutes(Object.values(original)), ...routes })

  servers.push(server)

  return { pages: current, server }
}

const importAt = (server: TestServer, at: Date) =>
  importMatches(database.db, fetcherFor([server]), { clock: () => at, origin: server.origin })

const matchId = async (round: string) =>
  (await database.db.select().from(matches).where(eq(matches.round, round)))[0]?.id ?? 0

const misses = () => database.db.select().from(matchPenaltyMisses).orderBy(asc(matchPenaltyMisses.id))

/** What a row says of the miss, without the number of the row and the moment it was made. */
const shown = (rows: Awaited<ReturnType<typeof misses>>) =>
  rows.map((row) => [row.ours, row.name, row.wikipediaPage, row.minute, row.reason])

describe('the missed penalties of a played match', () => {
  it('stores each one with its side, name, page, minute and reason, and leaves them out of the goals', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)

    const id = await matchId(roundOne)

    expect(shown(await misses())).toEqual([
      [false, 'Tegen', 'Ruud Tegen', 14, 'naast'],
      [true, 'Test Nemer', 'Test Nemer', 88, 'gepakt'],
    ])
    expect((await misses()).map((miss) => miss.matchId)).toEqual([id, id])
    expect((await misses()).map((miss) => miss.createdAt)).toEqual([first, first])
    expect(await database.db.query.matchGoals.findMany({ where: (goal, { eq }) => eq(goal.matchId, id) })).toHaveLength(
      1,
    )
  })

  it('stores no person: the step that links the goals gives it', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)

    expect((await misses()).map((miss) => miss.personId)).toEqual([null, null])
  })

  it('leaves the rows as they are when the page says the same, so a person they got stays', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)

    const [person] = await database.db.insert(persons).values({ wikipediaPage: 'Test Nemer' }).$returningId()
    const before = await misses()

    await database.db
      .update(matchPenaltyMisses)
      .set({ personId: person?.id ?? 0 })
      .where(eq(matchPenaltyMisses.wikipediaPage, 'Test Nemer'))
    await importAt(server, later(2))

    const after = await misses()

    expect(after.map((miss) => miss.id)).toEqual(before.map((miss) => miss.id))
    expect(after.map((miss) => miss.personId)).toEqual([null, person?.id])
    expect(after.map((miss) => miss.createdAt)).toEqual([first, first])
  })

  it('replaces the rows of a match by what the page says now, and removes them when it names none', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)
    pages.programme = pages.programme.replace('{{Penmis|gepakt|88}}', '{{Penmis||89}}')
    await importAt(server, later(2))

    expect(shown(await misses())).toEqual([
      [false, 'Tegen', 'Ruud Tegen', 14, 'naast'],
      [true, 'Test Nemer', 'Test Nemer', 89, null],
    ])

    pages.programme = original.programme
    await importAt(server, later(4))

    expect(await misses()).toEqual([])
  })

  it('takes the rows of a match away with the match', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)
    await database.db.delete(matches).where(eq(matches.id, await matchId(roundOne)))

    expect(await misses()).toEqual([])
  })
})

/** The match gets a report with a player, as the editors save one. */
async function addReport(id: number) {
  await database.db.insert(matchReports).values({ matchId: id, savedBy: adminId, status: 'klaar' })
  await database.db
    .insert(matchAppearances)
    .values({ matchId: id, ours: true, place: 1, shirtNumber: 9, sourceName: 'Oyen', starter: true })
}

describe('the missed penalties of a match with a report', () => {
  const addOpponent = (id: number) =>
    database.db
      .insert(matchAppearances)
      .values({ matchId: id, ours: false, place: 1, sourceName: 'Tegenstander', starter: true })

  it('gets none, and a row it had goes', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)
    expect(await misses()).toHaveLength(2)

    const id = await matchId(roundOne)

    await addReport(id)
    await addOpponent(id)
    await importAt(server, later(2))

    expect(await misses()).toEqual([])
  })

  it('keeps the rows of the opponent beside a report without players of them (#2209)', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)
    const before = await misses()
    const id = await matchId(roundOne)

    await addReport(id)
    await importAt(server, later(1))

    const theirs = before.filter((row) => row.matchId === id && !row.ours)

    expect(theirs.length).toBeGreaterThan(0)
    expect((await misses()).filter((row) => row.matchId === id)).toEqual(theirs)
  })

  it('does not get them when the report was there before the first read of the page', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    const id = await matchId(roundOne)

    await addReport(id)
    await addOpponent(id)
    pages.programme = withMisses()
    await importAt(server, later(2))
    await importAt(server, later(3))

    expect(await misses()).toEqual([])
  })
})

describe('the missed penalties of a match whose goals the editors changed', () => {
  async function markGoalsEdited(id: number) {
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: first,
      editedBy: adminId,
      goalsEdited: true,
      matchId: id,
    })
  }

  it('keeps its rows as they are', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)

    const before = await misses()

    await markGoalsEdited(await matchId(roundOne))
    pages.programme = original.programme
    await importAt(server, later(2))

    expect(await misses()).toEqual(before)
  })

  it('gets none that the page names later', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await markGoalsEdited(await matchId(roundOne))
    pages.programme = withMisses()
    await importAt(server, later(2))

    expect(await misses()).toEqual([])
  })
})

describe('the missed penalties of a match whose scorers cannot be read', () => {
  it('keeps its rows: the page is not read, so it says nothing', async () => {
    const { pages, server } = await serve()

    pages.programme = withMisses()
    await importAt(server, first)

    const before = await misses()

    pages.programme = pages.programme.replace('[[Test Nemer]]{{Penmis|gepakt|88}}', '[[Test Nemer]] {{Onbekend|1}}')
    await importAt(server, later(2))

    expect(await misses()).toEqual(before)
  })
})
