import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { decideChange } from '@fansite/db/match-changes'
import { sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import { contentsToken, readMatchContents } from '@fansite/db/match-contents'
import {
  auditLog,
  clubNames,
  clubs,
  feeds,
  items,
  leagueResults,
  matchAnnouncements,
  matchChanges,
  matches,
  matchGoals,
  matchImports,
  matchPenaltyMisses,
  matchQuotes,
  matchRecords,
  personPages,
  persons,
  personSpellings,
  playerListTitles,
  players,
  predictions,
  sources,
  squadCompleteness,
  squadImports,
  stadiums,
  standings,
  supporters,
  supporterStories,
  wikipediaPages,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { and, asc, eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { LinkedGoal } from './import-matches.ts'
import type { Handler, TestServer } from './test-server.ts'

import { describeWaitingChange } from './import-changes.ts'
import { runImport } from './import-feeds.ts'
import {
  cancelledOf,
  formatMatchImportReport,
  importMatches,
  importPastSeason,
  repairKnownClubs,
  unlinkedWarning,
} from './import-matches.ts'
import { acceptChanges, rejectChanges } from './match-changes.ts'
import { pageCandidates, pageTitles, pageUrl, readLeague } from './read-wikipedia.ts'
import { showStatus } from './status.ts'
import { articleRoutes } from './test-articles.ts'
import { fetcherFor, reply, startServer, writeWithoutCoverage } from './test-server.ts'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Wed, 21 Oct 2026 14:40:44 GMT' }

/** Sunday 25 October 2026, after the table was updated for the 10th round. */
const first = new Date('2026-10-25T12:00:00Z')

const hours = (count: number) => count * 60 * 60 * 1000

type Pages = { cup: string; programme: string; standings: string }

/**
 * The page of the play-offs is not always there, and it is served as a text, as a status
 * Wikipedia answers with (500, say), or as nothing: 404, the answer for a page that does not
 * exist.
 */
type ServedPages = Pages & { playoffs: null | number | string }

const original: Pages = {
  cup: fixture('wikipedia-cup.wiki'),
  programme: fixture('wikipedia-programme.wiki'),
  standings: fixture('wikipedia-standings.wiki'),
}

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
  for (const table of [
    'match_announcements',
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
    'squad_imports',
    'squad_completeness',
    'sources',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/** Runs the match import at this moment against this server. */
function importAt(server: TestServer, at: Date) {
  return importMatches(database.db, fetcherFor([server]), { clock: () => at, origin: server.origin })
}

/**
 * The requests for the pages of the season so far; the robots.txt and the articles of the clubs
 * are not counted.
 */
function pageRequests(server: TestServer) {
  const seasonPages = new Set(
    ['2026/27', '2027/28'].flatMap((season) => Object.values(pageTitles(season)).map((title) => pageUrl('', title))),
  )

  return server.paths().filter((path) => path !== undefined && seasonPages.has(path))
}

/** A page of the season, served the way Wikipedia serves the raw text. */
function route(season: string, kind: keyof ServedPages, handler: Handler) {
  const path = pageUrl('', pageTitles(season)[kind])

  return { [path]: handler }
}

/**
 * Starts a web server on this computer that serves the three pages of the seasons as Wikipedia
 * does, from `pages`, which a test can change between runs. The tests ask no real site.
 */
async function serve(
  pages: { [Kind in keyof ServedPages]?: null | ServedPages[Kind] } = {},
  { robots = '', routes: extra = {} }: { robots?: string; routes?: Record<string, Handler> } = {},
) {
  const current = { ...original, playoffs: null, ...pages } as ServedPages
  const routes: Record<string, Handler> = { '/robots.txt': reply(200, robots, { 'Content-Type': 'text/plain' }) }

  for (const season of ['2026/27', '2027/28']) {
    for (const kind of ['cup', 'playoffs', 'programme', 'standings'] as const) {
      Object.assign(
        routes,
        route(season, kind, (_request, response) => {
          const served: null | number | string = current[kind]
          const text = typeof served === 'string' ? served : null

          response.writeHead(text === null ? (typeof served === 'number' ? served : 404) : 200, wiki)
          response.end(text ?? 'Niet gevonden')
        }),
      )
    }
  }

  const texts = [current.cup, current.programme, current.standings, current.playoffs].filter(
    (text): text is string => typeof text === 'string',
  )
  const server = await startServer({ ...articleRoutes(texts, { titles: ['Test Speler'] }), ...routes, ...extra })

  servers.push(server)

  return { pages: current, server }
}

/** Everything the import writes, to see that a failing run changed none of it. */
async function snapshot() {
  return {
    leagueResults: await database.db
      .select()
      .from(leagueResults)
      .orderBy(asc(leagueResults.season), asc(leagueResults.homeClub), asc(leagueResults.awayClub)),
    matches: await database.db.select().from(matches).orderBy(asc(matches.id)),
    pages: await database.db.select().from(wikipediaPages).orderBy(asc(wikipediaPages.title)),
    standings: await database.db.select().from(standings).orderBy(asc(standings.season), asc(standings.position)),
  }
}

/** The text of a page with the scorers of these surnames named without a link to a page. */
function withoutLinks(text: string, surnames: string[]): string {
  return surnames.reduce(
    (result, surname) => result.replaceAll(new RegExp(`\\[\\[[^\\]|]+\\|${surname}\\]\\]`, 'gu'), surname),
    text,
  )
}

const goalsCup = fixture('wikipedia-cup-goals.wiki')

/** The scorers of the match of a round, in the order they are shown. */
const scorersOf = async (round: string) =>
  (
    await database.db
      .select({ goal: matchGoals })
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(eq(matches.round, round))
      .orderBy(asc(matchGoals.id))
  ).map(({ goal }) => [goal.minute, goal.stoppageMinutes, goal.sourceName, goal.ours, goal.ownGoal, goal.penalty])

const health = async () => (await database.db.select().from(matchImports))[0]

const season = '2026/27'

describe('the first import, into an empty database', () => {
  it('stores the programme, the results, the cup tie and the table, and the pages it read', async () => {
    const { server } = await serve()

    const report = await importAt(server, first)

    expect(report).toEqual({
      clubs: expect.any(Array),
      kind: 'imported',
      matches: { added: 35, held: 0, removed: 0, unchanged: 0, updated: 0 },
      persons: expect.any(Array),
      results: expect.objectContaining({ removed: 0 }),
      season,
      standings: 18,
      validOn: '2026-10-24',
      warnings: [],
    })
    expect(formatMatchImportReport(report).split('\n')[0]).toBe(
      'Matches 2026/27: 35 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-10-24',
    )

    const stored = await database.db.select().from(matches).orderBy(asc(matches.matchDate))

    expect(stored).toHaveLength(35)
    expect(stored.filter((match) => match.competition === 'Eredivisie')).toHaveLength(34)
    expect(stored.filter((match) => match.competition === 'Eredivisie' && match.home)).toHaveLength(17)
    expect(stored.every((match) => match.season === season)).toBe(true)

    expect((await database.db.select().from(standings)).map((row) => row.validOn)).toEqual(Array(18).fill('2026-10-24'))
    expect(await database.db.select().from(wikipediaPages).orderBy(asc(wikipediaPages.kind))).toEqual([
      {
        kind: 'standings',
        language: 'nl',
        readAt: first,
        season,
        title: 'Eredivisie 2026/27 (mannenvoetbal)',
        version: wiki['Last-Modified'],
      },
      {
        kind: 'programme',
        language: 'nl',
        readAt: first,
        season,
        title: 'Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden',
        version: wiki['Last-Modified'],
      },
      {
        kind: 'cup',
        language: 'nl',
        readAt: first,
        season,
        title: 'KNVB Beker 2026/27 (mannen)',
        version: wiki['Last-Modified'],
      },
    ])
  })

  it('keeps a played match, a match with a time, one without a time, a postponed one and a cup tie as they are', async () => {
    const programme = original.programme.replace(/(\|team2 = \[\[Feyenoord\]\]\n)/u, '$1')
    // The match against Feyenoord at home, called off.
    const postponed = programme.replace(
      /(\|date = 8 november 2026\n\|time = )12:15 uur(\n\|team1 = \[\[sc Heerenveen\]\]\n\|score = ) – /u,
      '$1$2Uitgesteld',
    )
    const { server } = await serve({ programme: postponed })

    await importAt(server, first)

    const stored = (status: string) =>
      database.db
        .select()
        .from(matches)
        .where(eq(matches.status, status as 'played'))
        .orderBy(asc(matches.matchDate))

    expect((await stored('played'))[0]).toMatchObject({
      competition: 'Eredivisie',
      dateText: null,
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-08-09T14:45:00Z'),
      opponent: 'FC Twente',
      resultSetAt: first,
      round: 'Speelronde 1',
      stadium: 'Abe Lenstra Stadion',
    })
    expect(await stored('played')).toHaveLength(10)

    const scheduled = await stored('scheduled')
    const withTime = scheduled.find((match) => match.round === 'Speelronde 11')
    const withoutTime = scheduled.find((match) => match.round === 'Speelronde 22')
    const tie = scheduled.find((match) => match.competition === 'KNVB Beker')

    expect(withTime).toMatchObject({
      dateText: null,
      goalsFor: null,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      resultSetAt: null,
    })
    expect(withoutTime).toMatchObject({ dateText: '12-14 februari 2027', kickoffAt: null, matchDate: '2027-02-12' })
    expect(tie).toMatchObject({
      home: false,
      kickoffAt: new Date('2026-10-28T20:00:00Z'),
      opponent: 'Excelsior Maassluis',
      round: 'Eerste ronde',
      stadium: 'Sportpark Dijkpolder',
    })
    expect(await stored('postponed')).toMatchObject([{ goalsFor: null, opponent: 'Feyenoord', round: 'Speelronde 12' }])
  })

  it('fetches only /wiki/<page>?action=raw, once for each page, with the user agent of the importer', async () => {
    const { server } = await serve()

    await importAt(server, first)

    expect(pageRequests(server)).toEqual([
      '/wiki/Eredivisie_2026/27_(mannenvoetbal)/Wedstrijden?action=raw',
      '/wiki/Eredivisie_2026/27_(mannenvoetbal)?action=raw',
      '/wiki/KNVB_Beker_2026/27_(mannen)?action=raw',
      '/wiki/Play-offs_Nederlands_voetbal_2027?action=raw',
    ])
    expect(server.requests.every((request) => request.url?.startsWith('/w/') === false)).toBe(true)
    expect(String(server.requests[0]?.headers['user-agent'])).toMatch(
      /^scHeerenveenFansite\/.+ \(\+https:\/\/github\.com\//u,
    )
  })

  it('records the health of the import', async () => {
    const { server } = await serve()

    await importAt(server, first)

    expect(await database.db.select().from(matchImports)).toEqual([
      {
        failuresInARow: 0,
        lastError: null,
        lastErrorAt: null,
        lastOutcome: 'imported',
        lastSuccessAt: first,
        lastWarning: null,
        lastWarningAt: null,
        retryAt: new Date(first.getTime() + 59 * 60 * 1000),
        season,
      },
    ])
  })
})

describe('reading again', () => {
  it('reads at most once an hour, and then finds nothing changed', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const requests = pageRequests(server).length
    const early = await importAt(server, new Date(first.getTime() + 30 * 60 * 1000))

    expect(early).toMatchObject({ kind: 'postponed', retryAt: new Date(first.getTime() + 59 * 60 * 1000) })
    expect(pageRequests(server)).toHaveLength(requests)

    const later = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(later).toMatchObject({ kind: 'imported', matches: { added: 0, removed: 0, unchanged: 35, updated: 0 } })
    expect(pageRequests(server)).toHaveLength(requests * 2)
    expect(await database.db.select().from(matches)).toHaveLength(35)
  })

  it('takes over a new kick-off, and holds a match that leaves the page', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    // The time of the match against N.E.C. changes, and the cup page forgets our tie.
    pages.programme = pages.programme.replace(
      '|time = 18:45 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
      '|time = 20:00 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
    )
    pages.cup = pages.cup.replace('[[sc Heerenveen]]', '[[FC Volendam]]')

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { added: 0, held: 1, removed: 0, unchanged: 33, updated: 1 },
    })
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 11'))).toMatchObject([
      { kickoffAt: new Date('2026-10-31T19:00:00Z') },
    ])
    expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toHaveLength(1)
  })

  it('takes over a new date for a postponed match', async () => {
    const postponed = original.programme.replace(
      /(\|date = 8 november 2026\n\|time = )12:15 uur(\n\|team1 = \[\[sc Heerenveen\]\]\n\|score = ) – /u,
      '$1$2Uitgesteld',
    )
    const { pages, server } = await serve({ programme: postponed })

    await importAt(server, first)
    pages.programme = original.programme.replace(
      '|date = 8 november 2026\n|time = 12:15 uur',
      '|date = 20 januari 2027\n|time = 20:00 uur',
    )
    await importAt(server, new Date(first.getTime() + hours(1)))

    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 12'))).toMatchObject([
      { kickoffAt: new Date('2027-01-20T19:00:00Z'), status: 'scheduled' },
    ])
  })
})

describe('a match of the old fansite', () => {
  it('stays as it is, also when Wikipedia has the match on the same key or lacks it', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    // Speelronde 11 is now a match of the old fansite, with its own time and stadium, and
    // Speelronde 99 is one the page of Wikipedia does not have at all.
    await database.db
      .update(matches)
      .set({ dataSource: 'oude-fansite', kickoffAt: null, stadium: 'Stadion Oud' })
      .where(eq(matches.round, 'Speelronde 11'))
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          dataSource: 'oude-fansite',
          home: true,
          matchDate: '1996-08-17',
          opponent: 'Testdorp FC',
          round: 'Speelronde 99',
          season,
          status: 'scheduled',
        },
      ]),
    )

    const before = await snapshot()

    // Wikipedia now says another time for the match against N.E.C.
    pages.programme = pages.programme.replace(
      '|time = 18:45 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
      '|time = 20:00 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
    )

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { added: 0, held: 0, removed: 0, unchanged: 35, updated: 0 },
      warnings: [expect.stringContaining('Eredivisie Speelronde 11 left out')],
    })
    expect((await snapshot()).matches).toEqual(before.matches)
  })
})

describe('a match the editors added (issue 970)', () => {
  it('is never changed or removed by the import of Wikipedia: on its key, on its day, or missing from the page', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    // Speelronde 11 is now a match of the editors under another round, on the same day, with
    // another referee; Speelronde 12 is one of theirs under the same key as Wikipedia has it;
    // and Finale is one that the page of Wikipedia does not have at all.
    await database.db
      .update(matches)
      .set({ dataSource: 'redactie', referee: 'Piet Fluit', round: 'Wedstrijd 11', sourceLine: 'Krant, 1 mei 2027' })
      .where(eq(matches.round, 'Speelronde 11'))
    await database.db
      .update(matches)
      .set({ dataSource: 'redactie', sourceLine: 'Krant, 2 mei 2027', stadium: 'Ergens' })
      .where(eq(matches.round, 'Speelronde 12'))
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          dataSource: 'redactie',
          home: true,
          matchDate: '2009-05-12',
          opponent: 'Testdorp FC',
          round: 'Finale',
          season,
          sourceLine: 'Krant, 12 mei 2009',
          status: 'scheduled',
        },
      ]),
    )

    const editorMatches = () =>
      database.db.select().from(matches).where(eq(matches.dataSource, 'redactie')).orderBy(asc(matches.id))
    const before = await editorMatches()

    // Wikipedia says something else about the matches around them, too.
    pages.programme = pages.programme.replaceAll('|referee =', '|referee = Bas Nijhuis')
    await importAt(server, new Date(first.getTime() + hours(1)))
    await importAt(server, new Date(first.getTime() + hours(2)))

    expect(before).toHaveLength(3)
    expect(await editorMatches()).toEqual(before)
  })
})

describe('a match of the centenary book', () => {
  it('is never changed by the import of Wikipedia, on its key or on its day, with one line', async () => {
    const { server } = await serve()

    await importAt(server, first)
    // As if a file of the book had two matches of the made-up season, one under another round.
    await database.db
      .update(matches)
      .set({ dataSource: 'jubileumboek', kickoffAt: null, referee: null, round: 'Wedstrijd 11' })
      .where(eq(matches.round, 'Speelronde 11'))
    await database.db
      .update(matches)
      .set({ dataSource: 'jubileumboek', referee: null })
      .where(eq(matches.round, 'Speelronde 12'))

    const bookMatches = () =>
      database.db.select().from(matches).where(eq(matches.dataSource, 'jubileumboek')).orderBy(asc(matches.id))
    const before = await bookMatches()
    const count = (await database.db.select().from(matches)).length
    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(before).toHaveLength(2)
    expect(await bookMatches()).toEqual(before)
    expect(await database.db.select().from(matches)).toHaveLength(count)
    expect(report).toMatchObject({
      warnings: expect.arrayContaining([
        expect.stringMatching(/Speelronde 11 .*left out: this match comes from the centenary book/u),
        expect.stringContaining('Speelronde 12 left out: the match is already there from the centenary book'),
      ]),
    })
  })

  it('is not added again when the book has another day and another round than the page', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await database.db
      .update(matches)
      .set({ dataSource: 'jubileumboek', kickoffAt: null, matchDate: '2009-01-01', round: 'Wedstrijd 11' })
      .where(eq(matches.round, 'Speelronde 11'))

    const everything = async () => [
      await database.db.select().from(matches).orderBy(asc(matches.id)),
      await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id)),
      await database.db.select().from(matchPenaltyMisses).orderBy(asc(matchPenaltyMisses.id)),
      await database.db.select().from(matchRecords).orderBy(asc(matchRecords.matchId)),
    ]
    const [match] = await database.db.select().from(matches).where(eq(matches.round, 'Wedstrijd 11'))

    // What the book gave this match beside its row.
    await database.db.delete(matchGoals).where(eq(matchGoals.matchId, match!.id))
    await database.db.insert(matchGoals).values({ matchId: match!.id, minute: 9, ours: true, sourceName: 'Boek' })
    await database.db.insert(matchRecords).values({ matchId: match!.id, source: 'boek', status: 'bezig' })
    await database.db
      .insert(matchPenaltyMisses)
      .values({ createdAt: first, matchId: match!.id, name: 'Boek', ours: true })

    const before = await everything()

    await importAt(server, new Date(first.getTime() + hours(1)))

    expect(await everything()).toEqual(before)
  })
})

describe('the same match from another source under another round', () => {
  it('is one row: Wikipedia fills what is empty and logs what differs', async () => {
    const { server } = await serve()

    await importAt(server, first)

    // The old fansite has this match as Wedstrijd 11, without a kick-off.
    await database.db
      .update(matches)
      .set({ dataSource: 'oude-fansite', kickoffAt: null, round: 'Wedstrijd 11' })
      .where(eq(matches.round, 'Speelronde 11'))
    // It has a linked stadium and a stadium text that no stadium has (#2226).
    const [{ insertId: stadiumId }] = await database.db.insert(stadiums).values({})

    await database.db
      .update(matches)
      .set({ stadium: 'Onbekend Veld', stadiumId })
      .where(eq(matches.round, 'Wedstrijd 11'))

    const count = (await database.db.select().from(matches)).length
    const report = await importAt(server, new Date(first.getTime() + hours(1)))
    const rows = await database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite'))

    expect((await database.db.select().from(matches)).length).toBe(count)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ round: 'Wedstrijd 11' })
    expect(rows[0]?.kickoffAt).not.toBeNull()
    expect(rows[0]).toMatchObject({ stadium: 'Onbekend Veld', stadiumId })
    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0 } })
  })
})

describe('a match of another source that Wikipedia has differently', () => {
  it('keeps the difference as a change that waits, once, without a warning, and leaves the match (#974)', async () => {
    const { server } = await serve()

    await importAt(server, first)

    // The old fansite has this match as Wedstrijd 11, with another referee.
    await database.db
      .update(matches)
      .set({ dataSource: 'oude-fansite', referee: 'Iemand Anders', round: 'Wedstrijd 11', stadium: 'Elders' })
      .where(eq(matches.round, 'Speelronde 11'))

    const waiting = () => database.db.select().from(matchChanges).where(eq(matchChanges.status, 'pending'))
    const report = await importAt(server, new Date(first.getTime() + hours(1)))
    const [match] = await database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite'))

    expect(report).toMatchObject({ kind: 'imported' })
    expect(formatMatchImportReport(report)).not.toContain('match difference:')
    expect(match).toMatchObject({ referee: 'Iemand Anders', stadium: 'Elders' })
    expect(await waiting()).toMatchObject([
      {
        matchId: match?.id,
        oldValue: expect.stringContaining('stadion Elders'),
        part: 'facts',
        reason: sourceDifferenceReasons.wikipedia,
        timesSeen: 1,
      },
    ])

    expect(describeWaitingChange((await waiting())[0]!, first).join('\n')).toMatch(
      /\n {2}now: .*stadion Elders.*\n {2}wikipedia: .*\n.*it waits until a person decides$/u,
    )

    // The next run sees the same difference, and seven days later nothing is taken over.
    await importAt(server, new Date(first.getTime() + hours(24 * 8)))
    expect(await waiting()).toMatchObject([{ timesSeen: 2 }])
    expect((await database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite')))[0]).toMatchObject({
      stadium: 'Elders',
    })
  })
})

describe('a part of a match of Wikipedia that the editors took over from another source', () => {
  it('stays as the editors decided at the next import, and the rest follows the page (#974)', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const [match] = await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 11'))

    // The old fansite named another referee and stadium, and an editor took them over.
    await database.db
      .update(matches)
      .set({ attendance: null, referee: 'Iemand Anders', stadium: 'Elders' })
      .where(eq(matches.id, match!.id))
    await database.db.insert(matchChanges).values({
      changed: 'gegevens',
      class: 'suspicious',
      competition: match!.competition,
      decidedAt: first,
      firstSeenAt: first,
      lastSeenAt: first,
      matchId: match!.id,
      newValue: 'de oude fansite',
      oldValue: 'Wikipedia',
      part: 'facts',
      reason: sourceDifferenceReasons['oude-fansite'],
      resolution: 'person',
      round: match!.round,
      season: match!.season,
      status: 'accepted',
    })

    await importAt(server, new Date(first.getTime() + hours(24 * 8)))

    expect((await database.db.select().from(matches).where(eq(matches.id, match!.id)))[0]).toMatchObject({
      goalsFor: match!.goalsFor,
      referee: 'Iemand Anders',
      stadium: 'Elders',
    })
    expect(await database.db.select().from(matchChanges).where(eq(matchChanges.status, 'pending'))).toEqual([])
  })
})

