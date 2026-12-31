// The command that takes the centenary book out again (`remove-centenary-book.ts`), tried with
// made-up data only: a season of the archive, one of Wikipedia and matches of the editors. The
// database after it must say the same as one that never had the book.
import type { TestDatabase } from '@fansite/db/test-database'

import { closeAccount } from '@fansite/db/close-account'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { encodeGoals, encodeMatch, removeEntry } from '@fansite/db/match-edits'
import {
  adminUsers,
  clubNamePeriods,
  clubs,
  matchAppearances,
  matchBookOriginals,
  matchCards,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchQuotes,
  matchRecords,
  matchSubstitutions,
  matchUnrecordedCards,
  playerRatings,
  players,
  referees,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { CentenaryBookMatch, CentenaryBookSeason } from './centenary-book-file.ts'
import type { CrossTableSeason, FetchedCrossTable } from './old-site-cross-tables.ts'
import type { OldSiteMatch } from './old-site-file.ts'
import type { TestServer } from './test-server.ts'

import { runOldSiteImport } from './import-old-site.ts'
import { runSeasonImport } from './import-season.ts'
import { pageTitles, pageUrl } from './read-wikipedia.ts'
import { runRemoveCentenaryBook } from './remove-centenary-book.ts'
import { articleRoutes } from './test-articles.ts'
import { madeUpMatch, madeUpPlayers } from './test-centenary-book.ts'
import { readDatabaseRows } from './test-database-rows.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

const archiveSeason = '1990/91'
const wikipediaSeason = '2019/20'
const now = new Date('2026-10-25T12:00:00Z')

/**
 * What may differ: the logs of the runs, what was last read and when, and the persons found
 * through a name, which the run that imports the book can find where another one doesn't.
 */
const leftOut = [
  'import_alerts',
  'match_imports',
  'squad_imports',
  'wikipedia_pages',
  'robots_txt',
  'person_pages',
  'person_slugs',
  'person_spellings',
  'persons',
]

const oldClubs = [
  { code: 'hoofdstad', country: 'NL', name: 'Hoofdstad FC' },
  { code: 'havenstad', country: 'NL', name: 'Havenstad' },
]
const codeOf = (name: string) => name.toLowerCase().replace(' ', '.')

function oldMatch(match: Partial<OldSiteMatch>): OldSiteMatch {
  return {
    attendance: null,
    code: 'hoofdstad.thuis',
    competition: 1,
    dateTime: '1990-09-04 19:30:00',
    events: [],
    lineup: [],
    note: null,
    referee: null,
    result: { awayFullTime: 0, awayHalfTime: 0, homeFullTime: 0, homeHalfTime: 0, note: null },
    round: 1,
    season: '9091',
    statistics: { awayCorners: 0, awayFouls: 0, awayOffside: 0, homeCorners: 0, homeFouls: 0, homeOffside: 0 },
    ...match,
  }
}

const archive: OldSiteMatch[] = [
  oldMatch({
    attendance: 2500,
    events: [{ assist: null, event: 1, kind: null, minute: 20, playerCode: codeOf('Jan Spits'), playerName: null }],
    lineup: madeUpPlayers.slice(0, 11).map((name, index) => ({
      minuteIn: 0,
      minuteOut: 0,
      order: index + 1,
      playerCode: codeOf(name),
      playerName: null,
    })),
    referee: 'Oude Fluiter',
    result: { awayFullTime: 0, awayHalfTime: 0, homeFullTime: 1, homeHalfTime: 1, note: null },
  }),
  oldMatch({
    code: 'havenstad.uit',
    dateTime: '1990-09-09 14:30:00',
    result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 1, homeHalfTime: 0, note: null },
    round: 2,
  }),
]

/**
 * The book of 1990/91: the two matches of the archive on other days, a cup match the editors
 * entered and a match that nobody has.
 */