describe('a cup match of the old fansite on an empty cup page', () => {
  it('is no reason to refuse the cup page, which has no template, and stays as it is', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    // The only cup match is now one of the old fansite, so none came from the page.
    await database.db.update(matches).set({ dataSource: 'oude-fansite' }).where(eq(matches.competition, 'KNVB Beker'))
    pages.cup = pages.cup.replaceAll('Footballbox2', 'Wedstrijd')

    const before = await snapshot()
    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', warnings: [] })
    expect((await snapshot()).matches).toEqual(before.matches)
  })
})

describe('a cup match of ours in a table that is not read (#2562)', () => {
  const row = '{|\n|-\n| 23 september 2026\n| [[MVV Maastricht|MVV]] – [[sc Heerenveen]]\n| 0 – 3\n|}'

  it('gives a warning with the day, the clubs and the page, and stores nothing for it', async () => {
    const { pages, server } = await serve()

    pages.cup = `${pages.cup}\n${row}`

    const report = await importAt(server, first)

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { added: 35 },
      warnings: [
        "KNVB Beker: the page 'KNVB Beker 2026/27 (mannen)' has a match of ours that we did not read and do not have: 23 september 2026, MVV – sc Heerenveen",
      ],
    })
  })

  it.each(['2026-09-22', '2026-09-24'])('takes a match of ours a day away, on %s, as the same', async (matchDate) => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await database.db
      .update(matches)
      .set({ dataSource: 'redactie', matchDate, sourceLine: 'Verzonnen bron' })
      .where(eq(matches.competition, 'KNVB Beker'))
    pages.cup = `${pages.cup.replaceAll('Footballbox2', 'Wedstrijd')}\n${row}`

    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({ warnings: [] })
  })

  it('gives no warning when we have a cup match of that day from another source', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await database.db
      .update(matches)
      .set({ dataSource: 'redactie', matchDate: '2026-09-23', sourceLine: 'Verzonnen bron' })
      .where(eq(matches.competition, 'KNVB Beker'))
    pages.cup = `${pages.cup.replaceAll('Footballbox2', 'Wedstrijd')}\n${row}`

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', warnings: [] })
  })
})

describe('a match with a quote of a forum member or a link to a thread (#2187)', () => {
  const later = new Date(first.getTime() + hours(1))
  const quote = {
    addedAt: first,
    screenName: 'Verzonnen lid',
    text: 'Een verzonnen citaat.',
    url: 'https://forum.heerenveen.org/discussion/1/verzonnen/p1',
  }

  /** A cup tie of the seed that the page of the cup does not have (it has no template). */
  async function addCupTie(values: { forumThread?: string }) {
    const [inserted] = await database.db
      .insert(matches)
      .values(
        await withClubs(database.db, [
          {
            competition: 'KNVB Beker',
            home: false,
            kickoffAt: first,
            matchDate: '2026-10-25',
            opponent: 'SV Proefdorp',
            round: 'Tweede ronde',
            season,
            status: 'scheduled',
            ...values,
          },
        ]),
      )
      .$returningId()

    return inserted!.id
  }

  it('is not removed when the page does not have it, and keeps its quote', async () => {
    const { server } = await serve({ cup: 'Het schema volgt na de loting.' })
    const id = await addCupTie({})

    await database.db.insert(matchQuotes).values({ ...quote, matchId: id })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 34, removed: 0 } })
    expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toHaveLength(1)
    expect(await database.db.select().from(matchQuotes)).toMatchObject([{ matchId: id, ...quote }])
  })

  it('is not removed either with only a link to the thread', async () => {
    const { server } = await serve({ cup: 'Het schema volgt na de loting.' })
    const thread = 'https://forum.heerenveen.org/discussion/2/verzonnen-draad'
    const id = await addCupTie({ forumThread: thread })

    await importAt(server, first)

    expect(await database.db.select().from(matches).where(eq(matches.id, id))).toMatchObject([{ forumThread: thread }])
  })

  it('is not removed either with a story of a fan (#2230)', async () => {
    const { server } = await serve({ cup: 'Het schema volgt na de loting.' })
    const id = await addCupTie({})
    const [fan] = await database.db
      .insert(supporters)
      .values({ email: 'fan@example.test', screenName: 'Testfan', screenNameKey: 'testfan' })
      .$returningId()

    await database.db
      .insert(supporterStories)
      .values({ matchId: id, submittedAt: first, supporterId: fan!.id, text: 'Een verzonnen stukje.' })

    await importAt(server, first)

    expect(await database.db.select().from(matches).where(eq(matches.id, id))).toHaveLength(1)
    expect(await database.db.select().from(supporterStories)).toHaveLength(1)
  })

  it('is removed when it has neither', async () => {
    const { server } = await serve({ cup: 'Het schema volgt na de loting.' })

    await addCupTie({})

    expect(await importAt(server, first)).toMatchObject({ matches: { removed: 1 } })
  })

  it('keeps its quotes and its link when the page changes the match', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    const [match] = await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 11'))
    const thread = 'https://forum.heerenveen.org/discussion/3/verzonnen-draad'

    await database.db.update(matches).set({ forumThread: thread }).where(eq(matches.id, match!.id))
    await database.db.insert(matchQuotes).values({ ...quote, matchId: match!.id })
    pages.programme = pages.programme.replace(
      '|time = 18:45 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
      '|time = 20:00 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]',
    )

    await importAt(server, later)

    const [after] = await database.db.select().from(matches).where(eq(matches.id, match!.id))

    expect(after).toMatchObject({ forumThread: thread })
    expect(await database.db.select().from(matchQuotes)).toMatchObject([{ matchId: match!.id, ...quote }])
  })
})

describe('a match the page calls by another round, and one with input of fans (#2431)', () => {
  const later = new Date(first.getTime() + hours(1))
  const inEightDays = new Date(first.getTime() + hours(8 * 24))
  const predicted = { fullTimeAway: 0, fullTimeHome: 2, halftimeAway: 0, halftimeHome: 1 }

  const stored = async (round: string) => (await database.db.select().from(matches).where(eq(matches.round, round)))[0]!

  /** Reads the season, then gives the match of speelronde 11 an older name in the database. */
  async function readAndRename() {
    const { pages, server } = await serve()

    await importAt(server, first)

    const match = await stored('Speelronde 11')

    await database.db.update(matches).set({ round: 'Elfde ronde' }).where(eq(matches.id, match.id))
    await database.db.insert(predictions).values({ ...predicted, matchId: match.id })

    return { match, pages, server }
  }

  /** A cup tie the page of the cup does not have. */
  async function addCupTie(round = 'Tweede ronde') {
    const [values] = await withClubs(database.db, [
      {
        competition: 'KNVB Beker' as const,
        home: false,
        kickoffAt: first,
        matchDate: '2026-10-25',
        opponent: 'SV Proefdorp',
        round,
        season,
        status: 'scheduled' as const,
      },
    ])

    return (await database.db.insert(matches).values(values!).$returningId())[0]!.id
  }

  /** Reads the season with a cup tie that is gone and has a prediction. */
  async function withoutCupTie() {
    const { server } = await serve()
    const id = await addCupTie()

    await database.db.insert(predictions).values({ ...predicted, matchId: id })
    await importAt(server, first)

    const [change] = await database.db.select().from(matchChanges).where(eq(matchChanges.matchId, id))

    return { change: change!, id, server }
  }

  const rowOf = (id: number) => database.db.select().from(matches).where(eq(matches.id, id))

  it('renames the round, and keeps the row and what hangs on it', async () => {
    const { match, server } = await readAndRename()

    await database.db.insert(matchChanges).values({
      changed: 'result',
      class: 'suspicious',
      competition: match.competition,
      firstSeenAt: first,
      lastSeenAt: first,
      matchId: match.id,
      newValue: 'iets anders',
      oldValue: 'iets',
      reason: 'the result changed',
      round: 'Elfde ronde',
      season,
      status: 'pending',
    })

    const report = await importAt(server, later)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 0, removed: 0 } })
    expect(await rowOf(match.id)).toMatchObject([{ round: 'Speelronde 11' }])
    expect(await database.db.select().from(matches)).toHaveLength(35)
    expect(await database.db.select().from(predictions)).toMatchObject([{ matchId: match.id }])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { resolution: 'replaced', status: 'rejected' },
    ])
  })

  it('links nothing when two stored matches fit the new one', async () => {
    const { match, server } = await readAndRename()
    const [row] = (await rowOf(match.id)) as [typeof match]

    await database.db.insert(matches).values({ ...row, id: undefined, round: 'Een andere ronde' })

    const report = await importAt(server, later)

    expect(report).toMatchObject({ matches: { added: 1, held: 2, removed: 0 } })
    expect(await rowOf(match.id)).toMatchObject([{ round: 'Elfde ronde' }])
  })

  it('never removes a match with input of fans, also not after seven days', async () => {
    const { change, id, server } = await withoutCupTie()

    expect(change).toMatchObject({ newValue: null, status: 'pending' })

    const report = await importAt(server, inEightDays)

    expect(report).toMatchObject({ matches: { held: 1, removed: 0 } })
    expect(await rowOf(id)).toHaveLength(1)
    expect(describeWaitingChange(change, inEightDays, true).join(' ')).toContain('decides in the admin')
  })

  it('says in the status that it waits for a person in the admin', async () => {
    await withoutCupTie()

    const lines: string[] = []

    await showStatus(database.url, { clock: () => inEightDays, write: (line) => void lines.push(line) })

    expect(lines.join('\n')).toContain('decides in the admin')
  })

  it('does not hold later reads for seven matches that stay, after seven days, also once the season is over', async () => {
    const { server } = await serve()

    for (const round of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
      const id = await addCupTie(`${round} ronde`)

      await database.db.insert(predictions).values({ ...predicted, matchId: id })
    }

    expect(await importAt(server, first)).toMatchObject({ kind: 'error' })
    expect(await importAt(server, later)).toMatchObject({ kind: 'error' })
    expect(await importAt(server, inEightDays)).toMatchObject({ kind: 'imported', matches: { removed: 0 } })
    expect(
      await importPastSeason(database.db, fetcherFor([server]), season, {
        clock: () => new Date('2027-08-10T12:00:00Z'),
        origin: server.origin,
      }),
    ).toMatchObject({ kind: 'imported' })
  })

  it('takes what was decided along to the new round, but not a removal', async () => {
    const { match, server } = await readAndRename()
    const row = {
      changed: 'result',
      class: 'suspicious' as const,
      competition: match.competition,
      firstSeenAt: first,
      lastSeenAt: first,
      matchId: match.id,
      oldValue: 'iets',
      reason: 'the result changed',
      round: 'Elfde ronde',
      season,
    }

    await database.db.insert(matchChanges).values([
      { ...row, newValue: 'afgewezen', resolution: 'person', status: 'rejected' },
      { ...row, newValue: 'verschil', part: 'result', status: 'pending' },
      { ...row, changed: 'removed', newValue: null, resolution: 'person', status: 'rejected' },
    ])

    await importAt(server, later)

    const rounds = (await database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))).map(
      (change) => change.round,
    )

    expect(rounds).toEqual(['Speelronde 11', 'Speelronde 11', 'Elfde ronde'])
  })

  it('does not let the command take it away', async () => {
    const { change, id } = await withoutCupTie()

    expect(await acceptChanges(database.db, [change.id], later)).toMatchObject([{ ok: false }])
    expect(await rowOf(id)).toHaveLength(1)
  })

  it('takes it away once a person confirms what is lost, and logs the counts', async () => {
    const { change, id } = await withoutCupTie()
    const decide = (confirmed?: string) =>
      database.db.transaction((transaction) =>
        decideChange(transaction, change.id, { confirmed, kind: 'take-over', userId: null }, later),
      )

    expect(await decide()).toBe('needs-confirmation')

    const before = contentsToken((await readMatchContents(database.db, [id])).get(id)!)

    // A story that came after the editor saw the counts asks for a new confirmation.
    const [fan] = await database.db
      .insert(supporters)
      .values({ email: 'fan2@example.test', screenName: 'Testfan twee', screenNameKey: 'testfan twee' })
      .$returningId()

    await database.db
      .insert(supporterStories)
      .values({ matchId: id, submittedAt: first, supporterId: fan!.id, text: 'Een verzonnen stukje.' })

    expect(await decide(before)).toBe('needs-confirmation')
    expect(await decide(contentsToken((await readMatchContents(database.db, [id])).get(id)!))).toBe('done')
    expect(await rowOf(id)).toEqual([])

    const [logged] = await database.db.select().from(auditLog).where(eq(auditLog.itemId, id))

    expect(logged?.detail).toContain('1 voorspelling en 1 stukje van een fan')
  })

  it('does not ask again once a person kept it', async () => {
    const { change, id, server } = await withoutCupTie()

    await rejectChanges(database.db, [change.id], later)

    expect(await importAt(server, inEightDays)).toMatchObject({ matches: { held: 0, removed: 0 } })
    expect(await rowOf(id)).toHaveLength(1)
  })
})

describe('a match that was postponed and played under an Inhaalronde', () => {
  const later = new Date(first.getTime() + hours(1))
  const zwolle = /(\|team1 = \[\[sc Heerenveen\]\]\n)\|score = 0 – 2(\n\|team2 = \[\[PEC Zwolle\]\])/u
  const cambuur = '|team1 = [[SC Cambuur]]\n|score = 0 – 4'
  /** Two matches moved: the block in the round has no score, the Inhaalronde block has. */
  const caughtUp = original.programme
    .replace(zwolle, '$1|score = Uitgesteld$2')
    .replace(cambuur, '|team1 = [[SC Cambuur]]\n|score = Afgelast')
    .concat(
      '\n== Inhaalronde 3 ==\n{{Footballbox2\n|date = 21 oktober 2026\n|time = 20:00 uur\n|team1 = [[sc Heerenveen]]\n|score = 0 – 2\n|team2 = [[PEC Zwolle]]\n|location = [[Heerenveen (plaats)|Heerenveen]]\n|stadium = [[Abe Lenstra Stadion]]\n|attendance = 20.100\n}}\n',
      '\n== Inhaalronde 1 ==\n{{Footballbox2|date=14 oktober 2026|time=20:00 uur|team1=[[SC Cambuur]]|score=0 – 4|team2=[[Excelsior Rotterdam]]}}\n',
    )
  const matchOf = async (round: string) => (await database.db.select().from(matches).where(eq(matches.round, round)))[0]
  const resultOf = (home: string, away: string) =>
    database.db
      .select()
      .from(leagueResults)
      .where(and(eq(leagueResults.homeClub, home), eq(leagueResults.awayClub, away)))

  it('stores the match of sc Heerenveen once, with the day and the score of the Inhaalronde, and the result of the other club', async () => {
    expect(caughtUp).not.toBe(original.programme)

    const { server } = await serve({ programme: caughtUp })
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', results: { added: 90 }, warnings: [] })
    expect(await database.db.select().from(matches)).toHaveLength(35)
    expect(await matchOf('Speelronde 3')).toMatchObject({
      goalsAgainst: 2,
      goalsFor: 0,
      matchDate: '2026-10-21',
      status: 'played',
    })
    expect(await resultOf('SC Cambuur', 'Excelsior Rotterdam')).toMatchObject([
      { awayGoals: 4, homeGoals: 0, playedOn: '2026-10-14', round: 1 },
    ])
  })

  it('finds nothing changed in a second import', async () => {
    const { server } = await serve({ programme: caughtUp })

    await importAt(server, first)

    const before = await snapshot()
    const report = await importAt(server, later)

    expect(report).toMatchObject({
      matches: { added: 0, removed: 0, unchanged: 35, updated: 0 },
      results: { added: 0, removed: 0, unchanged: 90, updated: 0 },
    })
    expect((await snapshot()).matches).toEqual(before.matches)
    expect((await snapshot()).leagueResults).toEqual(before.leagueResults)
  })
})

describe('the results of every club in the league', () => {
  const results = () =>
    database.db.select().from(leagueResults).orderBy(asc(leagueResults.round), asc(leagueResults.homeClub))
  const pairOf = (home: string, away: string) =>
    database.db
      .select()
      .from(leagueResults)
      .where(and(eq(leagueResults.homeClub, home), eq(leagueResults.awayClub, away)))
  const later = new Date(first.getTime() + hours(1))
  /** The page without the matches of other clubs, as the older pages have it. */
  const onlyOurs = (programme: string) =>
    programme.replace(/\{\{Footballbox2(?:\|[^\n]*\}\}|\n(?:\|[^\n]*\n)*?\}\})\n/gu, (box) =>
      box.includes('sc Heerenveen') ? box : '',
    )
  /** The match of Cambuur at home against Excelsior, which the page has over several lines. */
  const cambuurExcelsior = '|team1 = [[SC Cambuur]]\n|score = 0 – 4'

  it('stores a result for each played league match of every club: 10 rounds of 9 matches, in the names of the table', async () => {
    const { server } = await serve()

    const report = await importAt(server, first)

    expect(report).toMatchObject({ results: { added: 90, removed: 0, unchanged: 0, updated: 0 } })

    const stored = await results()

    expect(stored).toHaveLength(90)
    expect(stored.every((row) => row.season === season)).toBe(true)
    expect(await pairOf('SC Cambuur', 'Excelsior Rotterdam')).toEqual([
      {
        awayClub: 'Excelsior Rotterdam',
        awayGoals: 4,
        homeClub: 'SC Cambuur',
        homeGoals: 0,
        playedOn: '2026-08-07',
        round: 1,
        season,
      },
    ])
    // Home and away are as the page has them: we are at home in round 1 and away in round 2.
    expect(await pairOf('sc Heerenveen', 'FC Twente')).toMatchObject([{ awayGoals: 0, homeGoals: 1, round: 1 }])
    expect(await pairOf('Ajax', 'sc Heerenveen')).toMatchObject([{ awayGoals: 2, homeGoals: 2, round: 2 }])

    // Every club of the table is in the results, written the same way, and no other club is.
    const table = (await database.db.select().from(standings)).map((row) => row.club).sort()
    const named = [...new Set(stored.flatMap((row) => [row.homeClub, row.awayClub]))].sort()

    expect(named).toEqual(table)
    expect(table).toHaveLength(18)
  })

  it('has as many results for each club as the table says it has played', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const stored = await results()

    for (const row of await database.db.select().from(standings)) {
      expect(stored.filter((result) => result.homeClub === row.club || result.awayClub === row.club)).toHaveLength(
        row.played,
      )
    }
  })

  it('counts a match that was stopped and finished later once, with the final score and the day of the rest', async () => {
    const { server } = await serve()

    await importAt(server, first)

    expect(await pairOf('FC Utrecht', 'Go Ahead Eagles')).toMatchObject([
      { awayGoals: 3, homeGoals: 2, playedOn: '2026-09-09', round: 5 },
    ])
  })

  it('leaves a match that was stopped out until the rest has been played, and then adds it', async () => {
    const stopped = original.programme.replace(
      /\{\{Footballbox2\|date=9 september 2026[^\n]*Go Ahead Eagles\]\]\}\}\n/u,
      '',
    )

    expect(stopped).not.toBe(original.programme)

    const { server } = await serve({ programme: stopped })

    expect(await importAt(server, first)).toMatchObject({ results: { added: 89 } })
    expect(await pairOf('FC Utrecht', 'Go Ahead Eagles')).toEqual([])

    const { server: finished } = await serve()

    expect(await importAt(finished, later)).toMatchObject({
      results: { added: 1, removed: 0, unchanged: 89, updated: 0 },
    })
    expect(await pairOf('FC Utrecht', 'Go Ahead Eagles')).toHaveLength(1)
  })

  it('leaves a postponed match out, and adds it when it has been played', async () => {
    const postponed = original.programme.replace(`${cambuurExcelsior}`, '|team1 = [[SC Cambuur]]\n|score = Uitgesteld')
    const { server } = await serve({ programme: postponed })

    expect(postponed).not.toBe(original.programme)
    expect(await importAt(server, first)).toMatchObject({ results: { added: 89 } })
    expect(await pairOf('SC Cambuur', 'Excelsior Rotterdam')).toEqual([])

    const { server: played } = await serve()

    expect(await importAt(played, later)).toMatchObject({ results: { added: 1, unchanged: 89 } })
    expect(await pairOf('SC Cambuur', 'Excelsior Rotterdam')).toHaveLength(1)
  })

  it('finds nothing changed in a second import', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await snapshot()
    const report = await importAt(server, later)

    expect(report).toMatchObject({ results: { added: 0, removed: 0, unchanged: 90, updated: 0 } })
    expect(formatMatchImportReport(report).split('\n')[1]).toBe(
      'Matches 2026/27: league results of all clubs: 0 new, 0 updated, 90 unchanged, 0 removed',
    )
    expect((await snapshot()).leagueResults).toEqual(before.leagueResults)
  })

  it('takes a corrected result over, and a result that leaves the page goes', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const corrected = original.programme
      .replace(cambuurExcelsior, '|team1 = [[SC Cambuur]]\n|score = 1 – 4')
      .replace(/\{\{Footballbox2\|[^\n]*Telstar[^\n]*\}\}\n/u, '')
    const { server: changed } = await serve({ programme: corrected })

    expect(await importAt(changed, later)).toMatchObject({
      results: { added: 0, removed: 1, unchanged: 88, updated: 1 },
    })
    expect(await pairOf('SC Cambuur', 'Excelsior Rotterdam')).toMatchObject([{ awayGoals: 4, homeGoals: 1 }])
    expect(await results()).toHaveLength(89)
  })

  it('writes a club of the page under the name of the table when a list of spellings has them as one club', async () => {
    const spelled = original.programme.replaceAll('[[Excelsior Rotterdam]]', '[[Excelsior Rotterdam|Excelsior]]')
    const { server } = await serve({ programme: spelled })

    expect(spelled).not.toBe(original.programme)
    await importAt(server, first)
    expect(await pairOf('SC Cambuur', 'Excelsior Rotterdam')).toHaveLength(1)
    expect((await results()).some((row) => row.homeClub === 'Excelsior' || row.awayClub === 'Excelsior')).toBe(false)
  })

  it('stores no results, and no error, for a page without the matches of other clubs', async () => {
    const { server } = await serve({ programme: onlyOurs(original.programme) })

    expect(await importAt(server, first)).toMatchObject({
      kind: 'imported',
      results: { added: 0, removed: 0, unchanged: 0, updated: 0 },
      warnings: [],
    })
    expect(await results()).toEqual([])
    expect(await database.db.select().from(matches)).toHaveLength(35)
  })

  it('leaves the results of an earlier season as they are when a new season starts', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await importAt(server, new Date('2027-07-15T12:00:00Z'))

    const stored = await results()

    expect(stored.filter((row) => row.season === season)).toHaveLength(90)
    expect(stored.filter((row) => row.season === '2027/28')).toHaveLength(90)
  })

  describe('a club with another number of results than the table says', () => {
    const missing = 'league results: the results do not agree with the table: '
    const withoutCambuur = () => original.programme.replace(cambuurExcelsior, '|team1 = [[SC Cambuur]]\n|score = ')

    it('warns in the report, the log and the health, and keeps the data', async () => {
      const { server } = await serve({ programme: withoutCambuur() })

      const report = await importAt(server, first)
      const warning = `${missing}SC Cambuur 9 results against 10 played, Excelsior Rotterdam 9 results against 10 played`

      expect(report).toMatchObject({ kind: 'imported', results: { added: 89 }, warnings: [warning] })
      expect(formatMatchImportReport(report).split('\n')).toContain(`Matches 2026/27: warning, ${warning}`)
      expect(await health()).toMatchObject({
        failuresInARow: 0,
        lastError: null,
        lastOutcome: 'imported',
        lastWarning: warning,
      })
      expect(await results()).toHaveLength(89)
    })

    it('stops warning when the page agrees with the table again', async () => {
      const { server } = await serve({ programme: withoutCambuur() })

      await importAt(server, first)

      const { server: whole } = await serve()

      expect(await importAt(whole, later)).toMatchObject({ results: { added: 1 }, warnings: [] })
    })

    it('says which played match it could not read, and imports the rest', async () => {
      const unreadable = original.programme.replace(
        '== Speelronde 12 ==\n',
        '== Speelronde 12 ==\n{{Footballbox2|date=14 november 2026|team1=[[SC Cambuur]]|score=2 – 2 [1 – 1]|team2=[[FC Utrecht]]}}\n',
      )
      const { server } = await serve({ programme: unreadable })

      expect(await importAt(server, first)).toMatchObject({
        kind: 'imported',
        results: { added: 90 },
        warnings: [
          "league results left out: Speelronde 12: SC Cambuur - FC Utrecht has a score we do not know: '2 – 2 [1 – 1]'",
        ],
      })
    })
  })

  it('stops on a club that is at home against another club twice, and keeps the last good copy', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await snapshot()
    const twice = original.programme.replace(
      '== Speelronde 12 ==\n',
      '== Speelronde 12 ==\n{{Footballbox2|date=14 november 2026|team1=[[SC Cambuur]]|score=1 – 0|team2=[[Excelsior Rotterdam]]}}\n',
    )
    const { server: broken } = await serve({ programme: twice })

    expect(twice).not.toBe(original.programme)
    expect(await importAt(broken, later)).toMatchObject({
      kind: 'error',
      message: 'SC Cambuur is at home against Excelsior Rotterdam twice in the results',
    })
    expect(await snapshot()).toEqual(before)
  })
})