const archiveBook: CentenaryBookSeason = {
  matches: [
    madeUpMatch({
      date: '1990-09-16',
      goals: [
        { minute: 12, ours: true, ownGoal: false, penalty: false, player: 'Klaas Punt' },
        { minute: 40, ours: false, ownGoal: false, penalty: false, player: 'Gast Scorer' },
        { minute: 80, ours: true, ownGoal: false, penalty: true, player: 'Meindert Wissel' },
      ],
      result: { against: 1, extraTime: false, for: 2, penalties: null },
      substitutions: [{ in: 'Meindert Wissel', minute: 60, out: 'Lolke Vleugel' }],
    }),
    madeUpMatch({ date: '1990-09-09', home: false, opponent: 'Havenstad', referee: 'De Vlagger' }),
    madeUpMatch({
      competition: 'KNVB Beker',
      date: '1990-10-03',
      opponent: 'Havenstad',
      referee: 'De Bekerfluit',
      round: 'Eerste ronde',
    }),
    madeUpMatch({
      competition: 'Intertoto Cup',
      date: '1990-08-01',
      opponent: 'VV Nieuwdorp',
      referee: 'De Eenmalige',
      round: 'Ronde 1',
    }),
  ],
  season: archiveSeason,
  version: 1,
}

const crossTables = async (seasons: readonly CrossTableSeason[]): Promise<FetchedCrossTable[]> =>
  seasons.map((season) => ({ ...season, kind: 'none', reason: 'test' }))

/** The pages of 2025/26, moved to a season that the book has. */
const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
    .replaceAll('2025', '2019')
    .replaceAll('2026', '2020')
const wikiPages = {
  cup: fixture('wikipedia-season-cup.wiki'),
  programme: fixture('wikipedia-season-programme.wiki'),
  standings: fixture('wikipedia-season-standings.wiki'),
}
const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Fri, 29 May 2026 08:00:00 GMT' }

let database: TestDatabase
/** The database that never had the book. */
let never: TestDatabase
let folder: string
let bookFolders: { both: string; empty: string }
let server: TestServer

beforeAll(async () => {
  database = await createTestDatabase()
  never = await createTestDatabase()
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-remove-archive-'))
  bookFolders = {
    both: mkdtempSync(path.join(tmpdir(), 'fansite-remove-book-')),
    empty: mkdtempSync(path.join(tmpdir(), 'fansite-remove-book-')),
  }
  writeFileSync(path.join(folder, 'clubs.json'), JSON.stringify({ clubs: oldClubs, version: 3 }))
  writeFileSync(
    path.join(folder, 'players.json'),
    JSON.stringify({
      players: madeUpPlayers.map((name) => ({
        code: codeOf(name),
        country: null,
        firstName: name.split(' ')[0],
        infix: null,
        lastName: name.split(' ')[1],
        line: null,
      })),
      version: 3,
    }),
  )
  writeFileSync(
    path.join(folder, 'matches-9091.json'),
    JSON.stringify({ matches: archive, season: '9091', version: 3 }),
  )

  const routes = Object.fromEntries(
    (['cup', 'programme', 'standings'] as const).map((kind) => [
      pageUrl('', pageTitles(wikipediaSeason)[kind]),
      reply(200, wikiPages[kind], wiki),
    ]),
  )

  server = await startServer({
    ...articleRoutes(Object.values(wikiPages)),
    '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
    ...routes,
  })
})

afterAll(async () => {
  await server?.close()
  for (const one of [folder, ...Object.values(bookFolders ?? {})]) {
    rmSync(one, { force: true, recursive: true })
  }
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
  await never?.drop()
})

beforeEach(async () => {
  for (const one of [database, never]) {
    for (const table of [
      'match_edits',
      'match_changes',
      'matches',
      'players',
      'persons',
      'clubs',
      'referees',
      'league_results',
      'standings',
      'wikipedia_pages',
      'match_imports',
      'squad_completeness',
      'supporters',
      'admin_users',
    ]) {
      await one.pool.query('DELETE FROM ??', [table])
    }
    await one.db.insert(adminUsers).values({ email: 'redactie@example.org', role: 'editor' })
    await one.db.insert(supporters).values({ email: 'fan@example.org', screenName: 'Fan', screenNameKey: 'fan' })
    for (const season of [archiveSeason, wikipediaSeason]) {
      await one.db.insert(players).values(
        madeUpPlayers.map((name) => ({
          searchTerm: name,
          season,
          source: 'statistieken' as const,
          sourceName: name,
        })),
      )
    }
  }
})

afterEach(() => {
  rmSync(path.join(bookFolders.both, '2019-20.json'), { force: true })
})

/**
 * What the editors and the fans had before the book: an entry at a match of the archive, a
 * cup match of their own with a record that has a substitution without a minute, and a grade.
 */
async function addOwnWork(to: TestDatabase) {
  const home = await matchOf(to, 'Hoofdstad FC')
  const away = await matchOf(to, 'Havenstad')
  const [supporter] = await to.db.select().from(supporters)
  const [admin] = await to.db.select().from(adminUsers)

  await enter(to, away.id, { factsEdited: true }, { attendance: 1111, note: 'Wind' })

  const [{ insertId: cup }] = await to.db.insert(matches).values({
    clubId: away.clubId,
    competition: 'KNVB Beker',
    dataSource: 'redactie',
    goalsAgainst: 0,
    goalsFor: 0,
    home: true,
    matchDate: '1990-10-02',
    opponent: 'Havenstad',
    round: 'Eerste ronde',
    season: archiveSeason,
    sourceLine: 'Verzonnen krant',
    status: 'played',
  })

  await to.db.insert(matchRecords).values({
    matchId: cup,
    savedAt: new Date('2026-09-02T12:00:00Z'),
    savedBy: admin!.id,
    source: 'Verzonnen krant',
    status: 'bezig',
  })

  const appearance = async (name: string, place: number, starter: boolean) => {
    const [player] = await to.db
      .select()
      .from(players)
      .where(and(eq(players.season, archiveSeason), eq(players.sourceName, name)))
    const [{ insertId }] = await to.db
      .insert(matchAppearances)
      .values({ matchId: cup, ours: true, place, playerId: player!.id, sourceName: name, starter })

    return insertId
  }
  const out = await appearance('Lolke Vleugel', 1, true)
  const into = await appearance('Nanne Reserve', 2, false)

  await to.db
    .insert(matchSubstitutions)
    .values({ appearanceInId: into, appearanceOutId: out, matchId: cup, minute: null, ours: true })
  await to.db.insert(matchCards).values({ appearanceId: out, kind: 'rood', matchId: cup, minute: null, ours: true })
  await to.db
    .insert(playerRatings)
    .values({ appearanceId: out, createdAt: now, grade: 7, supporterId: supporter!.id, updatedAt: now })

  return { away: away.id, cup, home: home.id }
}

/** An entry of the editors at a match as it is now: the marks, and the values they gave. */
async function enter(
  to: TestDatabase,
  matchId: number,
  marks: { factsEdited?: boolean; goalsEdited?: boolean; kickoffEdited?: boolean; resultEdited?: boolean },
  values: Partial<typeof matches.$inferInsert> = {},
  at = new Date('2026-09-01T12:00:00Z'),
) {
  const [before] = await to.db.select().from(matches).where(eq(matches.id, matchId))
  const goals = await to.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))
  const [admin] = await to.db.select().from(adminUsers)

  await to.db.insert(matchEdits).values({
    beforeGoals: encodeGoals(goals),
    beforeMatch: encodeMatch(before!),
    editedAt: at,
    editedBy: admin!.id,
    matchId,
    ...marks,
  })
  if (Object.keys(values).length > 0) {
    await to.db.update(matches).set(values).where(eq(matches.id, matchId))
  }
}

/** The match of a database against a club, in a competition. */
async function matchOf(
  to: TestDatabase,
  opponent: string,
  competition: CentenaryBookMatch['competition'] = 'Eredivisie',
) {
  const [match] = await to.db
    .select()
    .from(matches)
    .where(and(eq(matches.opponent, opponent), eq(matches.competition, competition), eq(matches.season, archiveSeason)))

  if (match === undefined) {
    throw new Error(`no match against ${opponent}`)
  }

  return match
}

/** The normal imports: `Import old site` and `Import season`. */
async function normalImport(to: TestDatabase, bookFolder: string) {
  const lines: string[] = []
  const write = (line: string) => lines.push(line)
  const code = await runOldSiteImport(to.url, {
    crossTables,
    env: { CENTENARY_BOOK_FOLDER: bookFolder },
    folder,
    titles: async () => ({ kind: 'missing' }) as const,
    write,
  })

  expect(code, lines.join('\n')).toBe(0)

  const season = await runSeasonImport(to.url, wikipediaSeason, {
    clock: () => now,
    makeFetcher: (robots) => fetcherFor([server], { robots }),
    wikipediaOrigin: server.origin,
    write,
  })

  expect(season, lines.join('\n')).toBe(0)
}

/** Runs the command and collects what it prints. */
async function remove(options: Parameters<typeof runRemoveCentenaryBook>[1] = {}) {
  const lines: string[] = []
  const code = await runRemoveCentenaryBook(database.url, {
    env: { CENTENARY_BOOK_FOLDER: bookFolders.empty },
    write: (line) => lines.push(line),
    ...options,
  })

  return { code, text: lines.join('\n') }
}