describe('a cup round with days instead of a day', () => {
  /** The cup page of the 25th, with the second round as Wikipedia has it on 1 November. */
  const withSecondRound = `${original.cup}\n${fixture('wikipedia-cup-second-round.wiki')}`

  it('stores the match of the second round with its first day, and the days as Wikipedia writes them', async () => {
    const { server } = await serve({ cup: withSecondRound })
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 36, updated: 0 } })
    expect(
      await database.db
        .select({
          dateText: matches.dateText,
          kickoffAt: matches.kickoffAt,
          matchDate: matches.matchDate,
          opponent: matches.opponent,
          status: matches.status,
        })
        .from(matches)
        .where(eq(matches.round, 'Tweede ronde')),
    ).toEqual([
      {
        dateText: '1–3 december 2026',
        kickoffAt: null,
        matchDate: '2026-12-01',
        opponent: 'De Treffers',
        status: 'scheduled',
      },
    ])
    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({
      matches: { added: 0, unchanged: 36, updated: 0 },
    })
  })

  it('still stops on a played match with a date it does not know, and keeps the last good copy', async () => {
    const played = withSecondRound
      .replaceAll('1–3 december 2026', 'begin december')
      .replace(
        '|score = \n|half time score = \n|aet = \n|team2 = [[De Treffers]]',
        '|score = 2 – 0\n|team2 = [[De Treffers]]',
      )
    const { server } = await serve({ cup: played })
    const report = await importAt(server, first)

    expect(played).toContain('|score = 2 – 0\n|team2 = [[De Treffers]]')
    expect(formatMatchImportReport(report)).toContain(
      "Matches 2026/27: warning, nothing changed and the last good copy stays: Tweede ronde (KNVB Beker) has a date we do not know: 'begin december'",
    )
    expect(await database.db.select().from(matches)).toEqual([])
  })
})

/** The cup page with the round of 16 as Wikipedia has it after the draw of 4 December. */
const roundOf16 = `${original.cup}\n${fixture('wikipedia-cup-round-of-16.wiki')}`
const twoClubs = "[[Excelsior '31]] of [[N.E.C.]]"
const oneOpponent = roundOf16.replace(twoClubs, '[[N.E.C.]]')
const roundOf16Row = async () =>
  (await database.db.select().from(matches).where(eq(matches.round, 'Achtste finale')))[0]

describe('a match without a score that the reader cannot read (#1979)', () => {
  const warning = "left out, no score yet: Achtste finale (KNVB Beker) has a date we do not know: 'ergens in januari'"

  it('is left out with a warning, and the rest of the season is stored and counts as a success', async () => {
    const unreadable = roundOf16.replace(
      `|date = 12, 13 of 14 januari 2027\n|time = \n|team1 = [[sc Heerenveen]]`,
      '|date = ergens in januari\n|time = \n|team1 = [[sc Heerenveen]]',
    )
    const { pages, server } = await serve({
      cup: unreadable.replace('|date = 2 december 2026', '|date = begin december'),
    })

    // A played match the reader cannot read still stops the season.
    expect(await importAt(server, first)).toMatchObject({ kind: 'error' })
    expect(await health()).toMatchObject({ failuresInARow: 1, lastOutcome: 'error' })

    pages.cup = unreadable

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', warnings: expect.arrayContaining([warning]) })
    expect(formatMatchImportReport(report)).toContain(`Matches 2026/27: warning, ${warning}`)
    expect(await health()).toMatchObject({
      failuresInARow: 0,
      lastOutcome: 'imported',
      lastWarning: expect.stringContaining(warning),
    })
    expect(await roundOf16Row()).toBeUndefined()
    // Two possible opponents and a date we do not know is no announcement either (#1980).
    expect(await database.db.select().from(matchAnnouncements)).toEqual([])
    expect(
      await database.db
        .select({ goalsFor: matches.goalsFor, opponent: matches.opponent, status: matches.status })
        .from(matches)
        .where(eq(matches.round, 'Tweede ronde')),
    ).toEqual([{ goalsFor: 3, opponent: 'De Treffers', status: 'played' }])
    expect(await database.db.select().from(standings)).not.toEqual([])
  })
})

describe('a match with two possible opponents (#1980)', () => {
  const announced = {
    competition: 'KNVB Beker',
    dateText: '12, 13 of 14 januari 2027',
    home: true,
    kickoffAt: null,
    matchDate: '2027-01-12',
    opponent: "Excelsior '31 of N.E.C.",
    round: 'Achtste finale',
    season: '2026/27',
    stadium: 'Abe Lenstra Stadion',
  }
  const announcements = () => database.db.select().from(matchAnnouncements)

  it('is kept as an announcement without a warning, not as a match', async () => {
    const { server } = await serve({ cup: roundOf16 })
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await announcements()).toMatchObject([announced])
    expect(await roundOf16Row()).toBeUndefined()
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Tweede ronde'))).toHaveLength(1)

    // Every read replaces the announcements of the season, so there stays one.
    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({ kind: 'imported' })
    expect(await announcements()).toMatchObject([announced])
  })

  it('has no stadium for an away match', async () => {
    const away = roundOf16.replace(
      `|team1 = [[sc Heerenveen]]\n|score = \n|half time score = \n|aet = \n|team2 = ${twoClubs}`,
      `|team1 = ${twoClubs}\n|score = \n|half time score = \n|aet = \n|team2 = [[sc Heerenveen]]`,
    )
    const { server } = await serve({ cup: away })

    expect(away).not.toBe(roundOf16)
    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await announcements()).toMatchObject([{ ...announced, home: false, stadium: null }])
  })

  it('leaves a stored copy of the match as it is, without an announcement', async () => {
    const { pages, server } = await serve({ cup: oneOpponent })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported' })

    const stored = await roundOf16Row()

    expect(stored).toMatchObject({
      dateText: '12, 13 of 14 januari 2027',
      kickoffAt: null,
      matchDate: '2027-01-12',
      opponent: 'N.E.C.',
    })

    pages.cup = roundOf16

    for (const at of [1, 24 * 8, 24 * 30]) {
      expect(await importAt(server, new Date(first.getTime() + hours(at)))).toMatchObject({
        kind: 'imported',
        matches: { held: 0, removed: 0, updated: 0 },
        warnings: [],
      })
    }
    expect(await roundOf16Row()).toEqual(stored)
    expect(await announcements()).toEqual([])
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })

  it('becomes a match as soon as Wikipedia names one club, and the announcement goes', async () => {
    const { pages, server } = await serve({ cup: roundOf16 })

    await importAt(server, first)
    expect(await announcements()).toHaveLength(1)

    pages.cup = oneOpponent

    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({
      kind: 'imported',
      matches: { added: 1 },
    })
    expect(await roundOf16Row()).toMatchObject({ opponent: 'N.E.C.', status: 'scheduled' })
    expect(await announcements()).toEqual([])
  })

  it('goes when the page no longer has the block', async () => {
    const { pages, server } = await serve({ cup: roundOf16 })

    await importAt(server, first)
    pages.cup = original.cup

    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({ kind: 'imported' })
    expect(await announcements()).toEqual([])
  })

  it('stays as it was when a read fails', async () => {
    const { pages, server } = await serve({ cup: roundOf16 })

    await importAt(server, first)

    const before = await announcements()

    // A read that would have replaced the announcement by a match, and then fails.
    pages.cup = oneOpponent
    pages.standings = 'geen stand'

    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({ kind: 'error' })
    expect(await announcements()).toEqual(before)
    expect(before).toHaveLength(1)
    expect(await roundOf16Row()).toBeUndefined()
  })

  it.each([
    ['first', '[[sc Heerenveen]] of [[FC Volendam]]'],
    ['last', '[[FC Volendam]] of [[sc Heerenveen]]'],
  ])('is not ours yet with sc Heerenveen %s of two clubs: nothing is kept of it', async (_order, team) => {
    const { server } = await serve({
      cup: roundOf16.replace('|team1 = [[sc Heerenveen]]\n|score = \n', `|team1 = ${team}\n|score = \n`),
    })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await roundOf16Row()).toBeUndefined()
    expect(await announcements()).toEqual([])
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Tweede ronde'))).toHaveLength(1)
  })
})

describe('the score after 90 minutes of a cup tie', () => {
  const afterNinetyCup = fixture('wikipedia-cup-after-ninety.wiki')
  const afterNinetyOf = async () =>
    (
      await database.db
        .select()
        .from(matches)
        .where(eq(matches.competition, 'KNVB Beker'))
        .orderBy(asc(matches.matchDate))
    ).map((match) => [match.round, match.afterNinetyFor, match.afterNinetyAgainst])

  it('stores it from our side, or nothing when the page does not give it', async () => {
    const { server } = await serve({ cup: afterNinetyCup })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', matches: { added: 39 }, warnings: [] })
    expect(await afterNinetyOf()).toEqual([
      ['Eerste ronde', 1, 1],
      ['Tweede ronde', 2, 2],
      ['Derde ronde', null, null],
      ['Achtste finale', null, null],
      ['Kwartfinale', null, null],
    ])
  })

  it('takes it over when it comes on the page later, and changes nothing else', async () => {
    const withoutField = afterNinetyCup.replace('|half time score = 1&nbsp;–&nbsp;1, 0&nbsp;–&nbsp;0\n', '')
    const { pages, server } = await serve({ cup: withoutField })

    await importAt(server, first)
    expect((await afterNinetyOf())[0]).toEqual(['Eerste ronde', null, null])

    pages.cup = afterNinetyCup

    const report = await importAt(server, new Date(first.getTime() + 5 * 24 * hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { unchanged: 38, updated: 1 }, warnings: [] })
    expect((await afterNinetyOf())[0]).toEqual(['Eerste ronde', 1, 1])
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Eerste ronde'))).toMatchObject([
      { goalsAgainst: 1, goalsFor: 2, resultSetAt: first },
    ])
  })

  it('stores nothing for a match without extra time, whatever its half time score says', async () => {
    const { server } = await serve({
      cup: afterNinetyCup
        .replace('|half time score = 1&nbsp;–&nbsp;0\n|aet = J', '|half time score = 1&nbsp;–&nbsp;1, 0&nbsp;–&nbsp;0')
        .replace('|aet = J\n|team2 = [[Maquette FC]]', '|team2 = [[Maquette FC]]'),
    })

    await importAt(server, first)
    expect((await afterNinetyOf())[4]).toEqual(['Kwartfinale', null, null])
  })
})

describe('a match that was stopped and finished later', () => {
  // The rest has no result here: the table of the page would stop agreeing with the matches.
  const block = (fields: string) =>
    `{{Footballbox2\n${fields}\n|goals1 =\n|goals2 =\n|location = [[Heerenveen (plaats)|Heerenveen]]\n|attendance =\n|referee =\n}}`
  const began = block(
    "|date = 31 oktober 2026\n|time = 18:45 uur\n|team1 = [[sc Heerenveen]]\n|score = Gestaakt 82' (1 – 0)\n|team2 = [[N.E.C.]]\n|stadium = [[Abe Lenstra Stadion]]",
  )
  const rest = block(
    '|date = 3 november 2026\n|time = 14:30 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]\n|stadium = [[Goffertstadion]]',
  )
  const plain = original.programme
  const undone =
    '|date = 31 oktober 2026\n|time = 18:45 uur\n|team1 = [[sc Heerenveen]]\n|score =  – \n|team2 = [[N.E.C.]]'
  /** The programme with these blocks in place of the match of round 11. */
  const withBlocks = (blocks: string) =>
    plain.replace(/\{\{Footballbox2\n\|date = 31 oktober 2026[\s\S]*?\n\}\}/u, blocks)
  const roundEleven = () => database.db.select().from(matches).where(eq(matches.round, 'Speelronde 11'))

  it('stores the match as it began, with the line about the rest, and writes no note for the others', async () => {
    const { server } = await serve({ programme: withBlocks(`${began}\n${rest}`) })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await roundEleven()).toMatchObject([
      {
        goalsAgainst: null,
        goalsFor: null,
        matchDate: '2026-10-31',
        note: 'Gestaakt in minuut 82. Het restant wordt op 3 november gespeeld in het Goffertstadion.',
        stadium: 'Abe Lenstra Stadion',
        status: 'scheduled',
      },
    ])
    expect((await database.db.select().from(matches)).filter((match) => match.note !== null)).toHaveLength(1)
  })

  it('fills a match stored before, from the next import, and then finds nothing changed', async () => {
    const withRestOnly = withBlocks(rest)
    const { pages, server } = await serve({ programme: withRestOnly })

    await importAt(server, first)
    expect(await roundEleven()).toMatchObject([{ matchDate: '2026-11-03', note: null, stadium: 'Goffertstadion' }])

    pages.programme = withBlocks(`${began}\n${rest}`)

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, removed: 0, updated: 1 }, warnings: [] })
    expect(await roundEleven()).toMatchObject([
      {
        matchDate: '2026-10-31',
        note: expect.stringContaining('Gestaakt in minuut 82.'),
        stadium: 'Abe Lenstra Stadion',
      },
    ])
    expect(await importAt(server, new Date(first.getTime() + 2 * hours(1)))).toMatchObject({
      matches: { unchanged: 35, updated: 0 },
    })
  })

  it('keeps the last good copy when the page has the stopped block and nothing that finishes it', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    expect(plain).toContain(undone)

    pages.programme = withBlocks(began)

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report.kind).toBe('error')
    expect(await roundEleven()).toMatchObject([{ note: null, status: 'scheduled' }])
  })
})

describe('extra time and a shoot-out in the cup', () => {
  const extraTimeCup = fixture('wikipedia-cup-extra-time.wiki')
  /** The shoot-out of the second round as it was before it was on the page. */
  const withoutShootOut = (cup: string) => cup.replace('|penaltyscore = 4&nbsp;–&nbsp;3\n', '')

  it('stores the extra time and the shoot-out of the three cup ties, from our side', async () => {
    const { server } = await serve({ cup: extraTimeCup })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', matches: { added: 37 }, warnings: [] })

    const cup = await database.db
      .select()
      .from(matches)
      .where(eq(matches.competition, 'KNVB Beker'))
      .orderBy(asc(matches.matchDate))

    expect(
      cup.map((match) => [
        match.round,
        match.extraTime,
        match.goalsFor,
        match.goalsAgainst,
        match.penaltiesFor,
        match.penaltiesAgainst,
      ]),
    ).toEqual([
      ['Eerste ronde', true, 2, 1, null, null],
      ['Tweede ronde', true, 1, 1, 4, 3],
      ['Achtste finale', true, 2, 2, 4, 5],
    ])
  })

  it('takes the shoot-out over when it comes on the page later, without a warning, and changes nothing else', async () => {
    const { pages, server } = await serve({ cup: withoutShootOut(extraTimeCup) })

    await importAt(server, first)
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Tweede ronde'))).toMatchObject([
      { extraTime: true, penaltiesAgainst: null, penaltiesFor: null, resultSetAt: first },
    ])

    pages.cup = extraTimeCup

    const report = await importAt(server, new Date(first.getTime() + 5 * 24 * hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { unchanged: 36, updated: 1 }, warnings: [] })
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Tweede ronde'))).toMatchObject([
      { extraTime: true, penaltiesAgainst: 3, penaltiesFor: 4, resultSetAt: first },
    ])
  })

  it('holds, with the shoot-out in the warning, a shoot-out that had stood for days and changes', async () => {
    const { pages, server } = await serve({ cup: extraTimeCup })

    await importAt(server, first)
    pages.cup = extraTimeCup.replace('|penaltyscore = 4&nbsp;–&nbsp;3', '|penaltyscore = 3&nbsp;–&nbsp;4')

    const report = await importAt(server, new Date(first.getTime() + 4 * 24 * hours(1)))

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { held: 1, updated: 0 },
      warnings: [
        'held, Tweede ronde (KNVB Beker): the result changed after 4 days, from sc Heerenveen 1-1 Voorbeeld United (penalties 4-3) to sc Heerenveen 1-1 Voorbeeld United (penalties 3-4)',
      ],
    })
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Tweede ronde'))).toMatchObject([
      { penaltiesAgainst: 3, penaltiesFor: 4 },
    ])
  })

  const failures: [string, (pages: Pages) => Partial<Pages>, string][] = [
    [
      'a score of the shoot-out that cannot be read',
      () => ({ cup: extraTimeCup.replace('|penaltyscore = 4&nbsp;–&nbsp;3', '|penaltyscore = vier – drie') }),
      'a shoot-out score we do not know',
    ],
    [
      'a shoot-out after a score that is not level',
      () => ({
        cup: extraTimeCup.replace(
          '|score = 1&nbsp;–&nbsp;1\n|half time score = 0&nbsp;–&nbsp;0, 0',
          '|score = 2&nbsp;–&nbsp;1\n|half time score = 0&nbsp;–&nbsp;0, 0',
        ),
      }),
      'a shoot-out but no level score',
    ],
    [
      'extra time in a league match',
      (pages) => ({ programme: pages.programme.replace('|score = 1 – 0', '|score = 1 – 0\n|aet = J') }),
      'which only the cup and the play-offs have',
    ],
  ]

  it.each(failures)('leaves the last good copy and says why: %s', async (_name, change, reason) => {
    const { pages, server } = await serve({ cup: extraTimeCup })

    await importAt(server, first)

    const before = await snapshot()

    Object.assign(pages, change(pages))

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report.kind).toBe('error')
    expect(formatMatchImportReport(report)).toContain(reason)
    expect(await snapshot()).toEqual(before)
  })
})