/** The league matches of Wikipedia as the book has them: the same days, other results. */
async function writeWikipediaBook(from: TestDatabase) {
  const rows = await from.db
    .select()
    .from(matches)
    .where(and(eq(matches.season, wikipediaSeason), eq(matches.competition, 'Eredivisie')))
    .orderBy(asc(matches.matchDate))

  expect(rows.length).toBeGreaterThan(1)

  const book: CentenaryBookSeason = {
    matches: rows.map((row, index) =>
      madeUpMatch({
        date: row.matchDate,
        goals: index === 0 ? [{ minute: 9, ours: true, ownGoal: false, penalty: false, player: 'Klaas Punt' }] : [],
        home: row.home,
        opponent: row.opponent,
        referee: 'De Boekfluit',
        result: { against: 0, extraTime: false, for: index === 0 ? 1 : 0, penalties: null },
      }),
    ),
    season: wikipediaSeason,
    version: 1,
  }

  writeFileSync(path.join(bookFolders.both, '2019-20.json'), JSON.stringify(book))
}

const rowsOf = (one: TestDatabase) => readDatabaseRows(one.pool, leftOut)

/** The import with the book, as the owner runs it. */
async function importTheBook() {
  await normalImport(database, bookFolders.both)

  expect((await database.db.select().from(matchBookOriginals)).length).toBeGreaterThan(3)
}

/** A grade of the fan for a player of ours of a match. */
async function rate(matchId: number, name: string, grade: number) {
  const [player] = await database.db
    .select()
    .from(matchAppearances)
    .where(and(eq(matchAppearances.matchId, matchId), eq(matchAppearances.sourceName, name)))
  const [supporter] = await database.db.select().from(supporters)

  await database.db
    .insert(playerRatings)
    .values({ appearanceId: player!.id, createdAt: now, grade, supporterId: supporter!.id, updatedAt: now })
}

/** Both databases get the normal imports and the work of the editors; only one the book. */
async function setUp() {
  for (const one of [database, never]) {
    await normalImport(one, bookFolders.empty)
  }

  const ids = await addOwnWork(database)

  await addOwnWork(never)
  writeFileSync(path.join(bookFolders.both, '1990-91.json'), JSON.stringify(archiveBook))
  await writeWikipediaBook(database)

  return ids
}

const gradesOf = (matchId: number) =>
  database.db
    .select({ blocked: playerRatings.blocked, grade: playerRatings.grade, name: matchAppearances.sourceName })
    .from(playerRatings)
    .innerJoin(matchAppearances, eq(matchAppearances.id, playerRatings.appearanceId))
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.sourceName))