describe('the goal scorers', () => {
  const goalIds = async () =>
    (await database.db.select({ id: matchGoals.id }).from(matchGoals).orderBy(asc(matchGoals.id))).map((row) => row.id)
  /** The scorers of the match against Ajax, as the page has them. */
  const ajaxHome = '[[Bernt Klaverboer|Klaverboer]] {{goal|7|e.d.}}<br />[[Abdellah Ouazane|Ouazane]] {{goal|33}}'
  const ajaxAway = '{{goal|45}} [[Jacob Trenskow|Trenskow]]<br />{{goal|82}} [[Maxence Rivera|Rivera]]'

  it('stores the scorers of the played matches in the order of the clock, with the club, an own goal and a penalty', async () => {
    const { server } = await serve()

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await scorersOf('Speelronde 2')).toEqual([
      [7, null, 'Klaverboer', false, true, false],
      [33, null, 'Ouazane', false, false, false],
      [45, null, 'Trenskow', true, false, false],
      [82, null, 'Rivera', true, false, false],
    ])
    expect(await scorersOf('Speelronde 9')).toEqual([
      [11, null, 'Vente', true, false, true],
      [54, null, 'Braude', true, false, false],
      [84, null, 'Oyen', true, false, false],
      [88, null, 'Trenskow', true, false, false],
    ])
    expect(await scorersOf('Speelronde 6')).toEqual([])
    expect(await scorersOf('Speelronde 11')).toEqual([])
  })

  it('stores the scorers of the cup, with the minute of added time and two goals of one player', async () => {
    const { server } = await serve({ cup: goalsCup })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await scorersOf('Achtste finale')).toEqual([
      [20, null, 'Trenskow', true, false, false],
      [65, null, 'Uneken', false, false, false],
      [75, null, 'Braude', true, false, false],
      [90, 1, 'Trenskow', true, false, false],
    ])
    expect(await scorersOf('Eerste ronde')).toEqual([
      [21, null, 'Sejk', true, false, false],
      [47, null, 'Meerveld', true, false, false],
      [73, null, 'Verheij', true, true, false],
    ])
  })

  it('stores no scorers for a match whose scorers do not fit the result, keeps the match, and warns', async () => {
    const { pages, server } = await serve()

    // The goal of Trenskow in minute 45 falls off the page.
    pages.programme = pages.programme.replace('{{goal|45}} [[Jacob Trenskow|Trenskow]]<br />', '')

    const report = await importAt(server, first)

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { added: 35 },
      warnings: ['no scorers: Speelronde 2 (Eredivisie): the scorers are 1-2, the result is 2-2'],
    })
    expect(formatMatchImportReport(report)).toContain(
      'Matches 2026/27: warning, no scorers: Speelronde 2 (Eredivisie): the scorers are 1-2, the result is 2-2',
    )
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 2'))).toMatchObject([
      { goalsAgainst: 2, goalsFor: 2, status: 'played' },
    ])
    expect(await scorersOf('Speelronde 2')).toEqual([])
    // The other matches keep theirs.
    expect(await scorersOf('Speelronde 1')).toHaveLength(1)
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({
      failuresInARow: 0,
      lastOutcome: 'imported',
      lastWarning: expect.stringContaining('no scorers: Speelronde 2'),
    })
  })

  it('stores no scorers for a line it cannot read, keeps the match, and warns with the reason', async () => {
    const { pages, server } = await serve()

    pages.programme = pages.programme.replace('[[Jacob Trenskow|Trenskow]]', '{{vreemd|Trenskow}}')

    expect(await importAt(server, first)).toMatchObject({
      kind: 'imported',
      matches: { added: 35 },
      warnings: [
        expect.stringMatching(
          /^no scorers: Speelronde 2 \(Eredivisie\): a goal has no usable name: '\{\{goal\|45\}\}/u,
        ),
      ],
    })
    expect(await scorersOf('Speelronde 2')).toEqual([])
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 2'))).toHaveLength(1)
  })

  it('does not warn about a played match whose scorers are not on the page yet', async () => {
    const { pages, server } = await serve()

    pages.programme = pages.programme.replace(ajaxAway, '').replace(ajaxHome, '')

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', matches: { added: 35 }, warnings: [] })
    expect(await scorersOf('Speelronde 2')).toEqual([])
  })

  it('takes the scorers over when they come on the page later, and a correction of a name, and writes nothing when nothing changed', async () => {
    const { pages, server } = await serve()
    const late = pages.programme

    pages.programme = late.replace(ajaxAway, '').replace(ajaxHome, '')
    await importAt(server, first)
    expect(await scorersOf('Speelronde 2')).toEqual([])

    pages.programme = late
    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({
      matches: { added: 0, unchanged: 34, updated: 1 },
      warnings: [],
    })
    expect(await scorersOf('Speelronde 2')).toHaveLength(4)

    const ids = await goalIds()

    expect(await importAt(server, new Date(first.getTime() + hours(2)))).toMatchObject({
      matches: { added: 0, unchanged: 35, updated: 0 },
    })
    expect(await goalIds()).toEqual(ids)

    pages.programme = late.replace('Trenskow]]', 'Trenskov]]')
    // The match was played in August, so a correction of a scorer's name waits.
    expect(await importAt(server, new Date(first.getTime() + hours(3)))).toMatchObject({
      matches: { held: 1, unchanged: 34, updated: 0 },
      warnings: [expect.stringContaining('held, Speelronde 2 (Eredivisie): the goals changed')],
    })
    expect((await scorersOf('Speelronde 2')).map((goal) => goal[2])).toEqual([
      'Klaverboer',
      'Ouazane',
      'Trenskow',
      'Rivera',
    ])
  })

  it('keeps the scorers of a match that leaves the page, while the removal waits', async () => {
    const { pages, server } = await serve({ cup: goalsCup })

    await importAt(server, first)
    expect(await scorersOf('Eerste ronde')).toHaveLength(3)

    pages.cup = goalsCup.replaceAll('sc Heerenveen', 'FC Volendam')
    await importAt(server, new Date(first.getTime() + hours(1)))
    expect(await scorersOf('Eerste ronde')).toHaveLength(3)
    expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toHaveLength(4)

    await importAt(server, new Date(first.getTime() + 8 * 24 * hours(1)))
    expect(await scorersOf('Eerste ronde')).toEqual([])
    expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toEqual([])
  })
})

describe('the clubs of the opponents', () => {
  const clubLines = (report: Awaited<ReturnType<typeof importAt>>) =>
    formatMatchImportReport(report)
      .split('\n')
      .filter((line) => line.includes(': new club '))

  /** The club of each match, by the round and the competition. */
  async function clubsByRound() {
    const rows = await database.db
      .select({
        club: clubs.name,
        competition: matches.competition,
        page: clubs.wikipediaPage,
        round: matches.round,
        slug: clubs.slug,
      })
      .from(matches)
      .innerJoin(clubs, eq(matches.clubId, clubs.id))

    return new Map(rows.map((row) => [`${row.competition}|${row.round}`, row]))
  }

  it('makes a club of each opponent, with the article the match links to, and logs each one', async () => {
    const { server } = await serve()
    const report = await importAt(server, first)
    const byRound = await clubsByRound()

    expect(byRound.size).toBe(35)
    expect(byRound.get('Eredivisie|Speelronde 6')).toMatchObject({
      club: 'Telstar',
      page: 'Telstar (voetbalclub)',
      slug: 'telstar',
    })
    expect(byRound.get('Eredivisie|Speelronde 1')).toMatchObject({
      club: 'FC Twente',
      page: 'FC Twente',
      slug: 'fc-twente',
    })
    expect(byRound.get('KNVB Beker|Eerste ronde')).toMatchObject({
      club: 'Excelsior Maassluis',
      slug: 'excelsior-maassluis',
    })
    expect(await database.db.select().from(clubs)).toHaveLength(18)
    expect(clubLines(report)).toContain("Matches 2026/27: new club 'Telstar' (article 'Telstar (voetbalclub)')")
    expect(clubLines(report)).toHaveLength(18)
  })

  it('makes no club twice in a second run, and logs nothing about clubs', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await database.db.select().from(clubs)
    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ clubs: [], kind: 'imported', matches: { added: 0, unchanged: 35, updated: 0 } })
    expect(await database.db.select().from(clubs)).toEqual(before)
    // The only other names are the spellings of the clubs from the list of full names.
    expect((await database.db.select().from(clubNames)).map((row) => row.name).sort()).toEqual([
      'Cambuur Leeuwarden',
      'Excelsior',
      'FC Den Haag',
      'SBV Excelsior',
    ])
  })

  it('makes a club without an article from the name, and gives it the article when the page links it later', async () => {
    const unlinked = original.programme.replaceAll('[[PEC Zwolle]]', 'PEC Zwolle')

    expect(unlinked).not.toBe(original.programme)

    const { server } = await serve({ programme: unlinked })
    const report = await importAt(server, first)

    expect(clubLines(report)).toContain("Matches 2026/27: new club 'PEC Zwolle', with no article")
    expect(await database.db.select().from(clubs).where(eq(clubs.name, 'PEC Zwolle'))).toMatchObject([
      { slug: 'pec-zwolle', wikipediaPage: null },
    ])

    const { server: linked } = await serve()
    const later = await importAt(linked, new Date(first.getTime() + hours(1)))

    expect(later).toMatchObject({ clubs: ["article 'PEC Zwolle' for club 'PEC Zwolle'"], matches: { unchanged: 35 } })
    expect(await database.db.select().from(clubs).where(eq(clubs.name, 'PEC Zwolle'))).toMatchObject([
      { slug: 'pec-zwolle', wikipediaPage: 'PEC Zwolle' },
    ])
    expect(await database.db.select().from(clubs)).toHaveLength(18)
  })

  it('finds a club under another spelling that is among its other names, and makes no second club', async () => {
    const [club] = await database.db.insert(clubs).values({ name: 'NEC Nijmegen', slug: 'nec' }).$returningId()

    await database.db.insert(clubNames).values({ clubId: club!.id, name: 'N.E.C.' })

    const { server } = await serve()
    const report = await importAt(server, first)
    const byRound = await clubsByRound()

    expect(byRound.get('Eredivisie|Speelronde 11')).toMatchObject({ club: 'NEC Nijmegen', page: 'N.E.C.', slug: 'nec' })
    expect(clubLines(report)).toHaveLength(17)
    expect(await database.db.select().from(clubs)).toHaveLength(18)
    expect(await database.db.select().from(clubNames).where(eq(clubNames.clubId, club!.id))).toHaveLength(1)
  })

  it('adds a new spelling of a club with the same article to its other names, and logs it', async () => {
    const { server } = await serve()

    await importAt(server, first)

    // The match of ours is written over several lines: `= [[` has a space that the one-line
    // matches of the other clubs lack.
    const renamed = original.programme.replace(
      '= [[Telstar (voetbalclub)|Telstar]]',
      '= [[Telstar (voetbalclub)|Telstar 1963]]',
    )

    expect(renamed).not.toBe(original.programme)

    const { server: later } = await serve({ programme: renamed })
    const report = await importAt(later, new Date(first.getTime() + hours(1)))

    // The club is renamed at once; the name on the old match is a change that waits.
    expect(report).toMatchObject({
      clubs: ["club 'Telstar' is now called 'Telstar 1963'"],
      matches: { held: 1, updated: 0 },
    })
    expect(await database.db.select().from(clubs).where(eq(clubs.slug, 'telstar'))).toMatchObject([
      { name: 'Telstar 1963', wikipediaPage: 'Telstar (voetbalclub)' },
    ])
    expect(await database.db.select().from(clubNames).where(eq(clubNames.name, 'Telstar'))).toHaveLength(1)
    expect(await database.db.select().from(clubs)).toHaveLength(18)
  })

  it('gives a new club the next free slug when another club has the slug', async () => {
    await database.db
      .insert(clubs)
      .values({ name: 'FC Twente (oud)', slug: 'fc-twente', wikipediaPage: 'FC Twente (oud)' })

    const { server } = await serve()
    const report = await importAt(server, first)

    expect((await clubsByRound()).get('Eredivisie|Speelronde 1')).toMatchObject({
      club: 'FC Twente',
      slug: 'fc-twente-2',
    })
    expect(clubLines(report)).toHaveLength(18)
  })

  describe('a club the list of full names knows', () => {
    /** The clubs with Excelsior in the name, and the club of each match against them. */
    async function excelsior() {
      const rows = await database.db
        .select({ club: clubs.name, opponent: matches.opponent, slug: clubs.slug })
        .from(matches)
        .innerJoin(clubs, eq(matches.clubId, clubs.id))
      const names = await database.db
        .select({ club: clubs.name, name: clubNames.name })
        .from(clubNames)
        .innerJoin(clubs, eq(clubNames.clubId, clubs.id))

      return {
        clubs: await database.db.select({ name: clubs.name, slug: clubs.slug }).from(clubs).orderBy(clubs.slug),
        matches: rows.filter((row) => row.opponent.includes('Excelsior') && row.club !== 'Excelsior Maassluis'),
        names,
      }
    }

    it.each([
      ['an article with the short name', '[[Excelsior Rotterdam|Excelsior]]'],
      ['an article with the name of the old club', '[[Excelsior Rotterdam|SBV Excelsior]]'],
      ['the short name with no article', 'Excelsior'],
      ['the old name with no article', 'SBV Excelsior'],
    ])('makes one club of Excelsior Rotterdam from %s, with the full name and the slug of it', async (_name, text) => {
      const spelled = original.programme.replace('[[Excelsior Rotterdam]]', text)

      expect(spelled).not.toBe(original.programme)

      const { server } = await serve({ programme: spelled })
      const report = await importAt(server, first)
      const found = await excelsior()

      // The programme has two matches against the club: the second one keeps its own spelling.
      expect(found.matches).toHaveLength(2)
      expect(found.matches.every((row) => row.club === 'Excelsior Rotterdam')).toBe(true)
      expect(found.matches.every((row) => row.slug === 'excelsior-rotterdam')).toBe(true)
      expect(found.clubs.filter((club) => club.name.startsWith('Excelsior'))).toEqual([
        { name: 'Excelsior Maassluis', slug: 'excelsior-maassluis' },
        { name: 'Excelsior Rotterdam', slug: 'excelsior-rotterdam' },
      ])
      expect(found.names).toEqual(
        expect.arrayContaining([
          { club: 'Excelsior Rotterdam', name: 'Excelsior' },
          { club: 'Excelsior Rotterdam', name: 'SBV Excelsior' },
        ]),
      )
      expect(found.names.filter((row) => row.club === 'Excelsior Rotterdam')).toHaveLength(2)
      expect(clubLines(report)).toHaveLength(18)
      expect(formatMatchImportReport(report)).toContain("new name 'SBV Excelsior' for club 'Excelsior Rotterdam'")
    })

    it('keeps Excelsior Maassluis apart from Excelsior Rotterdam', async () => {
      const { server } = await serve({
        programme: original.programme.replace('[[Excelsior Rotterdam]]', 'Excelsior'),
      })

      await importAt(server, first)

      const byRound = await clubsByRound()

      expect(byRound.get('KNVB Beker|Eerste ronde')).toMatchObject({
        club: 'Excelsior Maassluis',
        slug: 'excelsior-maassluis',
      })
      expect(await database.db.select().from(clubs).where(eq(clubs.slug, 'excelsior'))).toEqual([])
    })

    /** Excelsior as an earlier import made it: two clubs, each with older matches. */
    async function excelsiorTwice() {
      const older = (opponent: string, round: string, matchDate: string) => ({
        competition: 'Eredivisie' as const,
        home: true,
        kickoffAt: new Date(`${matchDate}T18:45:00Z`),
        matchDate,
        opponent,
        round,
        season: '2025/26',
        status: 'scheduled' as const,
      })

      await database.db
        .insert(matches)
        .values(
          await withClubs(database.db, [
            older('Excelsior', 'Speelronde 3', '2025-08-24'),
            older('Excelsior', 'Speelronde 20', '2026-01-18'),
            older('Excelsior Rotterdam', 'Speelronde 9', '2025-10-05'),
          ]),
        )
    }

    const mergeLines = [
      "Clubs: merged club 'Excelsior Rotterdam' into club 'Excelsior'",
      "Clubs: club 'Excelsior' is now called 'Excelsior Rotterdam'",
      "Clubs: slug of club 'Excelsior Rotterdam' is now 'excelsior-rotterdam'",
      "Clubs: new name 'SBV Excelsior' for club 'Excelsior Rotterdam'",
    ]

    it('merges the two clubs of an earlier import before the season is read, and logs it', async () => {
      await excelsiorTwice()

      expect((await excelsior()).clubs.filter((club) => club.name.startsWith('Excelsior'))).toEqual([
        { name: 'Excelsior', slug: 'excelsior' },
        { name: 'Excelsior Rotterdam', slug: 'excelsior-rotterdam' },
      ])

      const lines = await repairKnownClubs(database.db, fetcherFor([]), null)
      const found = await excelsior()

      expect(lines).toEqual(mergeLines)
      expect(found.clubs.filter((club) => club.name.startsWith('Excelsior'))).toEqual([
        { name: 'Excelsior Rotterdam', slug: 'excelsior-rotterdam' },
      ])
      expect(found.matches).toHaveLength(3)
      expect(found.matches.every((row) => row.club === 'Excelsior Rotterdam')).toBe(true)
      expect(found.names).toEqual(expect.arrayContaining([{ club: 'Excelsior Rotterdam', name: 'Excelsior' }]))

      // The read after it finds the clubs right: no match of the season counts as updated.
      const { server } = await serve()

      expect(await importAt(server, first)).toMatchObject({
        clubs: expect.not.arrayContaining([expect.stringContaining('merged')]),
        matches: { added: 35, updated: 0 },
      })
    })

    it('merges the two clubs when the season cannot be read, and the run goes on', async () => {
      await excelsiorTwice()

      const { server } = await serve({ programme: 'Een kale pagina' })
      const lines: string[] = []
      const code = await runImport(database.url, {
        clock: () => first,
        makeFetcher: () => fetcherFor([server]),
        wikipediaOrigin: server.origin,
        write: (line) => lines.push(line),
      })
      const found = await excelsior()

      expect(code).toBe(0)
      expect(lines.filter((line) => /^(Clubs|Matches)/u.test(line))).toEqual([
        ...mergeLines,
        expect.stringContaining('Matches 2026/27: warning, nothing changed and the last good copy stays'),
      ])
      expect(found.clubs.filter((club) => club.name.startsWith('Excelsior'))).toEqual([
        { name: 'Excelsior Rotterdam', slug: 'excelsior-rotterdam' },
      ])
      expect(found.matches).toHaveLength(3)
      expect(found.matches.every((row) => row.club === 'Excelsior Rotterdam')).toBe(true)
    })

    it('makes a warning of a repair that fails, on the health of the season, and does not throw', async () => {
      await excelsiorTwice()

      const failing = Object.create(database.db, {
        transaction: { value: () => Promise.reject(new Error('Deadlock found when trying to get lock')) },
      }) as typeof database.db
      const warning = 'clubs not repaired: Deadlock found when trying to get lock'

      expect(await repairKnownClubs(failing, fetcherFor([]), null, () => first)).toEqual([`Clubs: warning, ${warning}`])
      expect(await database.db.select().from(matchImports)).toEqual([
        expect.objectContaining({ lastWarning: warning, lastWarningAt: first, season: '2026/27' }),
      ])
      // Nothing was merged, and the next run tries again.
      expect((await excelsior()).clubs.filter((club) => club.name.startsWith('Excelsior'))).toHaveLength(2)

      // The health of a season that was read stays, and the warning is added to it.
      const { server } = await serve()

      await importAt(server, first)

      const later = new Date(first.getTime() + hours(2))

      expect(await repairKnownClubs(failing, fetcherFor([]), null, () => later)).toEqual([`Clubs: warning, ${warning}`])

      const [health] = await database.db.select().from(matchImports)

      expect(health).toMatchObject({ lastOutcome: 'imported', lastSuccessAt: first, lastWarningAt: later })
    })

    it('changes nothing when it reads again', async () => {
      await excelsiorTwice()

      const { server } = await serve()

      await importAt(server, first)

      const before = await excelsior()
      const again = await importAt(server, new Date(first.getTime() + hours(1)))

      expect(again).toMatchObject({ clubs: [], matches: { added: 0, unchanged: 35, updated: 0 } })
      expect(await excelsior()).toEqual(before)
    })

    it('gives the clubs of the old final rankings their spellings, and keeps their names and addresses (#1964)', async () => {
      const current = [
        { name: 'NAC Breda', slug: 'nac-breda', wikipediaPage: 'NAC Breda' },
        { name: 'RKC Waalwijk', slug: 'rkc-waalwijk', wikipediaPage: 'RKC Waalwijk' },
        { name: 'SC Cambuur', slug: 'sc-cambuur', wikipediaPage: 'SC Cambuur' },
        { name: 'ADO Den Haag', slug: 'ado-den-haag', wikipediaPage: 'ADO Den Haag' },
        { name: 'Heracles Almelo', slug: 'heracles-almelo', wikipediaPage: 'Heracles Almelo' },
        { name: 'RBC Roosendaal', slug: 'rbc-roosendaal', wikipediaPage: 'RBC (voetbalclub)' },
        { name: 'TOP Oss', slug: 'top-oss', wikipediaPage: 'TOP Oss' },
        { name: 'FC Den Bosch', slug: 'fc-den-bosch', wikipediaPage: null },
        { name: 'Haarlem', slug: 'haarlem', wikipediaPage: null },
      ]
      const clubRows = () =>
        database.db
          .select({ id: clubs.id, name: clubs.name, slug: clubs.slug, wikipediaPage: clubs.wikipediaPage })
          .from(clubs)
          .orderBy(clubs.id)
      const nameRows = () =>
        database.db
          .select({ club: clubs.name, name: clubNames.name })
          .from(clubNames)
          .innerJoin(clubs, eq(clubNames.clubId, clubs.id))
          .orderBy(clubs.id, clubNames.name)

      await database.db.insert(clubs).values(current)

      const before = await clubRows()
      const lines = await repairKnownClubs(database.db, fetcherFor([]), null)

      expect(lines).toEqual([
        "Clubs: new name 'NAC' for club 'NAC Breda'",
        "Clubs: new name 'RKC' for club 'RKC Waalwijk'",
        "Clubs: new name 'Cambuur Leeuwarden' for club 'SC Cambuur'",
        "Clubs: new name 'FC Den Haag' for club 'ADO Den Haag'",
        "Clubs: new name 'Heracles '74' for club 'Heracles Almelo'",
        "Clubs: new name 'SC Heracles '74' for club 'Heracles Almelo'",
        "Clubs: new name 'RBC' for club 'RBC Roosendaal'",
        "Clubs: new name 'TOP' for club 'TOP Oss'",
        "Clubs: new name 'BVV Den Bosch' for club 'FC Den Bosch'",
        "Clubs: new name 'FC Haarlem' for club 'Haarlem'",
      ])
      // No club is merged, renamed or moved to another address.
      expect(await clubRows()).toEqual(before)
      expect(await nameRows()).toEqual([
        { club: 'NAC Breda', name: 'NAC' },
        { club: 'RKC Waalwijk', name: 'RKC' },
        { club: 'SC Cambuur', name: 'Cambuur Leeuwarden' },
        { club: 'ADO Den Haag', name: 'FC Den Haag' },
        { club: 'Heracles Almelo', name: "Heracles '74" },
        { club: 'Heracles Almelo', name: "SC Heracles '74" },
        { club: 'RBC Roosendaal', name: 'RBC' },
        { club: 'TOP Oss', name: 'TOP' },
        { club: 'FC Den Bosch', name: 'BVV Den Bosch' },
        { club: 'Haarlem', name: 'FC Haarlem' },
      ])

      const names = await nameRows()

      expect(await repairKnownClubs(database.db, fetcherFor([]), null)).toEqual([])
      expect(await clubRows()).toEqual(before)
      expect(await nameRows()).toEqual(names)
    })
  })

  it("makes Dordrecht '90 and FC Dordrecht one club, FC Dordrecht, with the four matches (#2044)", async () => {
    const meeting = (opponent: string, season: string, round: number, matchDate: string) => ({
      competition: 'Eredivisie' as const,
      home: true,
      kickoffAt: new Date(`${matchDate}T18:45:00Z`),
      matchDate,
      opponent,
      round: `Speelronde ${round}`,
      season,
      status: 'scheduled' as const,
    })

    // Only FC Dordrecht has an article: the club of the old fansite has none. SVV, which
    // Dordrecht'90 merged with in 1991, stays a club of its own.
    await database.db
      .insert(clubs)
      .values([{ name: 'FC Dordrecht', slug: 'fc-dordrecht', wikipediaPage: 'FC Dordrecht' }])
    await database.db
      .insert(matches)
      .values(
        await withClubs(database.db, [
          meeting("Dordrecht '90", '1994/95', 1, '1994-11-12'),
          meeting("Dordrecht '90", '1994/95', 2, '1995-04-15'),
          meeting('FC Dordrecht', '2014/15', 1, '2014-08-09'),
          meeting('FC Dordrecht', '2014/15', 2, '2015-01-30'),
          meeting('SVV', '1990/91', 1, '1990-09-01'),
        ]),
      )

    await repairKnownClubs(database.db, fetcherFor([]), null)

    const rows = await database.db
      .select({ club: clubs.name, slug: clubs.slug })
      .from(matches)
      .innerJoin(clubs, eq(matches.clubId, clubs.id))

    expect(rows.filter((row) => row.club === 'FC Dordrecht')).toHaveLength(4)
    expect((await database.db.select().from(clubs)).map((club) => club.name).toSorted()).toEqual([
      'FC Dordrecht',
      'SVV',
    ])
    expect(await database.db.select({ name: clubNames.name }).from(clubNames)).toEqual([{ name: "Dordrecht '90" }])
  })

  it('writes nothing about a club in the log when the read fails, and makes no club', async () => {
    const { server } = await serve({ programme: 'Een kale pagina' })

    expect(await importAt(server, first)).toMatchObject({ kind: 'error' })
    expect(await database.db.select().from(clubs)).toEqual([])
  })

  it('moves a match to another club when the page links another article, and counts it as updated', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const relinked = original.programme.replace('= [[AZ (voetbalclub)|AZ]]', '= [[AZ (2)|AZ]]')

    expect(relinked).not.toBe(original.programme)

    const { server: later } = await serve({ programme: relinked })
    const report = await importAt(later, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ matches: { unchanged: 34, updated: 1 } })
    expect((await clubsByRound()).get('Eredivisie|Speelronde 5')).toMatchObject({
      page: 'AZ (2)',
      slug: 'az-2',
    })
  })
})