describe('the command that removes the centenary book', () => {
  it('gives the database of before the import, right after it', async () => {
    await setUp()

    // A cancelled match of a season of the book, which its file lacks: it stays as it is.
    const [club] = await database.db.select().from(clubs).where(eq(clubs.name, 'Havenstad'))
    await database.db.insert(matches).values({
      clubId: club!.id,
      competition: 'Eredivisie',
      dataSource: 'wikipedia',
      dateText: '4 april 1991',
      home: true,
      matchDate: '1991-04-04',
      opponent: 'Havenstad',
      round: 'Wedstrijd 99',
      season: archiveSeason,
      status: 'cancelled',
    })
    const before = await rowsOf(database)

    await importTheBook()
    expect(await rowsOf(database)).not.toEqual(before)

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(text).toContain('1990/91: 3 matches go back to how they were, 1 matches go away')
    expect(text).toContain('1 clubs that nothing refers to any more go away: VV Nieuwdorp')
    expect(await rowsOf(database)).toEqual(before)
  })

  it('brings back the cards of Wikipedia that a later import took away', async () => {
    const { home } = await setUp()

    await database.db
      .insert(matchUnrecordedCards)
      .values({ createdAt: now, kind: 'rood', matchId: home, name: 'Losse Kaart', ours: true })

    const before = await rowsOf(database)

    await importTheBook()
    // As the import of a season does, once the record of the book counts.
    await database.db.delete(matchUnrecordedCards)

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(await rowsOf(database)).toEqual(before)
  })

  it('gives the database it would be without the book, after the normal imports', async () => {
    await setUp()
    await normalImport(never, bookFolders.empty)
    await importTheBook()

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    await normalImport(database, bookFolders.empty)
    expect(await rowsOf(database)).toEqual(await rowsOf(never))
  })

  it('brings back an entry of before the import, and "Invoer weghalen" gives the value of before it', async () => {
    const { away } = await setUp()
    const before = await rowsOf(database)

    await importTheBook()
    await remove({ yes: true })

    const [edit] = await database.db.select().from(matchEdits).where(eq(matchEdits.matchId, away))

    expect(edit).toMatchObject({ factsEdited: true })
    expect(await rowsOf(database)).toEqual(before)
    await removeEntry(database.db, edit!)
    expect(await database.db.select().from(matches).where(eq(matches.id, away))).toMatchObject([
      { attendance: null, note: null },
    ])
  })

  it('keeps an entry made after the import, and returns a record saved after it', async () => {
    const { cup, home } = await setUp()

    await importTheBook()

    const [admin] = await database.db.select().from(adminUsers)
    const later = new Date(Date.now() + 60_000)

    await enter(database, home, { resultEdited: true }, { goalsAgainst: 3, goalsFor: 3 }, later)
    await database.db
      .update(matchRecords)
      .set({ savedAt: later, savedBy: admin!.id, source: 'Latere krant' })
      .where(eq(matchRecords.matchId, cup))

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(text).toContain('an editor saved the record after the import')
    expect(text).toContain('the editors entered this, so it stays')
    expect(text).toContain('sc Heerenveen 3–3 Hoofdstad FC')
    expect(await database.db.select().from(matches).where(eq(matches.id, home))).toMatchObject([
      { dataSource: 'oude-fansite', goalsAgainst: 3, goalsFor: 3, matchDate: '1990-09-04' },
    ])
    expect(await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, cup))).toMatchObject([
      { source: 'Verzonnen krant' },
    ])

    // What "Invoer weghalen" gives has nothing of the book.
    const [edit] = await database.db.select().from(matchEdits).where(eq(matchEdits.matchId, home))

    await removeEntry(database.db, edit!)
    expect(await database.db.select().from(matches).where(eq(matches.id, home))).toMatchObject([
      { goalsAgainst: 0, goalsFor: 1 },
    ])
  })

  it('joins an entry of after the import with the one of before it, and keeps its goals', async () => {
    const { away, home } = await setUp()

    await importTheBook()

    const later = new Date(Date.now() + 60_000)

    await enter(database, away, { goalsEdited: true, resultEdited: true }, { goalsAgainst: 0, goalsFor: 5 }, later)

    // The editors added a goal at the other match, so its goals are theirs from now on.
    await enter(database, home, { goalsEdited: true }, {}, later)
    await database.db.insert(matchGoals).values({ matchId: home, minute: 88, ours: true, sourceName: 'Klaas Punt' })

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)

    const [edit] = await database.db.select().from(matchEdits).where(eq(matchEdits.matchId, away))

    expect(edit).toMatchObject({ factsEdited: true, goalsEdited: true, resultEdited: true })

    const goals = await database.db
      .select({ minute: matchGoals.minute })
      .from(matchGoals)
      .where(eq(matchGoals.matchId, home))

    // The goals are the ones of now.
    expect(goals.map((goal) => goal.minute)).toContain(88)

    await removeEntry(database.db, edit!)
    // The result of before the book, and the facts of before the first entry.
    expect(await database.db.select().from(matches).where(eq(matches.id, away))).toMatchObject([
      { attendance: null, goalsAgainst: 1, goalsFor: 1, matchDate: '1990-09-09', note: null },
    ])
  })

  it('names a grade of a player who was not in the match before the book, and finds a referee again', async () => {
    const { home } = await setUp()

    await importTheBook()

    const [substitute] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, home), eq(matchAppearances.sourceName, 'Meindert Wissel')))
    const [supporter] = await database.db.select().from(supporters)

    await database.db
      .insert(playerRatings)
      .values({ appearanceId: substitute!.id, createdAt: now, grade: 6, supporterId: supporter!.id, updatedAt: now })
    // The referee of before the book was merged away since.
    await database.pool.query("DELETE FROM referees WHERE family_name = 'Fluiter'")

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(text).toContain('1 grade of players by fans goes away')

    const [match] = await database.db.select().from(matches).where(eq(matches.id, home))

    expect(match).toMatchObject({ referee: 'Oude Fluiter' })
    expect((await database.db.select().from(referees)).map((row) => row.id)).toContain(match!.refereeId)
  })

  it('takes out a league match the book added that now has the round of another', async () => {
    await setUp()
    writeFileSync(
      path.join(bookFolders.both, '1990-91.json'),
      JSON.stringify({
        ...archiveBook,
        matches: [...archiveBook.matches, madeUpMatch({ date: '1990-08-05', opponent: 'VV Nieuwdorp' })],
      }),
    )

    const before = await rowsOf(database)

    await importTheBook()
    expect((await matchOf(database, 'VV Nieuwdorp')).round).toBe('Wedstrijd 1')

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(await rowsOf(database)).toEqual(before)
  })

  it('keeps the grades of before the book when an editor saved the record again', async () => {
    const { home } = await setUp()

    await rate(home, 'Klaas Punt', 9)
    await importTheBook()

    // Saving in Beheer writes new rows for the players, and their grades go with the old ones.
    const players = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, home))
    const [admin] = await database.db.select().from(adminUsers)

    await database.db.delete(matchAppearances).where(eq(matchAppearances.matchId, home))
    await database.db.insert(matchAppearances).values(players.map((row) => ({ ...row, id: undefined })))
    await database.db
      .update(matchRecords)
      .set({ savedAt: new Date(Date.now() + 60_000), savedBy: admin!.id })
      .where(eq(matchRecords.matchId, home))

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(await gradesOf(home)).toEqual([{ blocked: false, grade: 9, name: 'Klaas Punt' }])
  })

  it('keeps the grades of an account closed since counting, also of a player the book left out', async () => {
    const { cup } = await setUp()

    await rate(cup, 'Nanne Reserve', 6)
    await importTheBook()

    const [supporter] = await database.db.select().from(supporters)

    await closeAccount(database.db, supporter!.id)

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(await gradesOf(cup)).toEqual([
      { blocked: false, grade: 7, name: 'Lolke Vleugel' },
      { blocked: false, grade: 6, name: 'Nanne Reserve' },
    ])
  })

  it('keeps a grade of one closed account next to the grade of another', async () => {
    const { home } = await setUp()

    await database.db
      .insert(supporters)
      .values({ email: 'ander@example.org', screenName: 'Ander', screenNameKey: 'ander' })
    await rate(home, 'Klaas Punt', 9)
    await importTheBook()

    // The second fan grades the same player after the import, and both close their account.
    const [player] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, home), eq(matchAppearances.sourceName, 'Klaas Punt')))
    const [, other] = await database.db.select().from(supporters).orderBy(asc(supporters.id))

    await database.db.delete(playerRatings).where(eq(playerRatings.appearanceId, player!.id))
    await database.db
      .insert(playerRatings)
      .values({ appearanceId: player!.id, createdAt: now, grade: 5, supporterId: other!.id, updatedAt: now })
    for (const supporter of await database.db.select().from(supporters)) {
      await closeAccount(database.db, supporter.id)
    }

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect((await gradesOf(home)).map((row) => row.grade).toSorted()).toEqual([5, 9])
  })

  it('gives a match of Wikipedia the day as text when the editors gave no time since', async () => {
    await setUp()
    await importTheBook()

    const [match] = await database.db
      .select()
      .from(matches)
      .where(and(eq(matches.season, wikipediaSeason), eq(matches.competition, 'Eredivisie')))
      .orderBy(asc(matches.matchDate))
      .limit(1)

    await enter(database, match!.id, { kickoffEdited: true }, { kickoffAt: null }, new Date(Date.now() + 60_000))

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)

    const [restored] = await database.db.select().from(matches).where(eq(matches.id, match!.id))

    expect(restored).toMatchObject({ dataSource: 'wikipedia', kickoffAt: null })
    expect(restored!.dateText).toEqual(expect.any(String))
  })

  it('keeps what fans added, and names what goes with a match the book added', async () => {
    const { home } = await setUp()

    await importTheBook()

    const added = await matchOf(database, 'VV Nieuwdorp', 'Intertoto Cup')
    const [supporter] = await database.db.select().from(supporters)

    for (const matchId of [home, added.id]) {
      await database.db
        .insert(supporterStories)
        .values({ matchId, submittedAt: now, supporterId: supporter!.id, text: 'Ik stond achter het doel.' })
    }
    await database.db
      .insert(matchQuotes)
      .values({ addedAt: now, matchId: home, screenName: 'Fan', text: 'Mooi.', url: 'https://forum.example.org/2' })
    await database.db.update(matches).set({ forumThread: 'https://forum.example.org/1' }).where(eq(matches.id, home))

    // A grade on a player of the record of the book, given after the import.
    const [punt] = await database.db
      .select()
      .from(matchAppearances)
      .where(and(eq(matchAppearances.matchId, home), eq(matchAppearances.sourceName, 'Klaas Punt')))

    await database.db
      .insert(playerRatings)
      .values({ appearanceId: punt!.id, createdAt: now, grade: 8, supporterId: supporter!.id, updatedAt: now })

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(text).toMatch(/VV Nieuwdorp \(home, match \d+\): goes away, with 1 story of a fan/u)
    expect((await database.db.select().from(supporterStories)).map((row) => row.matchId)).toEqual([home])
    expect(await database.db.select().from(matchQuotes)).toHaveLength(1)
    expect(await database.db.select().from(matches).where(eq(matches.id, home))).toMatchObject([
      { forumThread: 'https://forum.example.org/1' },
    ])

    const ratings = await database.db
      .select({ grade: playerRatings.grade, name: matchAppearances.sourceName })
      .from(playerRatings)
      .innerJoin(matchAppearances, eq(matchAppearances.id, playerRatings.appearanceId))
      .where(eq(matchAppearances.matchId, home))

    expect(ratings).toEqual([{ grade: 8, name: 'Klaas Punt' }])
  })

  it('keeps a club and a referee that something else still points to', async () => {
    await setUp()
    await importTheBook()

    const added = await matchOf(database, 'VV Nieuwdorp', 'Intertoto Cup')

    await database.db.insert(matches).values({
      clubId: added.clubId,
      competition: 'Intertoto Cup',
      dataSource: 'redactie',
      home: false,
      matchDate: '1995-07-01',
      opponent: 'VV Nieuwdorp',
      refereeId: added.refereeId,
      round: 'Ronde 1',
      season: '1995/96',
      sourceLine: 'Verzonnen krant',
      status: 'scheduled',
    })

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect((await database.db.select().from(clubs)).map((row) => row.name)).toContain('VV Nieuwdorp')
    expect((await database.db.select().from(referees)).map((row) => row.id)).toContain(added.refereeId)
  })

  it('keeps a club that the editors gave an earlier name', async () => {
    await setUp()
    await importTheBook()

    const added = await matchOf(database, 'VV Nieuwdorp', 'Intertoto Cup')

    await database.db
      .insert(clubNamePeriods)
      .values({ clubId: added.clubId, name: 'VV Olddorp', position: 2, startDay: '2000-01-01' })

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect((await database.db.select().from(clubs)).map((row) => row.name)).toContain('VV Nieuwdorp')
    expect(await database.db.select().from(clubNamePeriods)).toHaveLength(1)
  })

  it('names a story that a fan sends while it waits for the match', async () => {
    await setUp()
    await importTheBook()

    const added = await matchOf(database, 'VV Nieuwdorp', 'Intertoto Cup')
    const [supporter] = await database.db.select().from(supporters)
    const fan = await database.pool.getConnection()

    try {
      // The fan holds the match while the command starts, and saves after it.
      await fan.query('BEGIN')
      await fan.query('SELECT id FROM matches WHERE id = ? FOR UPDATE', [added.id])

      const removing = remove({ yes: true })

      await new Promise((resolve) => setTimeout(resolve, 1000))
      await fan.query(
        'INSERT INTO supporter_stories (match_id, supporter_id, text, submitted_at) VALUES (?, ?, ?, ?)',
        [added.id, supporter!.id, 'Ik stond achter het doel.', now],
      )
      await fan.query('COMMIT')

      const { code, text } = await removing

      expect(code, text).toBe(0)
      expect(text).toContain('1 story of a fan')
    } finally {
      fan.release()
    }
  })

  it('removes one season and leaves the other as it was', async () => {
    await setUp()
    await importTheBook()

    const seasonRows = async () => {
      const rows = await database.db
        .select()
        .from(matches)
        .where(eq(matches.season, wikipediaSeason))
        .orderBy(asc(matches.id))
      const ids = rows.map((row) => row.id)

      return {
        goals: await database.db
          .select()
          .from(matchGoals)
          .where(inArray(matchGoals.matchId, ids))
          .orderBy(matchGoals.id),
        kept: await database.db
          .select()
          .from(matchBookOriginals)
          .where(inArray(matchBookOriginals.matchId, ids))
          .orderBy(matchBookOriginals.matchId),
        players: await database.db
          .select()
          .from(matchAppearances)
          .where(inArray(matchAppearances.matchId, ids))
          .orderBy(matchAppearances.id),
        records: await database.db
          .select()
          .from(matchRecords)
          .where(inArray(matchRecords.matchId, ids))
          .orderBy(matchRecords.matchId),
        rows,
      }
    }
    const before = await seasonRows()

    expect(before.kept.length).toBeGreaterThan(0)
    const { code, text } = await remove({ season: archiveSeason, yes: true })

    expect(code, text).toBe(0)
    expect(await seasonRows()).toEqual(before)
  })

  it('lets a proposal that the book put aside wait again', async () => {
    const { home } = await setUp()

    await database.db.insert(matchChanges).values({
      changed: 'goalsFor',
      class: 'suspicious',
      competition: 'Eredivisie',
      firstSeenAt: now,
      lastSeenAt: now,
      matchId: home,
      newValue: '2',
      oldValue: '1',
      part: 'result',
      reason: 'test',
      round: 'Wedstrijd 1',
      season: archiveSeason,
      status: 'pending',
    })
    await importTheBook()
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ resolution: 'replaced' }])

    const { code, text } = await remove({ yes: true })

    expect(code, text).toBe(0)
    expect(text).toContain('1 proposals that the book put aside wait for the editors again')
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { decidedAt: null, resolution: null, status: 'pending' },
    ])
  })

  it('writes nothing without --yes, says the same as the real run, and changes nothing a second time', async () => {
    await setUp()
    await importTheBook()

    const before = await rowsOf(database)
    const look = await remove()

    expect(look.code, look.text).toBe(0)
    expect(look.text).toContain('nothing was changed. Run it again with --yes')
    expect(await rowsOf(database)).toEqual(before)

    const done = await remove({ yes: true })

    expect(done.text.split('\n').slice(0, -1)).toEqual(look.text.split('\n').slice(0, -1))

    const after = await rowsOf(database)
    const again = await remove({ yes: true })

    expect(again.code).toBe(0)
    expect(again.text).toContain('There is no match of the centenary book to remove')
    expect(await rowsOf(database)).toEqual(after)
  })

  it('stops while a file of the book is still in its folder', async () => {
    await setUp()
    await importTheBook()

    const before = await rowsOf(database)
    const env = { CENTENARY_BOOK_FOLDER: bookFolders.both }
    const real = await remove({ env, yes: true })

    expect(real.code).toBe(1)
    expect(real.text).toContain('Still in the folder of the book: 1990-91.json, 2019-20.json')
    expect((await remove({ env })).code).toBe(0)
    expect(await rowsOf(database)).toEqual(before)
  })

  it('stops at a match of the book without a kept row, and writes nothing', async () => {
    const { home } = await setUp()

    await importTheBook()
    await database.db.delete(matchBookOriginals).where(eq(matchBookOriginals.matchId, home))

    const before = await rowsOf(database)
    const { code, text } = await remove({ yes: true })

    expect(code).toBe(1)
    expect(text).toContain('1 matches of the book have no kept row')
    expect(await rowsOf(database)).toEqual(before)
  })

  it('stops when a match that stays holds the round a match goes back to', async () => {
    const { cup } = await setUp()

    await importTheBook()

    const [moved] = await database.db.select().from(matches).where(eq(matches.id, cup))

    await database.db.update(matches).set({ round: 'Tweede ronde' }).where(eq(matches.id, cup))
    await database.db.insert(matches).values({
      clubId: moved!.clubId,
      competition: 'KNVB Beker',
      dataSource: 'redactie',
      home: false,
      matchDate: '1991-05-01',
      opponent: moved!.opponent,
      round: 'Eerste ronde',
      season: archiveSeason,
      sourceLine: 'Verzonnen krant',
      status: 'scheduled',
    })

    const { code, text } = await remove({ yes: true })

    expect(code).toBe(1)
    expect(text).toContain('holds that round')
  })

  it('does nothing while an import is running', async () => {
    await setUp()

    await withLock(database.pool, lockNameFor(database.url, 'import'), 0, async () => {
      const { code, text } = await remove({ yes: true })

      expect(code).toBe(1)
      expect(text).toContain('An import is still running')
    })
  })

  it.each(['1990', 'all'])('refuses %s as a season', async (season) => {
    expect(await remove({ season })).toMatchObject({ code: 1 })
  })
})