describe('the lines of a report', () => {
  it('cleans text from Wikipedia of control characters, in a warning as in an error', () => {
    const counts = { added: 0, held: 0, removed: 0, unchanged: 1, updated: 1 }
    const warning = 'the result of Speelronde 1 (Eredivisie) changed\u001b[31m from x\nto y'
    const imported = formatMatchImportReport({
      clubs: [],
      kind: 'imported',
      matches: counts,
      persons: [],
      results: { added: 3, removed: 0, unchanged: 0, updated: 1 },
      season,
      standings: 18,
      validOn: '2026-10-24',
      warnings: [warning],
    })
    const failed = formatMatchImportReport({ kind: 'error', message: 'a\u001bb\nc', season })

    expect(imported.split('\n')).toHaveLength(3)
    expect(imported).not.toContain('\u001b')
    expect(failed.split('\n')).toHaveLength(1)
    expect(failed).not.toContain('\u001b')
  })
})

describe('a result that changes', () => {
  /** The match of round 1 ends 1-1 instead of 1-0, and the scorers and the table agree. */
  function drawn(pages: Pages, minute = 88) {
    return {
      programme: pages.programme
        .replace('|score = 1 – 0', '|score = 1 – 1')
        .replace('{{goal|52}}\n|goals2 =', `{{goal|52}}\n|goals2 = {{goal|${minute}}} [[Test Speler|Speler]]`),
      standings: pages.standings
        .replace(
          '|win_HEE=4 |draw_HEE=3 |loss_HEE=3 |gf_HEE=18 |ga_HEE=13',
          '|win_HEE=3 |draw_HEE=4 |loss_HEE=3 |gf_HEE=18 |ga_HEE=14',
        )
        .replace(
          '|win_TWE=6 |draw_TWE=2 |loss_TWE=2 |gf_TWE=19 |ga_TWE=10',
          '|win_TWE=6 |draw_TWE=3 |loss_TWE=1 |gf_TWE=20 |ga_TWE=10',
        ),
    }
  }

  /** Round 1 was played on 9 August 2026, and this is half an hour after it ended. */
  const roundOne = new Date('2026-08-09T17:30:00Z')
  const after = (at: Date, ...spans: number[]) => new Date(at.getTime() + spans.reduce((sum, span) => sum + span, 0))
  const days = (count: number) => count * 24 * hours(1)
  const roundOneRow = async () => (await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1')))[0]
  const changes = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))

  it('takes a correction of a few hours old over, with a warning, and keeps it in match_changes', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))

    const at = after(roundOne, hours(3))
    const report = await importAt(server, at)

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { held: 0, updated: 1 },
      warnings: [
        'Speelronde 1 (Eredivisie): the result changed after 3 hours, from sc Heerenveen 1-0 FC Twente to sc Heerenveen 1-1 FC Twente',
      ],
    })
    expect(formatMatchImportReport(report)).toContain('Matches 2026/27: warning, Speelronde 1 (Eredivisie): the result')
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 1, goalsFor: 1, resultSetAt: at })
    expect(await changes()).toMatchObject([
      {
        changed: 'result, goals',
        class: 'improvement',
        decidedAt: at,
        firstSeenAt: at,
        newValue: expect.stringContaining('1-1'),
        oldValue: expect.stringContaining('1-0'),
        resolution: 'applied',
        round: 'Speelronde 1',
        status: 'accepted',
      },
    ])
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({
      lastWarning: expect.stringContaining('from sc Heerenveen 1-0 FC Twente to sc Heerenveen 1-1 FC Twente'),
    })
  })

  it('does not move the day a result was first seen when only the time changes', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    pages.programme = pages.programme.replace(
      '|time = 16:45 uur\n|team1 = [[sc Heerenveen]]\n|score = 1 – 0',
      '|time = 17:00 uur\n|team1 = [[sc Heerenveen]]\n|score = 1 – 0',
    )
    await importAt(server, after(roundOne, hours(1)))

    expect(await roundOneRow()).toMatchObject({ kickoffAt: new Date('2026-08-09T15:00:00Z'), resultSetAt: roundOne })
  })

  it('holds a change that comes more than a day after the result was first seen', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))

    const report = await importAt(server, after(roundOne, hours(30)))

    expect(report).toMatchObject({ matches: { held: 1, unchanged: 34, updated: 0 } })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 0, goalsFor: 1, resultSetAt: roundOne })
    expect(await changes()).toMatchObject([
      { class: 'suspicious', reason: 'the result changed after 30 hours', status: 'pending', timesSeen: 1 },
    ])
  })

  it('holds a result that changes after four days, keeps the old one, and says so', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))

    const at = after(roundOne, days(4))
    const report = await importAt(server, at)

    expect(report).toMatchObject({
      kind: 'imported',
      matches: { held: 1, updated: 0 },
      warnings: [
        'held, Speelronde 1 (Eredivisie): the result changed after 4 days, from sc Heerenveen 1-0 FC Twente to sc Heerenveen 1-1 FC Twente',
      ],
    })
    expect(formatMatchImportReport(report)).toContain('1 held;')
    expect(formatMatchImportReport(report)).toContain('warning, held, Speelronde 1 (Eredivisie)')
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 0, goalsFor: 1, resultSetAt: roundOne })
    expect(await scorersOf('Speelronde 1')).toHaveLength(1)
    expect(await changes()).toMatchObject([
      {
        changed: 'result, goals',
        class: 'suspicious',
        decidedAt: null,
        firstSeenAt: at,
        lastSeenAt: at,
        newValue: expect.stringContaining('1-1'),
        oldValue: expect.stringContaining('1-0'),
        reason: 'the result changed after 4 days',
        resolution: null,
        status: 'pending',
        timesSeen: 1,
      },
    ])
  })

  it('takes a held change over when the page keeps it for seven days, and not before', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))

    const heldAt = after(roundOne, days(4))

    await importAt(server, heldAt)
    expect(await importAt(server, after(heldAt, days(7), -hours(1)))).toMatchObject({
      matches: { held: 1, updated: 0 },
    })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 0, goalsFor: 1 })
    expect(await changes()).toMatchObject([{ status: 'pending', timesSeen: 2 }])

    const takenAt = after(heldAt, days(7))
    const report = await importAt(server, takenAt)

    expect(report).toMatchObject({ matches: { held: 0, unchanged: 34, updated: 1 }, warnings: [] })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 1, goalsFor: 1, resultSetAt: takenAt })
    expect(await scorersOf('Speelronde 1')).toHaveLength(2)
    expect(await changes()).toMatchObject([{ decidedAt: takenAt, resolution: 'stood', status: 'accepted' }])
  })

  it('drops a held change when Wikipedia puts the old result back', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)

    const edited = { ...pages }

    Object.assign(pages, drawn(pages))
    await importAt(server, after(roundOne, days(4)))
    Object.assign(pages, edited)

    const at = after(roundOne, days(5))

    expect(await importAt(server, at)).toMatchObject({ matches: { held: 0, unchanged: 35, updated: 0 } })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 0, goalsFor: 1 })
    expect(await changes()).toMatchObject([{ decidedAt: at, resolution: 'reverted', status: 'rejected' }])
  })

  it('starts again when Wikipedia changes the held result into something else', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))
    await importAt(server, after(roundOne, days(4)))
    Object.assign(pages, drawn(pages, 87))

    const at = after(roundOne, days(5))

    await importAt(server, at)
    expect(await changes()).toMatchObject([
      { resolution: 'replaced', status: 'rejected' },
      { firstSeenAt: at, status: 'pending', timesSeen: 1 },
    ])
  })

  it('holds a match that flips back to an earlier value, as a sign of an edit war', async () => {
    const { pages, server } = await serve()
    const original = { ...pages }

    await importAt(server, roundOne)
    Object.assign(pages, drawn(pages))
    await importAt(server, after(roundOne, hours(3)))
    Object.assign(pages, original)

    const report = await importAt(server, after(roundOne, hours(6)))

    expect(report).toMatchObject({
      matches: { held: 1, updated: 0 },
      warnings: [
        expect.stringContaining('held, Speelronde 1 (Eredivisie): the match is back at a value it had before'),
      ],
    })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 1, goalsFor: 1 })
  })

  it('takes everything over the first time a season is read, since nothing stored comes from Wikipedia', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)
    // The made-up matches of the seed are in the database, and no page has been read.
    await database.pool.query('DELETE FROM wikipedia_pages')
    Object.assign(pages, drawn(pages))

    expect(await importAt(server, after(roundOne, days(4)))).toMatchObject({ matches: { held: 0, updated: 1 } })
    expect(await roundOneRow()).toMatchObject({ goalsAgainst: 1, goalsFor: 1 })
    expect(await changes()).toEqual([])
  })

  describe('more matches than six that overwrite what we have', () => {
    /** Moves the kick-off of the first `count` rounds, played long ago, by an hour. */
    function later(programme: string, count: number) {
      let result = programme

      for (let round = 1; round <= count; round++) {
        const block = new RegExp(
          `(== Speelronde ${round} ==\\n\\{\\{Footballbox2\\n\\|date = [^\\n]+\\n\\|time = )(\\d\\d):(\\d\\d)`,
          'u',
        )

        result = result.replace(
          block,
          (_, head: string, hour: string, minute: string) =>
            `${head}${String(Number(hour) + 1).padStart(2, '0')}:${minute}`,
        )
      }

      return result
    }

    it('holds six of them one by one, and the page goes through', async () => {
      const { pages, server } = await serve()

      await importAt(server, first)
      pages.programme = later(pages.programme, 6)

      const report = await importAt(server, after(first, hours(1)))

      expect(report).toMatchObject({ kind: 'imported', matches: { held: 6, unchanged: 29, updated: 0 } })
      expect(await changes()).toHaveLength(6)
    })

    it('counts the changes that wait for the limit, and says the same number everywhere', async () => {
      const { pages, server } = await serve()

      await importAt(server, first)
      pages.programme = later(pages.programme, 3)
      expect(await importAt(server, after(first, hours(1)))).toMatchObject({ matches: { held: 3 } })

      // Three still wait and four more come: seven in all.
      pages.programme = later(original.programme, 7)

      const report = await importAt(server, after(first, hours(2)))

      expect(report).toMatchObject({ kind: 'error', message: expect.stringContaining('7 matches changed at once') })
      expect((await changes()).filter((change) => change.reason.includes('7 matches changed at once'))).toHaveLength(4)
    })

    it('holds the seventh too, and the whole page with them: the last good copy stays', async () => {
      const { pages, server } = await serve()

      await importAt(server, first)

      const stored = await snapshot()

      pages.programme = later(pages.programme, 7)

      const at = after(first, hours(1))
      const report = await importAt(server, at)

      expect(report).toEqual({
        kind: 'error',
        message: expect.stringContaining('7 matches changed at once'),
        season,
      })
      expect(await snapshot()).toEqual(stored)
      expect(await changes()).toMatchObject(
        Array.from({ length: 7 }, () => ({ class: 'suspicious', status: 'pending' })),
      )
      expect((await changes())[0]?.reason).toContain('7 matches changed at once')
      expect(await health()).toMatchObject({ failuresInARow: 1, lastOutcome: 'error' })

      // The changes that wait count: the page stays held while they are on it.
      expect(await importAt(server, after(first, hours(2)))).toMatchObject({
        kind: 'error',
        message: expect.stringContaining('7 matches changed at once'),
      })
      expect(await snapshot()).toEqual(stored)
      expect(await changes()).toMatchObject(Array.from({ length: 7 }, () => ({ status: 'pending', timesSeen: 2 })))

      // After seven days of the same page they are taken over, and the page goes through.
      const taken = await importAt(server, after(at, days(7)))

      expect(taken).toMatchObject({ kind: 'imported', matches: { held: 0, unchanged: 28, updated: 7 } })
      expect(await changes()).toMatchObject(
        Array.from({ length: 7 }, () => ({ resolution: 'stood', status: 'accepted' })),
      )
    })
  })

  it('leaves the last good copy alone when the judgement fails', async () => {
    const { pages, server } = await serve()

    await importAt(server, roundOne)

    const stored = await snapshot()

    Object.assign(pages, drawn(pages))
    await database.pool.query('RENAME TABLE match_changes TO match_changes_away')

    try {
      expect(await importAt(server, after(roundOne, days(4)))).toMatchObject({
        kind: 'error',
        message: expect.stringContaining('database error'),
      })
    } finally {
      await database.pool.query('RENAME TABLE match_changes_away TO match_changes')
    }

    expect(await snapshot()).toEqual(stored)
  })

  describe('a person decides', () => {
    async function held() {
      const { pages, server } = await serve()

      await importAt(server, roundOne)
      Object.assign(pages, drawn(pages))
      await importAt(server, after(roundOne, days(4)))

      return { pages, server }
    }

    it('accepts a change: the match and its scorers become the proposal', async () => {
      await held()

      const at = after(roundOne, days(5))
      const [change] = await changes()
      const decisions = await acceptChanges(database.db, [change?.id ?? 0], at)

      expect(decisions).toMatchObject([{ message: 'accepted', ok: true }])
      expect(await roundOneRow()).toMatchObject({ goalsAgainst: 1, goalsFor: 1, resultSetAt: at })
      expect(await scorersOf('Speelronde 1')).toHaveLength(2)
      expect(await changes()).toMatchObject([{ decidedAt: at, resolution: 'person', status: 'accepted' }])
    })

    it('says so when a change waits no more', async () => {
      await held()

      const [change] = await changes()

      await acceptChanges(database.db, 'all', roundOne)
      expect(await acceptChanges(database.db, [change?.id ?? 0], roundOne)).toEqual([])
      expect(await rejectChanges(database.db, 'all', roundOne)).toEqual([])
    })

    it('rejects a change: the match stays, and the import stays quiet while the page shows the same', async () => {
      const { server } = await held()

      const at = after(roundOne, days(5))

      expect(await rejectChanges(database.db, 'all', at)).toMatchObject([{ message: 'rejected', ok: true }])
      expect(await importAt(server, after(roundOne, days(6)))).toMatchObject({
        matches: { held: 0, unchanged: 35, updated: 0 },
        warnings: [],
      })
      expect(await roundOneRow()).toMatchObject({ goalsAgainst: 0, goalsFor: 1 })
      expect(await changes()).toMatchObject([{ decidedAt: at, resolution: 'person', status: 'rejected' }])
    })

    it('accepts the removal of a match: the match goes with its scorers', async () => {
      const { pages, server } = await serve({ cup: goalsCup })

      await importAt(server, first)
      pages.cup = goalsCup.replaceAll('sc Heerenveen', 'FC Volendam')
      await importAt(server, after(first, hours(1)))
      expect(await acceptChanges(database.db, 'all', after(first, hours(2)))).toHaveLength(4)
      expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toEqual([])
      expect(await scorersOf('Eerste ronde')).toEqual([])
    })
  })
})

describe('the spectators and the referee', () => {
  /** Round 1 was played on 9 August 2026, and this is half an hour after it ended. */
  const roundOne = new Date('2026-08-09T17:30:00Z')
  const after = (at: Date, ...spans: number[]) => new Date(at.getTime() + spans.reduce((sum, span) => sum + span, 0))
  const days = (count: number) => count * 24 * hours(1)
  const roundOneRow = async () => (await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1')))[0]
  const changes = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))
  const emptied = '|attendance = \n|referee ='
  const filled = '|attendance = 21.022\n|referee = [[Sander van der Eijk|Van der Eijk]]'
  /** The programme with these two lines in the box of round 1, the only one with a number. */
  const withFacts = (programme: string, lines: string) => programme.replace('|attendance = 21.022\n|referee =', lines)

  it('stores the number and the full name of a played match, and nothing for a match that is not played', async () => {
    const { server } = await serve({ programme: withFacts(original.programme, filled) })

    expect(await importAt(server, roundOne)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(await roundOneRow()).toMatchObject({
      attendance: 21022,
      referee: 'Sander van der Eijk',
      refereeId: expect.any(Number),
    })

    const others = (await database.db.select().from(matches)).filter((match) => match.round !== 'Speelronde 1')

    expect(others.every((match) => match.referee === null)).toBe(true)
    expect(others.filter((match) => match.status !== 'played').every((match) => match.attendance === null)).toBe(true)
  })

  it('stores an attendance of 0 as 0, which is a match without an audience', async () => {
    const { server } = await serve({ programme: withFacts(original.programme, '|attendance = 0\n|referee =') })

    await importAt(server, roundOne)
    expect(await roundOneRow()).toMatchObject({ attendance: 0, referee: null })
  })

  it('fills in what was empty from the next import, without a warning or a note in match_changes', async () => {
    const { pages, server } = await serve({ programme: withFacts(original.programme, emptied) })

    await importAt(server, roundOne)
    expect(await roundOneRow()).toMatchObject({ attendance: null, referee: null })

    pages.programme = withFacts(original.programme, filled)

    const report = await importAt(server, after(roundOne, days(30)))

    expect(report).toMatchObject({ kind: 'imported', matches: { held: 0, unchanged: 34, updated: 1 }, warnings: [] })
    expect(await roundOneRow()).toMatchObject({ attendance: 21022, referee: 'Sander van der Eijk' })
    expect(await changes()).toEqual([])
    expect(await importAt(server, after(roundOne, days(30), hours(1)))).toMatchObject({
      matches: { unchanged: 35, updated: 0 },
    })
  })

  it('takes a revised attendance over as a correction, with a warning', async () => {
    const { pages, server } = await serve({ programme: withFacts(original.programme, filled) })

    await importAt(server, roundOne)
    pages.programme = withFacts(original.programme, filled.replace('21.022', '21.318'))

    const at = after(roundOne, days(10))
    const report = await importAt(server, at)

    expect(report).toMatchObject({
      matches: { held: 0, updated: 1 },
      warnings: ['Speelronde 1 (Eredivisie): the attendance was revised'],
    })
    expect(await roundOneRow()).toMatchObject({ attendance: 21318 })
    expect(await changes()).toMatchObject([
      {
        changed: 'attendance',
        class: 'improvement',
        newValue: expect.stringContaining('21318 spectators'),
        oldValue: expect.stringContaining('21022 spectators'),
        status: 'accepted',
      },
    ])
  })

  it('holds another referee for a match of days ago, and takes it over when the page keeps it', async () => {
    const { pages, server } = await serve({ programme: withFacts(original.programme, filled) })

    await importAt(server, roundOne)
    pages.programme = withFacts(
      original.programme,
      filled.replace('Sander van der Eijk|Van der Eijk', 'Danny Makkelie|Makkelie'),
    )

    const heldAt = after(roundOne, days(4))

    expect(await importAt(server, heldAt)).toMatchObject({
      matches: { held: 1, updated: 0 },
      warnings: ['held, Speelronde 1 (Eredivisie): the referee of a match played 4 days ago changed'],
    })
    expect(await roundOneRow()).toMatchObject({ referee: 'Sander van der Eijk' })
    expect(await changes()).toMatchObject([{ changed: 'referee', class: 'suspicious', status: 'pending' }])

    expect(await importAt(server, after(heldAt, days(7)))).toMatchObject({ matches: { held: 0, updated: 1 } })
    expect(await roundOneRow()).toMatchObject({ referee: 'Danny Makkelie' })
  })

  it('keeps a number that goes from the page for as long as it waits', async () => {
    const { pages, server } = await serve({ programme: withFacts(original.programme, filled) })

    await importAt(server, roundOne)
    pages.programme = withFacts(original.programme, emptied)

    expect(await importAt(server, after(roundOne, hours(2)))).toMatchObject({
      matches: { held: 1, updated: 0 },
      warnings: ['held, Speelronde 1 (Eredivisie): the attendance of a played match is no longer on the page'],
    })
    expect(await roundOneRow()).toMatchObject({ attendance: 21022, referee: 'Sander van der Eijk' })
  })

  it('imports a match whose number or name it cannot read, with a warning and without them', async () => {
    const { server } = await serve({
      programme: withFacts(original.programme, '|attendance = ongeveer 21.000\n|referee = {{x}}'),
    })

    const report = await importAt(server, roundOne)

    expect(report).toMatchObject({
      kind: 'imported',
      warnings: [
        'Speelronde 1 (Eredivisie) the attendance is not a number we can use and the referee is not a name we can use',
      ],
    })
    expect(await roundOneRow()).toMatchObject({ attendance: null, goalsFor: 1, referee: null, status: 'played' })
  })
})

describe('a read that fails a check or a page that has changed', () => {
  const failures: [string, (pages: Pages) => Partial<Pages>, string][] = [
    [
      'a result the table does not know',
      (pages) => ({ programme: pages.programme.replace('|score = 1 – 0', '|score = 2 – 0') }),
      'the row of sc Heerenveen',
    ],
    [
      'a match of ours missing from the programme',
      (pages) => ({ programme: pages.programme.replace('[[sc Heerenveen]]', '[[FC Volendam]]') }),
      'the league has 33 matches for sc Heerenveen, not 34',
    ],
    [
      'a number in the table that unbalances it',
      (pages) => ({ standings: pages.standings.replace('|gf_AJA=29', '|gf_AJA=30') }),
      'over the table the goals for are not the goals against',
    ],
    [
      'a win in the table without a loss',
      (pages) => ({ standings: pages.standings.replace('|win_AJA=6', '|win_AJA=7') }),
      'over the table the wins are not the losses',
    ],
    [
      'a table with one club less',
      (pages) => ({ standings: pages.standings.replace('WIL', 'WIL2').replace(', WIL2', '') }),
      'the table has 17 clubs, not 18',
    ],
    [
      'a template that is gone from the table',
      (pages) => ({ standings: pages.standings.replace('Sports table', 'Stand') }),
      'the league table has no Sports table template',
    ],
    [
      'a template that is gone from the programme',
      (pages) => ({ programme: pages.programme.replaceAll('Footballbox2', 'Wedstrijd') }),
      'the programme has no Footballbox2 templates',
    ],
    [
      'a template that is gone from the cup page',
      (pages) => ({ cup: pages.cup.replaceAll('Footballbox2', 'Wedstrijd') }),
      'the cup page has no Footballbox2 templates, and we have cup matches from it',
    ],
    [
      'a played match with a date we do not know',
      (pages) => ({ programme: pages.programme.replace('|date = 22 augustus 2026', '|date = eind augustus') }),
      'has a date we do not know',
    ],
  ]

  it.each(failures)(
    'leaves the last good copy, writes a warning with the reason and counts the failure: %s',
    async (_name, change, reason) => {
      const { pages, server } = await serve()

      await importAt(server, first)

      const before = await snapshot()

      Object.assign(pages, change(pages))

      const report = await importAt(server, new Date(first.getTime() + hours(1)))

      expect(report.kind).toBe('error')
      expect(formatMatchImportReport(report)).toContain(
        `Matches 2026/27: warning, nothing changed and the last good copy stays: `,
      )
      expect(formatMatchImportReport(report)).toContain(reason)
      expect(await snapshot()).toEqual(before)
      expect((await database.db.select().from(matchImports))[0]).toMatchObject({
        failuresInARow: 1,
        lastOutcome: 'error',
        lastSuccessAt: first,
      })
    },
  )

  it('reads a cup page without templates as no cup matches, and replaces a made-up cup tie of the seed', async () => {
    const { server } = await serve({ cup: 'Het schema volgt na de loting.' })

    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'KNVB Beker',
          home: false,
          kickoffAt: first,
          matchDate: '2026-10-25',
          opponent: 'SV Proefdorp',
          round: 'Tweede ronde',
          season,
          status: 'scheduled',
        },
      ]),
    )

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 34, removed: 1 } })
    expect(await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))).toEqual([])
    // Still no template an hour later: that is the page we know, and the import carries on.
    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({ kind: 'imported' })
  })

  it('leaves the last good copy when a page cannot be read', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await snapshot()
    const gone = await startServer({ '/robots.txt': reply(200, '') })

    servers.push(gone)

    const report = await importAt(gone, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'error', message: expect.stringContaining('Wedstrijden: HTTP 404') })
    expect(await snapshot()).toEqual(before)
  })

  it('reads the programme and the table under the title without the addition when the first title is not a page', async () => {
    const [, programmeTitle = ''] = pageCandidates('2026/27').programme
    const [, standingsTitle = ''] = pageCandidates('2026/27').standings
    const server = await startServer({
      ...articleRoutes([original.cup, original.programme, original.standings]),
      '/robots.txt': reply(200, ''),
      ...route('2026/27', 'cup', reply(200, original.cup, wiki)),
      [pageUrl('', programmeTitle)]: reply(200, original.programme, wiki),
      [pageUrl('', standingsTitle)]: reply(200, original.standings, wiki),
    })

    servers.push(server)

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported' })
    expect(pageRequests(server)).toContain(pageUrl('', pageTitles('2026/27').standings))
    expect((await database.db.select().from(wikipediaPages)).map((page) => page.title).sort()).toEqual(
      [pageTitles('2026/27').cup, programmeTitle, standingsTitle].sort(),
    )
  })

  it('names every title it tried when none of them is a page, and keeps what it had', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await snapshot()
    const [preferred, other] = pageCandidates('2026/27').programme
    const gone = await startServer({ '/robots.txt': reply(200, '') })

    servers.push(gone)

    const report = await importAt(gone, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({
      kind: 'error',
      message: expect.stringContaining(`none of the pages ${preferred} or ${other} exists`),
    })
    expect(await snapshot()).toEqual(before)
  })

  it('does not read a page that robots.txt closes, and counts no failure', async () => {
    const { server } = await serve({}, { robots: 'User-agent: *\nDisallow: /wiki/' })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'blocked-by-robots' })
    expect(pageRequests(server)).toEqual([])
    expect(await database.db.select().from(matches)).toEqual([])
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({
      failuresInARow: 0,
      lastOutcome: 'blocked-by-robots',
    })
  })

  it('writes nothing of the first page when the last one fails: all or nothing', async () => {
    const { server } = await serve({ cup: null })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'error', message: expect.stringContaining('HTTP 404') })
    expect(await snapshot()).toEqual({ leagueResults: [], matches: [], pages: [], standings: [] })
  })

  it('waits as long as Wikipedia asks, and counts it as no failure', async () => {
    const { server: ok } = await serve()
    const busy = await startServer({
      '/robots.txt': reply(200, ''),
      ...route(season, 'programme', reply(429, 'Te druk', { 'Retry-After': '120' })),
    })

    servers.push(busy)

    const report = await importAt(busy, first)

    expect(report).toMatchObject({ kind: 'wait', retryAfterSeconds: 120 })
    expect(formatMatchImportReport(report)).toBe('Matches 2026/27: not read, Wikipedia asks us to wait 120 seconds')
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({
      failuresInARow: 0,
      lastOutcome: 'wait',
      retryAt: new Date(first.getTime() + 120 * 1000),
    })
    expect(await importAt(busy, new Date(first.getTime() + 60 * 1000))).toMatchObject({ kind: 'postponed' })
    expect(await importAt(ok, new Date(first.getTime() + 180 * 1000))).toMatchObject({ kind: 'imported' })
  })
})

describe('seasons', () => {
  const oldMatch = {
    competition: 'Eredivisie',
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    kickoffAt: new Date('2026-05-10T14:30:00Z'),
    matchDate: '2026-05-10',
    opponent: 'FC Groningen',
    resultSetAt: new Date('2026-05-10T16:30:00Z'),
    round: 'Speelronde 34',
    season: '2025/26',
    stadium: 'Abe Lenstra Stadion',
    status: 'played',
  } as const

  it('leaves the rows of an earlier season as they are when a new season starts', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await database.db.insert(matches).values(await withClubs(database.db, [oldMatch]))
    await database.db.insert(standings).values({
      club: 'sc Heerenveen',
      drawn: 5,
      goalDifference: 9,
      goalsAgainst: 40,
      goalsFor: 49,
      lost: 10,
      played: 34,
      points: 56,
      position: 7,
      season: '2025/26',
      validOn: '2026-05-10',
      won: 19,
    })

    const before = await snapshot()
    const kept = (rows: Awaited<ReturnType<typeof snapshot>>) => ({
      matches: rows.matches.filter((match) => match.season === '2026/27'),
      standings: rows.standings.filter((row) => row.season === '2026/27'),
    })
    // The next season starts on 1 July 2027. The pages of 2027/28 hold the same text here.
    const report = await importAt(server, new Date('2027-07-02T12:00:00Z'))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 }, season: '2027/28' })

    const after = await snapshot()

    expect(after.matches.filter((match) => match.season !== '2027/28')).toEqual(before.matches)
    expect(after.standings.filter((row) => row.season !== '2027/28')).toEqual(before.standings)
    expect(kept(after)).toEqual(kept(before))
    expect(after.matches.filter((match) => match.season === '2027/28')).toHaveLength(35)
    expect(after.standings.filter((row) => row.season === '2027/28')).toHaveLength(18)
  })

  it('reads and replaces only the current season, also when an earlier season has a round with the same name', async () => {
    await database.db.insert(matches).values(await withClubs(database.db, [oldMatch]))

    const { server } = await serve()

    await importAt(server, first)
    await importAt(server, new Date(first.getTime() + hours(1)))

    expect(await database.db.select().from(matches).where(eq(matches.season, '2025/26'))).toHaveLength(1)
    expect(
      await database.db
        .select()
        .from(matches)
        .where(and(eq(matches.season, '2025/26'), eq(matches.round, 'Speelronde 34'))),
    ).toMatchObject([{ goalsFor: 2, opponent: 'FC Groningen' }])
  })

  it('refuses a match with a result that is not played, or a played match without a result', async () => {
    const values = (await withClubs(database.db, [oldMatch]))[0]!

    await expect(database.db.insert(matches).values({ ...values, goalsFor: null })).rejects.toThrow()
    await expect(database.db.insert(matches).values({ ...values, status: 'scheduled' })).rejects.toThrow()
    await expect(database.db.insert(matches).values({ ...values, dateText: null, kickoffAt: null })).rejects.toThrow()
  })
})

describe('the import command', () => {
  /** Puts a source with a feed in the register. */
  async function addFeed(handler: Handler) {
    const server = await startServer({ '/rss/': handler })

    servers.push(server)

    const [source] = await database.db
      .insert(sources)
      .values({ domain: 'krant.test', kind: 'news', name: 'Krant' })
      .$returningId()

    await database.db.insert(feeds).values({ sourceId: source?.id ?? 0, url: `${server.origin}/rss/` })

    return server
  }

  const rss =
    '<?xml version="1.0"?><rss version="2.0"><channel><title>T</title><item><title>Kop</title><link>https://krant.test/1</link><guid>g1</guid></item></channel></rss>'

  async function run(wikipedia: TestServer, feed: TestServer) {
    const lines: string[] = []

    // These tests are not about the list of players: it was read an hour ago.
    await database.db
      .insert(playerListTitles)
      .values({ readAt: new Date(first.getTime() - 3600_000), title: 'Gerrit Abma' })
      .onDuplicateKeyUpdate({ set: { readAt: new Date(first.getTime() - 3600_000) } })

    // These tests are about the matches: the squad waits for its hour and says nothing.
    await database.db
      .insert(squadImports)
      .values({ lastOutcome: 'imported', retryAt: new Date('2099-01-01T00:00:00Z'), season })
      .onDuplicateKeyUpdate({ set: { retryAt: new Date('2099-01-01T00:00:00Z') } })
    const code = await runImport(database.url, {
      clock: () => first,
      makeFetcher: (robots) => fetcherFor([feed, wikipedia], { robots }),
      wikipediaOrigin: wikipedia.origin,
      write: (line) => lines.push(line),
    })

    return { code, lines }
  }

  it('imports the matches after the feeds, in the same run', async () => {
    const feed = await addFeed(reply(200, rss, { 'Content-Type': 'text/xml' }))
    const { server } = await serve()

    const { code, lines } = await run(server, feed)

    expect(code).toBe(0)
    expect(
      lines
        .flatMap((line) => line.split('\n'))
        // The articles of the made-up clubs have no selection: a line each (#1541).
        .filter((line) => !/: (new (club|name) |persons: )|^Club squads: warning, /u.test(line)),
    ).toEqual([
      expect.stringContaining('1 new, 0 updated, 0 unchanged, 0 skipped'),
      'Matches 2026/27: 35 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-10-24',
      'Matches 2026/27: league results of all clubs: 90 new, 0 updated, 0 unchanged, 0 removed',
      expect.stringMatching(/^Matches 2026\/27: 10 players added from a goal: Luca Oyen, /u),
      // The ten players get the address of their page (#1079).
      'Player addresses: 10 new',
      // The last step: the score at half-time follows from the goals (#2360).
      'Scores at half-time from the goals: 10 filled, 0 refreshed, 0 emptied.',
    ])
    expect(await database.db.select().from(items)).toHaveLength(1)
    expect(
      (await database.db.select().from(matches)).filter((match) => match.halfTimeSource === 'doelpunten'),
    ).toHaveLength(10)
  })

  it('still reads the feeds when the matches fail, and does not fail the run for it', async () => {
    const feed = await addFeed(reply(200, rss, { 'Content-Type': 'text/xml' }))
    const { server } = await serve({ programme: 'Een kale pagina' })

    const { code, lines } = await run(server, feed)

    expect(code).toBe(0)
    expect(lines[1]).toContain('Matches 2026/27: warning, nothing changed and the last good copy stays')
    expect(await database.db.select().from(items)).toHaveLength(1)
    expect(await database.db.select().from(matches)).toEqual([])
  })

  it('still reads the matches when a feed fails, and exits with 1 for the feed', async () => {
    const feed = await addFeed(reply(500, 'Kapot'))
    const { server } = await serve()

    const { code } = await run(server, feed)

    expect(code).toBe(1)
    expect(await database.db.select().from(matches)).toHaveLength(35)
  })

  it('does not print a line when the hour is not over yet', async () => {
    const feed = await addFeed(reply(200, rss, { 'Content-Type': 'text/xml' }))
    const { server } = await serve()

    await run(server, feed)

    const { lines } = await run(server, feed)

    expect(lines).toHaveLength(1)
  })
})

describe('the status', () => {
  async function status(at: Date) {
    const lines: string[] = []
    const code = await showStatus(database.url, { clock: () => at, write: writeWithoutCoverage(lines) })

    return { code, text: lines.join('\n') }
  }

  it('says that the matches have not been read yet', async () => {
    const { code, text } = await status(first)

    expect(code).toBe(0)
    expect(text).toContain('Matches 2026/27 (Wikipedia): not read yet')
  })

  it('shows how many goals of ours have no player, and whose they are, and no more once they are linked', async () => {
    // A scorer with a link becomes a player (#1024), so these two are named without one.
    const unlinked = ['Braude', 'Courtens']
    const { server } = await serve({
      cup: withoutLinks(original.cup, unlinked),
      programme: withoutLinks(original.programme, unlinked),
    })

    await importAt(server, first)
    expect((await status(first)).text.split('\n').filter((line) => line.startsWith('  goals of ours'))).toEqual([
      '  goals of ours without a player: 4 of 20 (Braude, Courtens)',
    ])

    // The squad has the two now. The other scorers are players already, made from their goals.
    await database.db.insert(players).values(
      ['Oliver Braude', 'Nolhan Courtens'].map((name) => ({
        position: 'aanvaller' as const,
        searchTerm: name,
        season: '2026/27',
        sourceName: name,
        wikipediaPage: name,
      })),
    )
    await importAt(server, new Date(first.getTime() + hours(1)))

    const { text } = await status(new Date(first.getTime() + hours(1)))

    expect(text.split('\n').filter((line) => line.includes('goals of ours'))).toEqual([
      '  goals of ours without a player: 0 of 20',
    ])
  })

  it('shows the names of goals without a player on one line, without control characters', async () => {
    const { server } = await serve({
      cup: withoutLinks(original.cup, ['Oyen']),
      programme: withoutLinks(original.programme, ['Oyen']),
    })

    await importAt(server, first)
    await database.pool.query("UPDATE match_goals SET player = 'Oy\nen\u0007' WHERE player = 'Oyen'")

    const line = (await status(first)).text.split('\n').find((item) => item.startsWith('  goals of ours'))

    expect(line).toContain('Oy en')
    expect(line).not.toContain('\u0007')
  })

  it('shows the last good read, the last outcome, the failed runs and the pages', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    pages.programme = 'Een kale pagina'
    await importAt(server, new Date(first.getTime() + hours(1)))

    const { code, text } = await status(new Date(first.getTime() + hours(1) + 60_000))

    expect(code).toBe(0)
    expect(text).toContain('Matches 2026/27 (Wikipedia): healthy')
    expect(text).toContain('last success: 2026-10-25 12:00:00 UTC')
    expect(text).toContain('last outcome: error')
    expect(text).toContain('failed runs in a row: 1')
    expect(text).toContain('last error: 2026-10-25 13:00:00 UTC, the programme has no Footballbox2 templates')
    expect(text).toContain('next try from: 2026-10-25 13:59:00 UTC')
    expect(text).toContain(
      'page: KNVB Beker 2026/27 (mannen), version Wed, 21 Oct 2026 14:40:44 GMT, read 2026-10-25 12:00:00 UTC',
    )
  })

  it('exits with 1 when the import has failed three runs in a row', async () => {
    const { server } = await serve({ programme: 'Een kale pagina' })

    for (const hour of [0, 1, 2]) {
      await importAt(server, new Date(first.getTime() + hours(hour)))
    }

    const { code, text } = await status(new Date(first.getTime() + hours(2) + 60_000))

    expect(code).toBe(1)
    expect(text).toContain('Matches 2026/27 (Wikipedia): unhealthy')
    expect(text).toContain('failed runs in a row: 3')
  })
})

describe('linking the goals to the players of the squad', () => {
  /** The players of the season, as `[name, page]`; the page is the link in the squad table. */
  async function addPlayers(rows: [string, null | string][], { inSquad = true } = {}) {
    await database.db.insert(players).values(
      rows.map(([name, wikipediaPage]) => ({
        inSquad,
        leftSquadAt: inSquad ? null : first,
        position: 'aanvaller' as const,
        searchTerm: name.split(' ').slice(1).join(' '),
        season: '2026/27',
        sourceName: name,
        wikipediaPage,
      })),
    )
  }

  /** The goals of a round as `[name in the goal, name of the player or null, page]`. */
  const linksOf = async (round: string) =>
    (
      await database.db
        .select({ goal: matchGoals, player: players.sourceName })
        .from(matchGoals)
        .innerJoin(matches, eq(matchGoals.matchId, matches.id))
        .leftJoin(players, eq(matchGoals.playerId, players.id))
        .where(eq(matches.round, round))
        .orderBy(asc(matchGoals.id))
    ).map(({ goal, player }) => [goal.sourceName, player, goal.wikipediaPage])

  it('links a goal by the page, by the full name and by a surname only one player has, and no other', async () => {
    await addPlayers([
      ['Bernt Klaverboer', 'Bernt Klaverboer'],
      ['Jacob Trenskow', 'Jacob Trenskow'],
      // The page of the goal is not his; the name is.
      ['Maxence Rivera', 'Maxence Rivera (voetballer)'],
    ])

    const { server } = await serve()

    await importAt(server, first)

    // Klaverboer scored an own goal, listed under the opponent. Ouazane is the opponent's.
    expect(await linksOf('Speelronde 2')).toEqual([
      ['Klaverboer', 'Bernt Klaverboer', 'Bernt Klaverboer'],
      ['Ouazane', null, 'Abdellah Ouazane'],
      ['Trenskow', 'Jacob Trenskow', 'Jacob Trenskow'],
      ['Rivera', 'Maxence Rivera', 'Maxence Rivera'],
    ])
  })

  it('links the goals of a player who left the squad, and writes nothing when they are read again', async () => {
    await addPlayers([['Jacob Trenskow', 'Jacob Trenskow']], { inSquad: false })

    const { server } = await serve()

    await importAt(server, first)

    const [trenskow] = await database.db.select().from(players)
    const goalRows = () => database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))
    const before = await goalRows()
    const ofTrenskow = before.filter((goal) => goal.sourceName === 'Trenskow')

    expect(ofTrenskow.length).toBeGreaterThan(1)
    expect(ofTrenskow.every((goal) => goal.playerId === trenskow?.id)).toBe(true)
    expect(await importAt(server, new Date(first.getTime() + hours(1)))).toMatchObject({
      matches: { added: 0, unchanged: 35, updated: 0 },
    })
    expect(await goalRows()).toEqual(before)
  })

  it('links the goals of a player the editors took out, and leaves him out (#3041)', async () => {
    await addPlayers([['Jacob Trenskow', 'Jacob Trenskow']], { inSquad: false })
    await database.db.update(players).set({ removedByEditors: true })

    const { server } = await serve()

    await importAt(server, first)
    await importAt(server, new Date(first.getTime() + hours(1)))

    const rows = await database.db.select().from(players).where(eq(players.sourceName, 'Jacob Trenskow'))

    expect(rows).toMatchObject([{ inSquad: false, removedByEditors: true }])
    expect(await linksOf('Speelronde 2')).toContainEqual(['Trenskow', 'Jacob Trenskow', 'Jacob Trenskow'])
  })

  it('does not link a surname that two players have, but does link them by their pages', async () => {
    await addPlayers([
      ['Jacob Trenskow', 'Jacob Trenskow'],
      ['Jan Trenskow', 'Jan Trenskow'],
    ])

    const { pages, server } = await serve()

    // One goal of Trenskow in minute 45 loses its link, the one in minute 82 keeps it.
    pages.programme = pages.programme.replace(
      '[[Jacob Trenskow|Trenskow]]<br />{{goal|82}}',
      'Trenskow<br />{{goal|82}}',
    )

    await importAt(server, first)

    const goals = await linksOf('Speelronde 2')

    expect(goals).toContainEqual(['Trenskow', null, null])
    expect(await linksOf('Speelronde 9')).toContainEqual(['Trenskow', 'Jacob Trenskow', 'Jacob Trenskow'])
  })

  it('links the goals when the player comes into the table later, and writes only the match that changed', async () => {
    // Rivera is named without a link, so the goal waits for the squad (see #1024 below).
    const { server } = await serve({ programme: withoutLinks(original.programme, ['Rivera']) })

    await importAt(server, first)
    expect(await linksOf('Speelronde 2')).toContainEqual(['Rivera', null, null])

    await addPlayers([['Maxence Rivera', 'Maxence Rivera']])

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported' })
    expect(report.kind === 'imported' && report.matches.updated).toBeGreaterThan(0)
    expect(await linksOf('Speelronde 2')).toContainEqual(['Rivera', 'Maxence Rivera', null])
  })

  it('keeps the player of a goal when the spelling that placed it is gone (#2398)', async () => {
    const programme = withoutLinks(original.programme, ['Rivera']).replaceAll('Rivera', 'Max Riverra')
    const { server } = await serve({ programme })
    const placed = async () =>
      (await database.db.select().from(matchGoals).where(eq(matchGoals.sourceName, 'Max Riverra'))).map(
        (goal) => goal.playerId,
      )

    await addPlayers([['Maxence Rivera', null]])
    const [added] = await database.db.insert(persons).values({ name: 'Maxence Rivera' }).$returningId()
    await database.db.update(players).set({ personId: added!.id }).where(eq(players.sourceName, 'Maxence Rivera'))
    await database.db
      .insert(personSpellings)
      .values({ name: 'Max Riverra', nameKey: 'max riverra', personId: added!.id })
    await importAt(server, first)
    const before = await placed()
    expect(before.length).toBeGreaterThan(0)
    expect(before).not.toContain(null)

    await database.db.update(personSpellings).set({ removedAt: first })
    // The page must have changed for the matches to be compared again.
    await database.db.delete(wikipediaPages)
    await importAt(server, new Date(first.getTime() + hours(1)))

    expect(await placed()).toEqual(before)
  })

  describe('trying again for a goal without a player (#1294)', () => {
    const days = (count: number) => new Date(first.getTime() + hours(24 * count))
    const rivera = async () =>
      (
        await database.db
          .select()
          .from(matchGoals)
          .where(eq(matchGoals.sourceName, 'Rivera'))
          .orderBy(asc(matchGoals.id))
      )[0]

    /**
     * Reads the season with Rivera named without a link, so his goal has no player. Five days
     * later the page moves the goal of Trenskow in the same match, which waits: the match is
     * not written again, so only the new try can link the goal of Rivera.
     */
    async function waitingMatch(setUp: () => Promise<void>) {
      const { pages, server } = await serve({ programme: withoutLinks(original.programme, ['Rivera']) })

      await importAt(server, first)
      expect((await rivera())?.playerId).toBeNull()
      await setUp()
      pages.programme = pages.programme.replace(
        '{{goal|45}} [[Jacob Trenskow|Trenskow]]',
        '{{goal|46}} [[Jacob Trenskow|Trenskow]]',
      )

      const report = await importAt(server, days(5))

      expect(report).toMatchObject({ kind: 'imported', matches: { held: 1 } })

      return report.kind === 'imported' ? report.persons : []
    }

    it('links a goal that fits one player of the season now, also in a match that waits', async () => {
      const lines = await waitingMatch(() => addPlayers([['Maxence Rivera', null]]))
      const [player] = await database.db.select().from(players).where(eq(players.sourceName, 'Maxence Rivera'))

      expect((await rivera())?.playerId).toBe(player?.id)
      expect(lines).toContainEqual(expect.stringMatching(/^1 goal without a player linked, \d+ left without one$/u))
    })

    it('leaves a goal whose name fits two players of the season as it is', async () => {
      const lines = await waitingMatch(() =>
        addPlayers([
          ['Maxence Rivera', null],
          ['Jorg Rivera', null],
        ]),
      )

      expect((await rivera())?.playerId).toBeNull()
      expect(lines.filter((line) => line.includes('without a player linked'))).toEqual([])
    })

    it('leaves a goal whose name fits no player of the season as it is', async () => {
      const lines = await waitingMatch(() => addPlayers([['Jorg Haverkort', null]]))

      expect((await rivera())?.playerId).toBeNull()
      expect(lines.filter((line) => line.includes('without a player linked'))).toEqual([])
    })

    it('keeps a goal the editors linked to a player', async () => {
      // The first read made Trenskow a player from his goals.
      const trenskow = async () =>
        (await database.db.select().from(players).where(eq(players.sourceName, 'Jacob Trenskow')))[0]

      await waitingMatch(async () => {
        await addPlayers([['Maxence Rivera', null]])
        await database.db
          .update(matchGoals)
          .set({ playerId: (await trenskow())?.id })
          .where(eq(matchGoals.sourceName, 'Rivera'))
      })

      expect((await rivera())?.playerId).toBe((await trenskow())?.id)
    })
  })

  it('warns, once the squad is read, how many goals of ours have no player and whose they are', async () => {
    await addPlayers([['Jacob Trenskow', 'Jacob Trenskow']])

    const unlinked = ['Braude', 'Courtens']
    const { server } = await serve({
      cup: withoutLinks(original.cup, unlinked),
      programme: withoutLinks(original.programme, unlinked),
    })
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 } })

    const [warning] = report.kind === 'imported' ? report.warnings : []

    // The goals of ours without a link, from A to Z: not those of Trenskow, who is in the
    // squad, not those of a scorer with a page, who becomes a player, and not Ouazane (the
    // opponent's).
    expect(warning).toBe('4 goals of ours have no player in the squad table: Braude, Courtens')
    expect(formatMatchImportReport(report)).toContain('Matches 2026/27: warning, ')
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({
      failuresInARow: 0,
      lastOutcome: 'imported',
      lastWarning: expect.stringContaining('goals of ours have no player'),
    })
  })

  it('does not warn before the squad has been read, and keeps the match all the same', async () => {
    const { server } = await serve()

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', matches: { added: 35 }, warnings: [] })
    expect(await database.db.select().from(matchGoals)).not.toHaveLength(0)
  })

  describe('a scorer of ours with a page who is not among the players (#1024)', () => {
    // Shaped like match 183 on acceptance: the list of the match names Pelle van Amersfoort
    // with a link, and the squad has every other scorer but not him.
    const others: [string, string][] = [
      'Bernt Klaverboer',
      'Jacob Trenskow',
      'Maxence Rivera',
      'Oliver Braude',
      'Nolhan Courtens',
      'Marko Farji',
      'Dylan Vente',
      'Luca Oyen',
      'Ringo Meerveld',
      'Marcus Linday',
    ].map((name) => [name, name])
    const rivera = '{{goal|82}} [[Maxence Rivera|Rivera]]'
    const linked = original.programme.replace(rivera, '{{goal|82}} [[Pelle van Amersfoort|Van Amersfoort]]')
    const ofPelle = () => database.db.select().from(players).where(eq(players.sourceName, 'Pelle van Amersfoort'))

    it('gives a season whose players come from goals only a row of completeness, once (#1040)', async () => {
      const { server } = await serve({ programme: linked })

      await importAt(server, first)
      const rows = await database.db.select().from(squadCompleteness)

      expect(rows).toMatchObject([{ bestSource: 'doelpunten', playerCount: 11, season: '2026/27' }])
      expect(rows[0]?.level).not.toBe('onbekend')

      // A second read changes nothing, so the row keeps its moment.
      await importAt(server, new Date(first.getTime() + 3_600_000))
      expect(await database.db.select().from(squadCompleteness)).toEqual(rows)
    })

    it('becomes a player of the season with the source doelpunten, his page and its person, and gets the goal', async () => {
      expect(linked).not.toBe(original.programme)
      await addPlayers(others)

      const { server } = await serve({ programme: linked })
      const report = await importAt(server, first)

      expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 }, warnings: [] })
      expect(report.kind === 'imported' && report.persons).toContain('1 player added from a goal: Pelle van Amersfoort')
      expect(formatMatchImportReport(report)).toContain(
        'Matches 2026/27: 1 player added from a goal: Pelle van Amersfoort',
      )

      const [person] = await database.db.select().from(persons).where(eq(persons.wikipediaPage, 'Pelle van Amersfoort'))
      const [pelle] = await ofPelle()

      expect(person).toBeDefined()
      expect(pelle).toMatchObject({
        inSquad: true,
        personId: person?.id,
        position: null,
        searchTerm: 'van Amersfoort',
        season: '2026/27',
        shirtNumber: null,
        source: 'doelpunten',
        wikipediaPage: 'Pelle van Amersfoort',
      })
      expect(await database.db.select().from(players)).toHaveLength(others.length + 1)
      expect(await linksOf('Speelronde 2')).toContainEqual([
        'Van Amersfoort',
        'Pelle van Amersfoort',
        'Pelle van Amersfoort',
      ])
      expect(
        await database.db.select().from(matchGoals).where(eq(matchGoals.wikipediaPage, 'Pelle van Amersfoort')),
      ).toMatchObject([{ personId: person?.id, playerId: pelle?.id }])
    })

    it('gets the goal of a match that was stored before, as at the next import of the season', async () => {
      await addPlayers(others)

      const { pages, server } = await serve(
        { programme: linked.replace('[[Pelle van Amersfoort|Van Amersfoort]]', 'Van Amersfoort') },
        { routes: articleRoutes([], { titles: ['Pelle van Amersfoort'] }) },
      )

      await importAt(server, first)
      expect(await ofPelle()).toEqual([])
      expect(await linksOf('Speelronde 2')).toContainEqual(['Van Amersfoort', null, null])

      pages.programme = linked

      const report = await importAt(server, new Date(first.getTime() + hours(1)))

      expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 0, updated: 1 }, warnings: [] })
      expect(await linksOf('Speelronde 2')).toContainEqual([
        'Van Amersfoort',
        'Pelle van Amersfoort',
        'Pelle van Amersfoort',
      ])
    })

    it('makes no second row of a player of the editors with his page or his person, and gives him the goal (#1022)', async () => {
      await addPlayers(others)

      const ofEditors = {
        editorsFields: ['name', 'shirt_number', 'wikipedia_page'] as ('name' | 'shirt_number' | 'wikipedia_page')[],
        searchTerm: 'van A.',
        season: '2026/27',
        shirtNumber: 14,
        source: 'redactie' as const,
        sourceName: 'Pelle van A.',
        wikipediaPage: 'Pelle van Amersfoort',
      }

      await database.db.insert(players).values(ofEditors)

      const { server } = await serve({ programme: linked })
      const report = await importAt(server, first)

      expect(report.kind === 'imported' && report.persons.join('\n')).not.toContain('added from a goal')
      expect(await database.db.select().from(players)).toHaveLength(others.length + 1)
      expect(await database.db.select().from(players).where(eq(players.source, 'redactie'))).toMatchObject([ofEditors])
      expect(await linksOf('Speelronde 2')).toContainEqual(['Van Amersfoort', 'Pelle van A.', 'Pelle van Amersfoort'])

      // By his person: the editors gave him another title of the same article.
      const [person] = await database.db.select().from(persons).where(eq(persons.wikipediaPage, 'Pelle van Amersfoort'))

      await database.db.insert(personPages).values({ page: 'P. van Amersfoort', personId: person!.id })
      await database.db
        .update(players)
        .set({ wikipediaPage: 'P. van Amersfoort' })
        .where(eq(players.source, 'redactie'))
      await importAt(server, new Date(first.getTime() + hours(1)))

      expect(await database.db.select().from(players)).toHaveLength(others.length + 1)
      expect(await database.db.select().from(players).where(eq(players.source, 'redactie'))).toMatchObject([
        { ...ofEditors, personId: person!.id, wikipediaPage: 'P. van Amersfoort' },
      ])
    })

    it('stays a warning without a link to a page, and is no player', async () => {
      await addPlayers(others)

      const { server } = await serve({
        programme: linked.replace('[[Pelle van Amersfoort|Van Amersfoort]]', 'Van Amersfoort'),
      })
      const report = await importAt(server, first)

      expect(report).toMatchObject({
        kind: 'imported',
        warnings: ['1 goal of ours has no player in the squad table: Van Amersfoort'],
      })
      expect(report.kind === 'imported' && report.persons.join('\n')).not.toContain('added from a goal')
      expect(await database.db.select().from(players)).toHaveLength(others.length)
      expect(await linksOf('Speelronde 2')).toContainEqual(['Van Amersfoort', null, null])
    })

    it('is made once: the same import again writes nothing and makes no second player', async () => {
      await addPlayers(others)

      const { server } = await serve({ programme: linked })

      await importAt(server, first)

      const before = await database.db.select().from(players).orderBy(asc(players.id))
      const goals = await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))
      const again = await importAt(server, new Date(first.getTime() + hours(1)))

      expect(again).toMatchObject({ kind: 'imported', matches: { added: 0, unchanged: 35, updated: 0 }, warnings: [] })
      expect(again.kind === 'imported' && again.persons).toEqual([])
      expect(await database.db.select().from(players).orderBy(asc(players.id))).toEqual(before)
      expect(await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))).toEqual(goals)
    })

    it('is one player for two goals that link to two titles of his page', async () => {
      await addPlayers(others)

      const twice = linked.replace(
        '{{goal|56}} [[Maxence Rivera|Rivera]]',
        '{{goal|56}} [[P. van Amersfoort|Van Amersfoort]]',
      )

      expect(twice).not.toBe(linked)

      const { server } = await serve(
        { programme: twice },
        { routes: articleRoutes([], { redirects: { 'P. van Amersfoort': 'Pelle van Amersfoort' } }) },
      )

      const report = await importAt(server, first)

      // Every goal of ours has a player: the only warnings are about names of persons.
      expect(report.kind === 'imported' && report.warnings.filter((line) => !line.startsWith('Persons:'))).toEqual([])

      const rows = await database.db.select().from(players)
      const [pelle] = await ofPelle()

      expect(rows).toHaveLength(others.length + 1)
      expect(
        (await database.db.select().from(matchGoals).where(eq(matchGoals.sourceName, 'Van Amersfoort'))).map(
          (goal) => goal.playerId,
        ),
      ).toEqual([pelle?.id, pelle?.id])
    })

    it('gets the person his page already has, so he is one scorer in two seasons', async () => {
      const { server } = await serve({ programme: linked })

      await importAt(server, first)
      // The pages of 2027/28 hold the same text here.
      await importAt(server, new Date('2027-07-02T12:00:00Z'))

      const rows = await ofPelle()

      expect(rows.map((row) => [row.season, row.source])).toEqual([
        ['2026/27', 'doelpunten'],
        ['2027/28', 'doelpunten'],
      ])
      expect(rows[0]?.personId).not.toBeNull()
      expect(rows[1]?.personId).toBe(rows[0]?.personId)
      expect(
        await database.db.select().from(persons).where(eq(persons.wikipediaPage, 'Pelle van Amersfoort')),
      ).toHaveLength(1)
    })

    it('is made in a season that is over too', async () => {
      await addPlayers(others)

      const { server } = await serve({ programme: linked })
      const report = await importPastSeason(database.db, fetcherFor([server]), '2026/27', {
        clock: () => new Date('2027-08-01T12:00:00Z'),
        origin: server.origin,
      })

      expect(report).toMatchObject({ kind: 'imported', season: '2026/27', warnings: [] })
      expect(await ofPelle()).toMatchObject([{ season: '2026/27', source: 'doelpunten' }])
      expect(await linksOf('Speelronde 2')).toContainEqual([
        'Van Amersfoort',
        'Pelle van Amersfoort',
        'Pelle van Amersfoort',
      ])
    })

    it('is no player while the change that names him waits, and becomes one when the change is taken over', async () => {
      await addPlayers(others)

      const { pages, server } = await serve({}, { routes: articleRoutes([], { titles: ['Pelle van Amersfoort'] }) })

      await importAt(server, first)

      // Five days later the page gives the goal of Rivera to another scorer: that waits.
      const days = (count: number) => new Date(first.getTime() + hours(24 * count))

      pages.programme = linked

      expect(await importAt(server, days(5))).toMatchObject({ kind: 'imported', matches: { held: 1, updated: 0 } })
      expect(await ofPelle()).toEqual([])
      expect(await linksOf('Speelronde 2')).toContainEqual(['Rivera', 'Maxence Rivera', 'Maxence Rivera'])

      // The page keeps it for seven days, so the import takes it over, and he is a player.
      const report = await importAt(server, days(13))

      expect(report).toMatchObject({ kind: 'imported', matches: { held: 0, updated: 1 } })
      expect(report.kind === 'imported' && report.persons).toContain('1 player added from a goal: Pelle van Amersfoort')
      expect(await ofPelle()).toMatchObject([{ source: 'doelpunten' }])
      expect(await linksOf('Speelronde 2')).toContainEqual([
        'Van Amersfoort',
        'Pelle van Amersfoort',
        'Pelle van Amersfoort',
      ])
    })

    it('is no player in a season with matches of the old fansite, which has its own players', async () => {
      await addPlayers(others)
      await database.db.insert(matches).values(
        await withClubs(database.db, [
          {
            competition: 'Eredivisie',
            dataSource: 'oude-fansite',
            home: true,
            matchDate: '2026-08-01',
            opponent: 'Testdorp FC',
            round: 'Speelronde 99',
            season: '2026/27',
            status: 'scheduled',
          },
        ]),
      )

      const { server } = await serve({ programme: linked })
      const report = await importAt(server, first)

      expect(report.kind === 'imported' && report.warnings).toContain(
        '1 goal of ours has no player in the squad table: Van Amersfoort',
      )
      expect(await ofPelle()).toEqual([])
    })

    it('makes no player of a scorer of the opponent, who is not ours', async () => {
      await addPlayers(others)

      const { server } = await serve({ programme: linked })

      await importAt(server, first)

      expect(await database.db.select().from(players).where(eq(players.sourceName, 'Abdellah Ouazane'))).toEqual([])
    })
  })
})

describe('the warning about goals without a player', () => {
  const goal = (player: string, rest: Partial<LinkedGoal> = {}): LinkedGoal => ({
    minute: 10,
    ours: true,
    ownGoal: false,
    penalty: false,
    personId: null,
    player,
    playerId: null,
    playerPage: null,
    stoppageMinutes: null,
    ...rest,
  })

  it('is nothing when every goal of ours has a player, or is not of a player of ours', () => {
    expect(unlinkedWarning([goal('Oyen', { playerId: 1 }), goal('Ouazane', { ours: false })])).toBeUndefined()
    expect(unlinkedWarning([goal('Verheij', { ownGoal: true })])).toBeUndefined()
    expect(unlinkedWarning([])).toBeUndefined()
  })

  it('says one goal in the singular', () => {
    expect(unlinkedWarning([goal('Oyen')])).toBe('1 goal of ours has no player in the squad table: Oyen')
  })

  it('counts every goal and names every player once, from A to Z', () => {
    expect(
      unlinkedWarning([goal('Vente'), goal('Oyen'), goal('Vente'), goal('Klaverboer', { ours: false, ownGoal: true })]),
    ).toBe('4 goals of ours have no player in the squad table: Klaverboer, Oyen, Vente')
  })

  it('names the first eight players and says there are more', () => {
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']

    expect(unlinkedWarning(names.map((name) => goal(name)))).toBe(
      '9 goals of ours have no player in the squad table: A, B, C, D, E, F, G, H, …',
    )
  })
})

describe('the play-offs for the Conference League', () => {
  const playoffs = fixture('wikipedia-playoffs-2026.wiki')
  const withoutUs = fixture('wikipedia-playoffs-2024.wiki')
  const playoffPage = 'Play-offs Nederlands voetbal 2027'
  const stored = () => database.db.select().from(matches).where(eq(matches.competition, 'Play-offs Conference League'))
  const playoffPages = () => database.db.select().from(wikipediaPages).where(eq(wikipediaPages.kind, 'playoffs'))

  it('stores the match of sc Heerenveen with its goals, and the page it came from', async () => {
    const { server } = await serve({ playoffs })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 36, removed: 0, unchanged: 0, updated: 0 } })
    expect(await stored()).toMatchObject([
      {
        competition: 'Play-offs Conference League',
        goalsAgainst: 3,
        goalsFor: 2,
        home: false,
        matchDate: '2026-05-21',
        opponent: 'FC Utrecht',
        round: 'Halve finale',
        season,
        stadium: 'Stadion Galgenwaard',
        status: 'played',
      },
    ])

    const goals = await database.db
      .select({ minute: matchGoals.minute, ours: matchGoals.ours, player: matchGoals.sourceName })
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(eq(matches.competition, 'Play-offs Conference League'))
      .orderBy(asc(matchGoals.id))

    expect(goals).toEqual([
      { minute: 46, ours: false, player: 'Stepanov' },
      { minute: 54, ours: true, player: 'Vente' },
      { minute: 56, ours: false, player: 'Van der Hoorn' },
      { minute: 58, ours: false, player: 'El Karouani' },
      { minute: 77, ours: true, player: 'Trenskow' },
    ])
    expect(await playoffPages()).toMatchObject([{ season, title: playoffPage }])
  })

  it('stores the score after 90 minutes of a tie with extra time, from our side', async () => {
    const { server } = await serve({ playoffs: fixture('wikipedia-playoffs-after-ninety.wiki') })

    expect(await importAt(server, first)).toMatchObject({ kind: 'imported', warnings: [] })
    expect(
      (await stored()).map((match) => [match.round, match.extraTime, match.afterNinetyFor, match.afterNinetyAgainst]),
    ).toEqual([
      ['Halve finale', true, 1, 1],
      ['Finale', true, 2, 2],
    ])
  })

  it('does not change the table or the numbers of the league', async () => {
    const { server } = await serve({ playoffs })

    await importAt(server, first)

    const [ours] = await database.db.select().from(standings).where(eq(standings.club, 'sc Heerenveen'))
    const league = await database.db.select().from(matches).where(eq(matches.competition, 'Eredivisie'))

    expect(league).toHaveLength(34)
    expect(ours).toMatchObject({ played: league.filter((match) => match.status === 'played').length })
  })

  it('does not call a page that is not there a failure: no match, no page, and no failed run', async () => {
    const { server } = await serve({ playoffs: null })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 } })
    expect(pageRequests(server)).toContain('/wiki/Play-offs_Nederlands_voetbal_2027?action=raw')
    expect(await stored()).toEqual([])
    expect(await playoffPages()).toEqual([])
    expect(await health()).toMatchObject({ failuresInARow: 0, lastError: null, lastOutcome: 'imported' })
  })

  it('does not call a year without sc Heerenveen a failure, and credits no page', async () => {
    const { server } = await serve({ playoffs: withoutUs })

    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 } })
    expect(await stored()).toEqual([])
    expect(await playoffPages()).toEqual([])
    expect(await health()).toMatchObject({ failuresInARow: 0, lastOutcome: 'imported' })
  })

  it('keeps the play-off match it has when the page is gone, since a page that is not there says nothing', async () => {
    const { pages, server } = await serve({ playoffs })

    await importAt(server, first)
    Object.assign(pages, { playoffs: null })

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, removed: 0, unchanged: 35 } })
    expect(await stored()).toHaveLength(1)
    expect(await playoffPages()).toHaveLength(1)
    expect(await health()).toMatchObject({ failuresInARow: 0 })
  })

  it('keeps the play-off match for the Europa League it has when the page is gone, like the Conference League', async () => {
    const { pages, server } = await serve({ playoffs: fixture('wikipedia-playoffs-2013.wiki') })

    await importAt(server, first)
    Object.assign(pages, { playoffs: null })

    const report = await importAt(server, new Date(first.getTime() + hours(1)))
    const kept = await database.db.select().from(matches).where(eq(matches.competition, 'Play-offs Europa League'))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, removed: 0 } })
    expect(kept.map((match) => match.round)).toEqual(['Eerste ronde, wedstrijd 1/2', 'Eerste ronde, wedstrijd 2/2'])
    expect(await playoffPages()).toHaveLength(1)
  })

  it('removes the play-off match and the credit when the page has not had sc Heerenveen for seven days', async () => {
    const { pages, server } = await serve({ playoffs })

    await importAt(server, first)
    Object.assign(pages, { playoffs: withoutUs })

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 1, removed: 0, unchanged: 35 } })
    expect(await stored()).toHaveLength(1)
    expect(await playoffPages()).toHaveLength(1)

    // After seven days of the same page the removal is taken over, and the credit goes with it.
    await importAt(server, new Date(first.getTime() + 8 * 24 * hours(1)))
    expect(await stored()).toEqual([])
    expect(await playoffPages()).toEqual([])
  })

  it('holds a changed result, like the other matches', async () => {
    const { pages, server } = await serve({ playoffs })

    await importAt(server, first)
    Object.assign(pages, {
      playoffs: playoffs
        .replace('|score = 3 – 2', '|score = 4 – 2')
        .replace('{{goal|58}}', '{{goal|58}}<br />[[Test|Tester]] {{goal|88}}'),
    })

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 1, unchanged: 35, updated: 0 } })
    expect(await stored()).toMatchObject([{ goalsAgainst: 3, goalsFor: 2 }])
  })

  describe('an error that is a failure', () => {
    const failures: [string, Partial<ServedPages>, string][] = [
      ['an answer of 500 for the page', { playoffs: 500 }, 'HTTP 500'],
      [
        'a page whose heading for the Conference League has changed',
        { playoffs: playoffs.replace('== Play-offs voor de UEFA Conference League ==', '== Play-offs voor Europa ==') },
        "the play-offs page has no section 'Play-offs voor de UEFA Conference League'",
      ],
      [
        'a match of ours with a date we do not know',
        {
          playoffs: playoffs.replace(
            '|date = 21 mei 2026\n|time = 21:00 uur',
            '|date = laat in mei\n|time = 21:00 uur',
          ),
        },
        'has a date we do not know',
      ],
    ]

    it.each(failures)(
      'leaves the last good copy, says why and counts the failure: %s',
      async (_name, change, reason) => {
        const { pages, server } = await serve({ playoffs })

        await importAt(server, first)

        const before = await snapshot()

        Object.assign(pages, change)

        const report = await importAt(server, new Date(first.getTime() + hours(1)))

        expect(report.kind).toBe('error')
        expect(formatMatchImportReport(report)).toContain(reason)
        expect(await snapshot()).toEqual(before)
        expect(await health()).toMatchObject({ failuresInARow: 1, lastOutcome: 'error' })
      },
    )
  })
})

describe('a match that is still postponed when the season is over', () => {
  const over = new Date('2027-08-01T12:00:00Z')
  const zwolle = /(\|team1 = \[\[sc Heerenveen\]\]\n)\|score = 0 – 2(\n\|team2 = \[\[PEC Zwolle\]\])/u
  const feyenoord = /(\|date = 8 november 2026\n\|time = )12:15 uur(\n\|team1 = \[\[sc Heerenveen\]\]\n\|score = ) – /u
  /** Zwolle is called off and played under an Inhaalronde; Feyenoord is called off for good. */
  const programme = original.programme
    .replace(zwolle, '$1|score = Afgelast$2')
    .replace(feyenoord, '$1$2Uitgesteld')
    .concat(
      '\n== Inhaalronde 3 ==\n{{Footballbox2\n|date = 21 oktober 2026\n|time = 20:00 uur\n|team1 = [[sc Heerenveen]]\n|score = 0 – 2\n|team2 = [[PEC Zwolle]]\n|location = [[Heerenveen (plaats)|Heerenveen]]\n|stadium = [[Abe Lenstra Stadion]]\n|attendance = 20.100\n}}\n',
    )
  const statusOf = async (round: string) =>
    (await database.db.select().from(matches).where(eq(matches.round, round)))[0]?.status
  const importOver = (server: TestServer) =>
    importPastSeason(database.db, fetcherFor([server]), season, { clock: () => over, origin: server.origin })

  it('is cancelled, and a match that was played under an Inhaalronde is played', async () => {
    expect(programme).not.toBe(original.programme)

    const { server } = await serve({ programme })

    expect(await importOver(server)).toMatchObject({ kind: 'imported' })
    expect(await statusOf('Speelronde 12')).toBe('cancelled')
    expect(await statusOf('Speelronde 3')).toBe('played')
    expect(await database.db.select().from(matches).where(eq(matches.status, 'postponed'))).toEqual([])
    expect(await database.db.select().from(matches).where(eq(matches.status, 'cancelled'))).toMatchObject([
      { goalsAgainst: null, goalsFor: null, opponent: 'Feyenoord' },
    ])
  })

  it('stays postponed in the season that is going, with the same blocks', async () => {
    const { server } = await serve({ programme })

    await importAt(server, first)

    expect(await statusOf('Speelronde 12')).toBe('postponed')
    expect(await statusOf('Speelronde 3')).toBe('played')
  })

  it('becomes cancelled when the season is read again after it is over', async () => {
    const { server } = await serve({ programme })

    await importAt(server, first)
    expect(await statusOf('Speelronde 12')).toBe('postponed')
    expect(await importOver(server)).toMatchObject({ kind: 'imported' })
    expect(await statusOf('Speelronde 12')).toBe('cancelled')
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })

  it('finds nothing changed in a second reading', async () => {
    const { server } = await serve({ programme })

    await importOver(server)

    const before = await database.db.select().from(matches).orderBy(asc(matches.id))
    const report = await importPastSeason(database.db, fetcherFor([server]), season, {
      clock: () => new Date(over.getTime() + hours(1)),
      origin: server.origin,
    })

    expect(report).toMatchObject({ matches: { added: 0, removed: 0, unchanged: 35, updated: 0 } })
    expect(await database.db.select().from(matches).orderBy(asc(matches.id))).toEqual(before)
  })
})

describe('the eight matches of 2019/20 that were never played', () => {
  const page = fixture('wikipedia-cancelled-2019-20.wiki')
  const read = () => {
    const league = readLeague(page)

    if (league.kind === 'error') {
      throw new Error(league.message)
    }

    return league.matches
  }
  const rounds = ['27', '28', '29', '30', '31', '32', '33', '34'].map((round) => `Speelronde ${round}`)

  it('are postponed on the page, and cancelled once the season is over', () => {
    expect(read().map((match) => [match.round, match.status])).toEqual(rounds.map((round) => [round, 'postponed']))
    expect(cancelledOf(read(), true).map((match) => [match.round, match.status])).toEqual(
      rounds.map((round) => [round, 'cancelled']),
    )
    expect(cancelledOf(read(), true).every((match) => match.goalsFor === null && match.goalsAgainst === null)).toBe(
      true,
    )
  })

  it('stay postponed in the season that is going', () => {
    expect(cancelledOf(read(), false)).toEqual(read())
  })
})

describe('the persons of the scorers', () => {
  /** The requests for articles of persons: not the robots.txt, not the pages of the season. */
  function personRequests(server: TestServer) {
    const seasonPages = new Set(
      ['2026/27', '2027/28'].flatMap((name) => Object.values(pageTitles(name)).map((title) => pageUrl('', title))),
    )

    return server.paths().filter((path) => path !== undefined && path !== '/robots.txt' && !seasonPages.has(path))
  }

  const redirect = (target: string): Handler => reply(200, `#REDIRECT [[${target}]]`, wiki)
  const article = reply(200, 'Een artikel over een speler. (Verzonnen tekst voor een test.)', wiki)

  /** The goals of a round as `[name in the goal, page, article of the person]`. */
  const personsOf = async (round: string) =>
    (
      await database.db
        .select({ goal: matchGoals, page: persons.wikipediaPage })
        .from(matchGoals)
        .innerJoin(matches, eq(matchGoals.matchId, matches.id))
        .leftJoin(persons, eq(matchGoals.personId, persons.id))
        .where(eq(matches.round, round))
        .orderBy(asc(matchGoals.id))
    ).map(({ goal, page }) => [goal.sourceName, goal.wikipediaPage, page])

  it('gives every goal with a page a person, and two titles of one article the same person', async () => {
    const { server } = await serve(
      {},
      {
        routes: {
          [pageUrl('', 'Maxence Rivera')]: redirect('Maxence Rivera (voetballer)'),
          [pageUrl('', 'Maxence Rivera (voetballer)')]: article,
        },
      },
    )
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 } })

    const goals = await database.db.select().from(matchGoals)
    const withPage = goals.filter((goal) => goal.wikipediaPage !== null)

    expect(withPage.length).toBeGreaterThan(10)
    expect(withPage.every((goal) => goal.personId !== null)).toBe(true)
    // Ours and the opponent's: Ouazane scored for the opponent.
    expect(await personsOf('Speelronde 2')).toContainEqual(['Ouazane', 'Abdellah Ouazane', 'Abdellah Ouazane'])
    expect(await personsOf('Speelronde 2')).toContainEqual(['Rivera', 'Maxence Rivera', 'Maxence Rivera (voetballer)'])
    expect(goals.filter((goal) => goal.wikipediaPage === null && goal.personId !== null)).toEqual([])

    // The page of the goal stays as the match page writes it, and both titles are remembered.
    const pageRows = await database.db.select().from(personPages)

    expect(
      pageRows
        .filter((row) => row.page.startsWith('Maxence Rivera'))
        .map((row) => row.page)
        .sort(),
    ).toEqual(['Maxence Rivera', 'Maxence Rivera (voetballer)'])
    expect(
      new Set(pageRows.filter((row) => row.page.startsWith('Maxence Rivera')).map((row) => row.personId)).size,
    ).toBe(1)
    expect(await database.db.select().from(persons)).toHaveLength(new Set(pageRows.map((row) => row.personId)).size)
    expect(formatMatchImportReport(report)).toMatch(
      /Matches 2026\/27: persons: \d+ titles asked, \d+ new persons, \d+ titles remembered/u,
    )
  })

  it('links a goal under a redirect to the player of the squad, by the person', async () => {
    await database.db.insert(players).values({
      position: 'aanvaller',
      searchTerm: 'Rivera Gomez',
      season,
      sourceName: 'Maxence Rivera Gomez',
      wikipediaPage: 'Maxence Rivera (voetballer)',
    })

    const { server } = await serve(
      {},
      {
        routes: {
          [pageUrl('', 'Maxence Rivera')]: redirect('Maxence Rivera (voetballer)'),
          [pageUrl('', 'Maxence Rivera (voetballer)')]: article,
        },
      },
    )

    await importAt(server, first)

    const [player] = await database.db.select().from(players)
    const [rivera] = await database.db
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.wikipediaPage, 'Maxence Rivera'))
      .limit(1)

    expect(player?.personId).not.toBeNull()
    expect(rivera).toMatchObject({ personId: player?.personId, playerId: player?.id })
  })

  it('makes a person of a title without an article, under the title as it stands', async () => {
    const { server } = await serve({}, { routes: { [pageUrl('', 'Abdellah Ouazane')]: reply(404, 'Niet gevonden') } })

    // A person without an article has no sort key, so his name is a guess, and the run says so.
    expect(await importAt(server, first)).toMatchObject({
      kind: 'imported',
      warnings: [
        "Persons: guessed the name of 'Abdellah Ouazane': given name 'Abdellah', prefix '', family name 'Ouazane'",
      ],
    })
    expect(await personsOf('Speelronde 2')).toContainEqual(['Ouazane', 'Abdellah Ouazane', 'Abdellah Ouazane'])
    expect(await database.db.select().from(persons).where(eq(persons.wikipediaPage, 'Abdellah Ouazane'))).toHaveLength(
      1,
    )
  })

  it('warns and leaves person_id empty when a request fails, keeps the season, and tries again next run', async () => {
    let status = 500
    const { server } = await serve(
      {},
      {
        routes: {
          [pageUrl('', 'Abdellah Ouazane')]: (_request, response) => {
            response.writeHead(status, wiki)
            response.end(status === 200 ? 'Een artikel.\n{{DEFAULTSORT:Ouazane, Abdellah}}' : 'Fout')
          },
        },
      },
    )
    const report = await importAt(server, first)

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 35 } })
    expect(report.kind === 'imported' && report.warnings).toContainEqual(
      expect.stringMatching(
        /^Persons: 1 title could not be asked, so their goals and players have no person until the next run: .*Abdellah Ouazane/u,
      ),
    )
    expect(await personsOf('Speelronde 2')).toContainEqual(['Ouazane', 'Abdellah Ouazane', null])
    expect(await personsOf('Speelronde 2')).toContainEqual(['Trenskow', 'Jacob Trenskow', 'Jacob Trenskow'])
    expect(await database.db.select().from(personPages).where(eq(personPages.page, 'Abdellah Ouazane'))).toEqual([])
    expect(formatMatchImportReport(report)).toContain('Matches 2026/27: warning, Persons: 1 title could not be asked')

    status = 200

    const again = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(again).toMatchObject({ kind: 'imported', matches: { updated: expect.any(Number) }, warnings: [] })
    expect(await personsOf('Speelronde 2')).toContainEqual(['Ouazane', 'Abdellah Ouazane', 'Abdellah Ouazane'])
  })

  it('writes nothing and asks nothing about a person in a second run', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = {
      goals: await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id)),
      pages: await database.db.select().from(personPages).orderBy(asc(personPages.page)),
      persons: await database.db.select().from(persons).orderBy(asc(persons.id)),
    }
    const asked = personRequests(server).length

    expect(asked).toBeGreaterThan(10)

    const report = await importAt(server, new Date(first.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, unchanged: 35, updated: 0 }, persons: [] })
    expect(personRequests(server)).toHaveLength(asked)
    expect({
      goals: await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id)),
      pages: await database.db.select().from(personPages).orderBy(asc(personPages.page)),
      persons: await database.db.select().from(persons).orderBy(asc(persons.id)),
    }).toEqual(before)
  })

  it('gives the goals of a season that is over their person without holding a change', async () => {
    const { server } = await serve()
    const over = new Date('2027-08-01T12:00:00Z')

    await importAt(server, first)
    // As the database was before this import: goals, no persons.
    await database.db.update(matchGoals).set({ personId: null })
    await database.db.delete(persons)

    const report = await importPastSeason(database.db, fetcherFor([server]), season, {
      clock: () => over,
      origin: server.origin,
    })

    expect(report).toMatchObject({ kind: 'imported', matches: { held: 0, removed: 0 } })
    expect(await database.db.select().from(matchChanges).where(eq(matchChanges.status, 'pending'))).toEqual([])
    expect(
      (await database.db.select().from(matchGoals)).filter(
        (goal) => goal.wikipediaPage !== null && goal.personId === null,
      ),
    ).toEqual([])
  })

  it('warns when two persons look alike, with the addition between brackets counted, and merges nothing', async () => {
    await database.db
      .insert(persons)
      .values([
        { wikipediaPage: 'Daniël Jansen' },
        { wikipediaPage: 'Daniel Jansen' },
        { wikipediaPage: 'Johnny Jansen (1952)' },
        { wikipediaPage: 'Johnny Jansen (1975)' },
      ])

    const { server } = await serve()
    const report = await importAt(server, first)
    const warnings =
      report.kind === 'imported'
        ? report.warnings.filter((warning) => warning.startsWith('Persons:') && !warning.includes('guessed'))
        : []

    expect(warnings).toEqual([
      "Persons: 1 group of persons look alike and are not merged: 'Daniël Jansen' and 'Daniel Jansen'",
    ])
    expect(await database.db.select().from(persons).where(eq(persons.wikipediaPage, 'Daniel Jansen'))).toHaveLength(1)
  })

  it('shows the number of persons that look alike in the status', async () => {
    await database.db.insert(persons).values([{ wikipediaPage: 'Daniël Jansen' }, { wikipediaPage: 'Daniel Jansen' }])

    const lines: string[] = []

    await showStatus(database.url, { clock: () => first, write: writeWithoutCoverage(lines) })

    expect(lines).toContain('Persons that look alike: 1 (Daniël Jansen and Daniel Jansen)')
  })
})

describe('the two cup matches of 2010/11, from a cup page with tables per round (#1865)', () => {
  const season = '2010/11'
  const over = new Date('2027-08-01T12:00:00Z')
  const cup = fixture('wikipedia-cup-tables-2010-11.wiki')
  const titles = pageTitles(season)

  /** The other two pages of the season are the ones of the other tests, read as 2010/11. */
  const serveSeason = (text: string) =>
    serve(
      {},
      {
        routes: {
          [pageUrl('', titles.cup)]: reply(200, text, wiki),
          [pageUrl('', titles.programme)]: reply(200, original.programme, wiki),
          [pageUrl('', titles.standings)]: reply(200, original.standings, wiki),
          ...articleRoutes([cup]),
        },
      },
    )
  const importOver = (server: TestServer, at = over) =>
    importPastSeason(database.db, fetcherFor([server]), season, { clock: () => at, origin: server.origin })
  const cupMatches = () =>
    database.db
      .select()
      .from(matches)
      .where(and(eq(matches.season, season), eq(matches.competition, 'KNVB Beker')))
      .orderBy(asc(matches.matchDate))

  it('stores the two matches with their round, result and goals, and keeps the page as the source', async () => {
    const { server } = await serveSeason(cup)

    expect(await importOver(server)).toMatchObject({ kind: 'imported', season })
    expect(
      (await cupMatches()).map(
        ({ dataSource, goalsAgainst, goalsFor, home, matchDate, opponent, round }) =>
          `${round}|${matchDate}|${opponent}|${home}|${goalsFor}-${goalsAgainst}|${dataSource}`,
      ),
    ).toEqual([
      'Derde ronde|2010-09-21|FC Emmen|false|3-1|wikipedia',
      'Vierde ronde|2010-11-09|NAC Breda|true|0-2|wikipedia',
    ])
    expect(
      (
        await database.db
          .select({ goal: matchGoals, round: matches.round })
          .from(matchGoals)
          .innerJoin(matches, eq(matchGoals.matchId, matches.id))
          .where(and(eq(matches.season, season), eq(matches.competition, 'KNVB Beker')))
          .orderBy(asc(matches.matchDate), asc(matchGoals.id))
      ).map(({ goal, round }) => `${round}|${goal.minute}|${goal.ours}|${goal.sourceName}`),
    ).toEqual([
      'Derde ronde|69|true|Viktor Elm',
      'Derde ronde|82|true|Bas Dost',
      'Derde ronde|84|false|Tjaronn Chery',
      'Derde ronde|86|true|Mika Väyrynen',
      'Vierde ronde|48|false|Matthew Amoah',
      'Vierde ronde|53|false|Robbert Schilder',
    ])
    // The goals of ours are linked to players of 2010/11; the import adds the scorers it finds.
    expect(
      (
        await database.db
          .select({ goal: matchGoals, player: players.sourceName, playerSeason: players.season })
          .from(matchGoals)
          .innerJoin(matches, eq(matchGoals.matchId, matches.id))
          .leftJoin(players, eq(matchGoals.playerId, players.id))
          .where(and(eq(matches.season, season), eq(matches.competition, 'KNVB Beker'), eq(matchGoals.ours, true)))
          .orderBy(asc(matchGoals.id))
      ).map(({ goal, player, playerSeason }) => [goal.sourceName, player, playerSeason]),
    ).toEqual([
      ['Viktor Elm', 'Viktor Elm', season],
      ['Bas Dost', 'Bas Dost', season],
      ['Mika Väyrynen', 'Mika Väyrynen', season],
    ])
    expect(
      (await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.season, season))).map(
        ({ kind, title }) => `${kind}|${title}`,
      ),
    ).toContain(`cup|${titles.cup}`)
  })

  it('changes nothing in a second run', async () => {
    const { server } = await serveSeason(cup)

    await importOver(server)

    const before = await cupMatches()
    const report = await importOver(server, new Date(over.getTime() + hours(1)))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, removed: 0, updated: 0 } })
    expect(await cupMatches()).toEqual(before)
  })

  it('writes nothing, and names the page, when it has another number of matches of ours or a row it does not know', async () => {
    const { server: fewer } = await serveSeason(cup.replace("'''[[sc Heerenveen]]'''", "'''[[FC Utrecht]]'''"))
    const report = await importOver(fewer)

    expect(report).toMatchObject({ kind: 'error' })
    expect(report.kind === 'error' ? report.message : '').toContain(
      `the page '${titles.cup}': it has 1 matches of sc Heerenveen, not 2`,
    )
    expect(await database.db.select().from(matches).where(eq(matches.season, season))).toEqual([])

    const { server: unknown } = await serveSeason(cup.replace('| 1 – 3 (0 – 0)', '| 1 – 3 n.v. (0 – 0)'))
    const unknownRecord = await importOver(unknown)

    expect(unknownRecord).toMatchObject({ kind: 'error' })
    expect(unknownRecord.kind === 'error' ? unknownRecord.message : '').toContain(titles.cup)
    expect(await database.db.select().from(matches).where(eq(matches.season, season))).toEqual([])
  })
})
