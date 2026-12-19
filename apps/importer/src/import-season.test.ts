import type { MatchChange } from '@fansite/db/schema'
import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { listSeasonMatches, listSeasonStandings, listWikipediaPages } from '@fansite/db/queries'
import {
  clubs,
  matchChanges,
  matches,
  matchGoals,
  matchImports,
  matchPenaltyMisses,
  persons,
  players,
  standings,
  wikipediaPages,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Handler, TestServer } from './test-server.ts'

import { changesUsage, nameChange, parseChangesArguments, runChangesCommand } from './import-changes.ts'
import { importMatches, importPastSeason } from './import-matches.ts'
import {
  fromSeasonUsage,
  parseFromSeason,
  parseSeason,
  runSeasonImport,
  runSeasonsImport,
  seasonUsage,
} from './import-season.ts'
import { transfersPageTitle } from './read-transfers.ts'
import { europaLeaguePage, pageTitles, pageUrl, readEuropaLeague, readStandings } from './read-wikipedia.ts'
import { showStatus } from './status.ts'
import { articleRoutes } from './test-articles.ts'
import { fetcherFor, reply, startServer, writeWithoutCoverage } from './test-server.ts'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Fri, 29 May 2026 08:00:00 GMT' }

/** Sunday 25 October 2026: the current season is 2026/27 and 2025/26 is over. */
const now = new Date('2026-10-25T12:00:00Z')

type Pages = { cup: string; programme: string; standings: string }

/** The pages of the season that is over, as Wikipedia has them. */
const lastSeason: Pages = {
  cup: fixture('wikipedia-season-cup.wiki'),
  programme: fixture('wikipedia-season-programme.wiki'),
  standings: fixture('wikipedia-season-standings.wiki'),
}

/** The pages of the current season. */
const thisSeason: Pages = {
  cup: fixture('wikipedia-cup.wiki'),
  programme: fixture('wikipedia-programme.wiki'),
  standings: fixture('wikipedia-standings.wiki'),
}

const past = '2025/26'
const current = '2026/27'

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
    'match_changes',
    'matches',
    'persons',
    'players',
    'league_results',
    'standings',
    'wikipedia_pages',
    'match_imports',
    'squad_imports',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/**
 * The same table in the form of the older seasons (a wikitable with the column PA), in which
 * the clubs of `deductions` lose that many points: their points are the ones after it.
 */
function olderTable(page: string, deductions: Record<string, number>) {
  const header = ['pos', 'club', 'gs', 'w', 'g', 'v', 'pnt', 'PA', 'dv', 'dt', 'ds']
    .map((name) => `!{{afkorting|${name}|${name}}}`)
    .join('\n')
  const body = read(page)
    .map((row) => {
      const deducted = deductions[row.club] ?? 0
      const difference = `${row.goalDifference < 0 ? '−' : '+'}${Math.abs(row.goalDifference)}`

      return `|-\n| ${row.position}. || [[${row.club}]] || ${row.played} || ${row.won} || ${row.drawn} || ${row.lost} || '''${row.points - deducted}''' || ${deducted === 0 ? '' : `−${deducted}`} || ${row.goalsFor} || ${row.goalsAgainst} || ${difference}`
    })
    .join('\n')

  return `== Standen ==\n=== Eindstand ===\n{| class="wikitable"\n${header}\n${body}\n|}\n`
}

/** The rows of a table of Wikipedia, with the points as the page gives them. */
function read(page: string) {
  const table = readStandings(page)

  if (table.kind === 'error') {
    throw new Error(table.message)
  }

  return table.rows
}

/** Runs the command at the moment `now` against this server, and collects what it prints. */
async function runCommand(server: TestServer, argument: string | undefined) {
  const lines: string[] = []
  const code = await runSeasonImport(database.url, argument, {
    clock: () => now,
    makeFetcher: (robots) => fetcherFor([server], { robots }),
    wikipediaOrigin: server.origin,
    write: (line) => lines.push(line),
  })

  return { code, lines }
}

/**
 * Starts a web server that serves the pages of both seasons the way Wikipedia does. The page of
 * the play-offs is served for the season that is over only when the test gives it: the season
 * that is going has none yet, and Wikipedia answers 404 for a page that is not there.
 */
async function serve({
  last = lastSeason,
  now: thisOne = thisSeason,
  playoffs,
}: { last?: Pages; now?: Pages; playoffs?: string } = {}) {
  const routes: Record<string, Handler> = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }

  for (const [season, pages] of [
    [past, last],
    [current, thisOne],
  ] as const) {
    for (const kind of ['cup', 'programme', 'standings'] as const) {
      routes[pageUrl('', pageTitles(season)[kind])] = reply(200, pages[kind], wiki)
    }
  }
  if (playoffs !== undefined) {
    routes[pageUrl('', pageTitles(past).playoffs)] = reply(200, playoffs, wiki)
  }

  const server = await startServer({
    ...articleRoutes([...Object.values(last), ...Object.values(thisOne), playoffs ?? '']),
    ...routes,
  })

  servers.push(server)

  return server
}

/** The requests for the pages of a season, not those for robots.txt and for club articles. */
const pageRequests = (server: TestServer) => {
  const seasonPages = new Set(
    ['2012/13', past, current].flatMap((season) => [
      ...Object.values(pageTitles(season)).map((title) => pageUrl('', title)),
      ...(europaLeaguePage(season) === undefined ? [] : [pageUrl('', europaLeaguePage(season) ?? '')]),
    ]),
  )

  return server.paths().filter((path) => path !== undefined && seasonPages.has(path))
}

/** Every row the import writes for a season, to see that a run changed none of them. */
async function rowsOf(season: string) {
  return {
    goals: (
      await database.db
        .select({ goal: matchGoals })
        .from(matchGoals)
        .innerJoin(matches, eq(matchGoals.matchId, matches.id))
        .where(eq(matches.season, season))
        .orderBy(asc(matchGoals.id))
    ).map((row) => ({ ...row.goal, id: 0, matchId: 0 })),
    health: await database.db.select().from(matchImports).where(eq(matchImports.season, season)),
    matches: (await database.db.select().from(matches).where(eq(matches.season, season)).orderBy(asc(matches.id))).map(
      (row) => ({ ...row, id: 0 }),
    ),
    pages: await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.season, season)),
    standings: await database.db.select().from(standings).where(eq(standings.season, season)),
  }
}

describe('the season of the command', () => {
  it.each(['2025/26', '2024/25', '1999/00', '2009/10'])('accepts %s, a season that is over', (argument) => {
    expect(parseSeason(argument, now)).toEqual({ kind: 'season', season: argument })
  })

  it.each([
    [undefined, 'No season given'],
    ['', 'No season given'],
    ['2025', 'is not a season'],
    ['2025-26', 'is not a season'],
    ['2025/2026', 'is not a season'],
    ['25/26', 'is not a season'],
    ['2025/26 ', 'is not a season'],
    [' 2025/26', 'is not a season'],
    ['2025/26\n2024/25', 'is not a season'],
    ['2025/27', 'second year must follow the first'],
    ['2025/25', 'second year must follow the first'],
    ['2026/26', 'second year must follow the first'],
    ['2026/27', 'is the current season'],
    ['2027/28', 'has not started yet'],
    ['2030/31', 'has not started yet'],
  ])('refuses %j with a sentence and the usage', (argument, reason) => {
    const parsed = parseSeason(argument, now)

    expect(parsed.kind).toBe('refused')
    expect(parsed.kind === 'refused' ? parsed.message : '').toContain(reason)
    expect(parsed.kind === 'refused' ? parsed.message : '').toContain(seasonUsage)
  })

  it('moves on with the clock: on 1 July the season that just ended is over', () => {
    expect(parseSeason('2026/27', new Date('2027-06-30T12:00:00Z')).kind).toBe('refused')
    expect(parseSeason('2026/27', new Date('2027-07-01T00:00:00Z'))).toEqual({ kind: 'season', season: '2026/27' })
  })
})

describe('the seasons of the command for all seasons', () => {
  it.each([
    ['2025/26', now, ['2025/26']],
    ['2023/24', now, ['2023/24', '2024/25', '2025/26']],
    ['2020/21', now, ['2020/21', '2021/22', '2022/23', '2023/24', '2024/25', '2025/26']],
    ['1999/00', new Date('2001-08-01T00:00:00Z'), ['1999/00', '2000/01']],
  ])('reads from %s the seasons that are over, the oldest first', (argument, at, seasons) => {
    expect(parseFromSeason(argument, at)).toEqual({ kind: 'seasons', seasons })
  })

  it('ends at the last season that is over, and moves on with the clock', () => {
    expect(parseFromSeason('2025/26', new Date('2026-06-30T12:00:00Z'))).toMatchObject({ kind: 'refused' })
    expect(parseFromSeason('2025/26', new Date('2026-07-01T00:00:00Z'))).toEqual({
      kind: 'seasons',
      seasons: ['2025/26'],
    })
    expect(parseFromSeason('2025/26', new Date('2027-07-01T00:00:00Z'))).toEqual({
      kind: 'seasons',
      seasons: ['2025/26', '2026/27'],
    })
  })

  it.each([
    [undefined, 'No season given'],
    ['', 'No season given'],
    ['2025', 'is not a season'],
    ['2025/2026', 'is not a season'],
    [' 2020/21', 'is not a season'],
    ['2020/21\n2021/22', 'is not a season'],
    ['2025/27', 'second year must follow the first'],
    ['2026/27', 'is the current season'],
    ['2027/28', 'has not started yet'],
    ['2030/31', 'has not started yet'],
  ])('refuses %j with a sentence and the usage', (argument, reason) => {
    const parsed = parseFromSeason(argument, now)

    expect(parsed.kind).toBe('refused')
    expect(parsed.kind === 'refused' ? parsed.message : '').toContain(reason)
    expect(parsed.kind === 'refused' ? parsed.message : '').toContain(fromSeasonUsage)
  })
})

describe('the command', () => {
  it('gives a missed penalty of the line-ups its person in the same run (#2209)', async () => {
    const page = fixture('wikipedia-lineups-2016-17.wiki').replace(
      '{{Goal|67}} [[Elvio van Overbeek]]',
      '{{Goal|67}} [[Elvio van Overbeek]]<br /> [[Testnemer]] {{Penmis|naast|30}}',
    )
    const [match] = await withClubs(database.db, [
      {
        competition: 'KNVB Beker',
        goalsAgainst: 1,
        goalsFor: 5,
        home: true,
        kickoffAt: new Date('2016-09-20T18:45:00Z'),
        matchDate: '2016-09-20',
        opponent: 'De Graafschap',
        round: 'eerste ronde',
        season: '2016/17',
        status: 'played',
      },
    ])

    await database.db.insert(matches).values(match!)
    await database.db
      .insert(players)
      .values(
        [
          'Erwin Mulder',
          'Stefano Marzo',
          'Jerry St. Juste',
          'Shay Facey',
          'Lucas Bijker',
          'Yuki Kobayashi',
          'Simon Thern',
          'Stijn Schaars',
          'Luciano Slagveer',
          'Reza Ghoochannejhad',
          'Arber Zeneli',
          'Pelle van Amersfoort',
          'Younes Namli',
          'Henk Veerman',
        ].map((name) => ({ searchTerm: name, season: '2016/17', source: 'selectie' as const, sourceName: name })),
      )
    const [person] = await database.db.insert(persons).values({ wikipediaPage: 'Testnemer' }).$returningId()
    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      [pageUrl('', transfersPageTitle('2016/17'))]: reply(200, page, wiki),
    })

    servers.push(server)
    await runCommand(server, '2016/17')

    expect(await database.db.select().from(matchPenaltyMisses)).toEqual([
      expect.objectContaining({ name: 'Testnemer', ours: false, personId: person!.id }),
    ])
  })

  it('reads 2025/26 into the tables: 34 league matches, the cup, the goals and the table', async () => {
    const server = await serve()

    const { code, lines } = await runCommand(server, past)

    expect(code).toBe(0)
    expect(
      lines
        .flatMap((line) => line.split('\n'))
        .filter((line) => !/: (new (club|name) |persons: |\d+ players? added from a goal: )/u.test(line)),
    ).toEqual([
      'Matches 2025/26: 38 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-05-17',
      'Matches 2025/26: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed',
      'Missed penalties: 1 got a person through the page of the player, 0 left without (nobody has the page).',
    ])
    expect(pageRequests(server)).toHaveLength(4)

    const stored = await database.db.select().from(matches).orderBy(asc(matches.matchDate))
    const league = stored.filter((match) => match.competition === 'Eredivisie')

    expect(stored.every((match) => match.season === past)).toBe(true)
    expect(league).toHaveLength(34)
    expect(league.filter((match) => match.home)).toHaveLength(17)
    expect(stored.filter((match) => match.competition === 'KNVB Beker')).toHaveLength(4)
    expect(stored.every((match) => match.status === 'played')).toBe(true)
    expect(league.find((match) => match.round === 'Speelronde 33')).toMatchObject({
      goalsAgainst: 2,
      goalsFor: 0,
      home: false,
      kickoffAt: new Date('2026-05-10T14:45:00Z'),
      matchDate: '2026-05-10',
      note: 'Gestaakt in minuut 82. Het restant is op 11 mei gespeeld in het Abe Lenstra Stadion.',
      opponent: 'NAC Breda',
      stadium: 'Rat Verlegh Stadion',
    })
    expect(stored.filter((match) => match.note !== null)).toHaveLength(1)

    const table = await database.db.select().from(standings).orderBy(asc(standings.position))

    expect(table).toHaveLength(18)
    expect(table.every((row) => row.season === past && row.validOn === '2026-05-17')).toBe(true)
    expect(table[7]).toMatchObject({ club: 'sc Heerenveen', played: 34, points: 51, position: 8 })

    expect(await database.db.select().from(wikipediaPages).orderBy(asc(wikipediaPages.kind))).toMatchObject([
      { kind: 'standings', season: past, title: 'Eredivisie 2025/26 (mannenvoetbal)' },
      { kind: 'programme', season: past, title: 'Eredivisie 2025/26 (mannenvoetbal)/Wedstrijden' },
      { kind: 'cup', season: past, title: 'KNVB Beker 2025/26 (mannen)' },
    ])
    expect(await database.db.select().from(matchImports)).toMatchObject([
      { failuresInARow: 0, lastOutcome: 'imported', season: past },
    ])
  })

  it('writes the points a club lost to a deduction, reads them back, and keeps the points of the page', async () => {
    const standingsPage = olderTable(lastSeason.standings, { Feyenoord: 6, 'NAC Breda': 1 })
    const server = await serve({ last: { ...lastSeason, standings: standingsPage } })

    const { code, lines } = await runCommand(server, past)

    expect(code).toBe(0)
    expect(lines.join('\n')).toContain('table of 18 clubs for 2026-05-17')
    expect(lines.join('\n')).not.toMatch(/warning|error|deduction/iu)

    const table = await listSeasonStandings(database.db, past)
    const kept = read(lastSeason.standings)

    expect(table.filter((row) => row.pointsDeducted > 0)).toMatchObject([
      { club: 'Feyenoord', points: kept.find((row) => row.club === 'Feyenoord')!.points - 6, pointsDeducted: 6 },
      { club: 'NAC Breda', points: kept.find((row) => row.club === 'NAC Breda')!.points - 1, pointsDeducted: 1 },
    ])
    expect(table.filter((row) => row.pointsDeducted === 0)).toHaveLength(16)
    expect(table.find((row) => row.club === 'sc Heerenveen')).toMatchObject({ played: 34, points: 51 })
  })

  it('reads the play-offs for the Conference League of a season that is over: the page of the year it ended in', async () => {
    const server = await serve({ playoffs: fixture('wikipedia-playoffs-2026.wiki') })

    const { code, lines } = await runCommand(server, past)

    expect(code).toBe(0)
    expect(
      lines
        .flatMap((line) => line.split('\n'))
        .filter((line) => !/: (new (club|name) |persons: |\d+ players? added from a goal: )/u.test(line)),
    ).toEqual([
      'Matches 2025/26: 39 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-05-17',
      'Matches 2025/26: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed',
      'Missed penalties: 1 got a person through the page of the player, 0 left without (nobody has the page).',
    ])
    expect(pageRequests(server)).toContain('/wiki/Play-offs_Nederlands_voetbal_2026?action=raw')
    expect(
      await database.db.select().from(matches).where(eq(matches.competition, 'Play-offs Conference League')),
    ).toMatchObject([{ goalsAgainst: 3, goalsFor: 2, opponent: 'FC Utrecht', round: 'Halve finale', season: past }])
    expect(await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.kind, 'playoffs'))).toMatchObject([
      { season: past, title: 'Play-offs Nederlands voetbal 2026' },
    ])
  })

  it('reads the play-offs for the Europa League from the same page, as a competition of their own', async () => {
    const server = await serve({ playoffs: fixture('wikipedia-playoffs-2015.wiki') })

    const { code } = await runCommand(server, past)
    const stored = await database.db
      .select()
      .from(matches)
      .where(eq(matches.competition, 'Play-offs Europa League'))
      .orderBy(asc(matches.matchDate))

    expect(code).toBe(0)
    expect(
      stored.map((match) => [match.round, match.opponent, match.goalsFor, match.goalsAgainst, match.extraTime]),
    ).toEqual([
      ['Eerste ronde, wedstrijd 1/2', 'Feyenoord', 1, 0, false],
      ['Eerste ronde, wedstrijd 2/2', 'Feyenoord', 2, 2, true],
      ['Tweede ronde, wedstrijd 1/2', 'Vitesse', 2, 2, false],
      ['Tweede ronde, wedstrijd 2/2', 'Vitesse', 2, 5, false],
    ])
    expect(
      await database.db.select().from(matches).where(eq(matches.competition, 'Play-offs Conference League')),
    ).toEqual([])
    expect(await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.kind, 'playoffs'))).toMatchObject([
      { season: past, title: 'Play-offs Nederlands voetbal 2026' },
    ])
  })

  it.each(['2022-23', '2024-25'])('reads a season whose cup page has the older layout (%s)', async (cupSeason) => {
    const cup = fixture(`wikipedia-cup-${cupSeason}.wiki`)
    const server = await serve({ last: { ...lastSeason, cup } })

    const { code, lines } = await runCommand(server, past)
    const stored = await database.db.select().from(matches).where(eq(matches.competition, 'KNVB Beker'))

    expect(code).toBe(0)
    expect(
      lines
        .flatMap((line) => line.split('\n'))
        .filter((line) => !/: (new (club|name) |persons: |\d+ players? added from a goal: )/u.test(line)),
    ).toEqual([
      `Matches 2025/26: ${34 + stored.length} new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-05-17`,
      'Matches 2025/26: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed',
    ])
    expect(stored).toHaveLength(cupSeason === '2022-23' ? 4 : 3)
    expect(stored.every((match) => match.status === 'played')).toBe(true)
    expect(stored.find((match) => match.round === 'Eerste ronde')).toMatchObject(
      cupSeason === '2022-23'
        ? { extraTime: true, goalsAgainst: 2, goalsFor: 4, home: false, opponent: 'HSV Hoek' }
        : { extraTime: false, goalsAgainst: 2, goalsFor: 3, home: false, opponent: 'IJsselmeervogels' },
    )
  })

  it('stops with the name of the match when a cup score is of a layout we do not know, and writes nothing', async () => {
    const cup = fixture('wikipedia-cup-2022-23.wiki').replace('2 – 0 (0 – 0)', '2 – 0 [0 – 0]')
    const server = await serve({ last: { ...lastSeason, cup } })

    const { code, lines } = await runCommand(server, past)

    expect(code).toBe(1)
    expect(lines.join('\n')).toContain("Tweede ronde (KNVB Beker) has a score we do not know: '2 – 0 [0 – 0]'")
    expect(await database.db.select().from(matches)).toEqual([])
  })

  it('reads no squad table, and makes a player of each scorer of ours with a page, without an error or a warning (#1024)', async () => {
    const server = await serve()

    await runCommand(server, past)

    const goals = await database.db.select().from(matchGoals)
    const made = await database.db.select().from(players)
    // A goal of ours is one of a player of ours: not an own goal that counts for us.
    const withPage = goals.filter((goal) => goal.ours !== goal.ownGoal && goal.wikipediaPage !== null)

    expect(goals.length).toBeGreaterThan(50)
    expect(withPage.length).toBeGreaterThan(0)
    expect(withPage.every((goal) => goal.playerId !== null)).toBe(true)
    expect(made.length).toBeGreaterThan(0)
    expect(made.every((player) => player.season === past && player.source === 'doelpunten')).toBe(true)
    expect(made.every((player) => player.personId !== null && player.wikipediaPage !== null)).toBe(true)
    expect((await database.db.select().from(matchImports))[0]).toMatchObject({ lastError: null, lastWarning: null })

    const kemper = await database.db
      .select()
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(eq(matches.round, 'Speelronde 33'))
      .orderBy(asc(matchGoals.id))

    expect(kemper.map((row) => [row.match_goals.sourceName, row.match_goals.minute, row.match_goals.penalty])).toEqual([
      ['Kemper', 36, false],
      ['Kemper', 74, true],
    ])
  })

  it('changes nothing the second time: everything is unchanged', async () => {
    const server = await serve()

    await runCommand(server, past)

    const before = await rowsOf(past)
    const second = await runCommand(server, past)

    expect(second).toEqual({
      code: 0,
      lines: [
        'Matches 2025/26: 0 new, 0 updated, 38 unchanged, 0 removed; table of 18 clubs for 2026-05-17\nMatches 2025/26: league results of all clubs: 0 new, 0 updated, 306 unchanged, 0 removed',
      ],
    })
    expect(pageRequests(server)).toHaveLength(8)
    expect((await rowsOf(past)).matches).toEqual(before.matches)
    expect((await rowsOf(past)).goals).toEqual(before.goals)
  })

  it('leaves the rows of the current season alone, and the hourly import leaves 2025/26 alone', async () => {
    const server = await serve()
    const hourly = () => importMatches(database.db, fetcherFor([server]), { clock: () => now, origin: server.origin })

    expect((await hourly()).kind).toBe('imported')

    const current26 = await rowsOf(current)

    expect(current26.matches).toHaveLength(35)

    await runCommand(server, past)

    expect(await rowsOf(current)).toEqual(current26)

    const last = await rowsOf(past)

    // Later the hourly import reads the current season again, and not the one that is over.
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    const requests = pageRequests(server).length

    expect(
      (await importMatches(database.db, fetcherFor([server]), { clock: () => later, origin: server.origin })).kind,
    ).toBe('imported')
    expect(
      pageRequests(server)
        .slice(requests)
        .every((path) => path?.includes('2026/27') || path?.includes('voetbal_2027')),
    ).toBe(true)
    expect(await rowsOf(past)).toEqual(last)
    expect((await rowsOf(current)).matches).toEqual(current26.matches)
  })

  it('refuses a wrong season before it asks Wikipedia or writes anything', async () => {
    const server = await serve()

    for (const argument of [undefined, 'abc', '2025/27', current, '2027/28']) {
      const { code, lines } = await runCommand(server, argument)

      expect(code).toBe(1)
      expect(lines.join('\n')).toContain(seasonUsage)
    }

    expect(server.paths()).toEqual([])
    expect(await database.db.select().from(matches)).toEqual([])
    expect(await database.db.select().from(matchImports)).toEqual([])
    expect(await database.db.select().from(wikipediaPages)).toEqual([])
  })

  it.each([current, '2027/28', '2025/xyz', '2025/27', '2025', ''])(
    'refuses %j even when the function is called directly',
    async (season) => {
      const server = await serve()
      const report = await importPastSeason(database.db, fetcherFor([server]), season, {
        clock: () => now,
        origin: server.origin,
      })

      expect(report).toMatchObject({ kind: 'error', season })
      expect(server.paths()).toEqual([])
    },
  )

  it('writes no health for a season it refuses', async () => {
    const server = await serve()

    await importPastSeason(database.db, fetcherFor([server]), current, { clock: () => now, origin: server.origin })
    expect(await database.db.select().from(matchImports)).toEqual([])
  })

  it('stops with an error that names the match when a stopped match has no later block, and writes nothing', async () => {
    const server = await serve({
      last: {
        ...lastSeason,
        programme: lastSeason.programme.replace(/\|date = 11 mei 2026<ref>[\s\S]*?\n\}\}\n/u, ''),
      },
    })

    expect(lastSeason.programme).not.toBe(
      lastSeason.programme.replace(/\|date = 11 mei 2026<ref>[\s\S]*?\n\}\}\n/u, ''),
    )

    const { code, lines } = await runCommand(server, past)

    expect(code).toBe(1)
    expect(lines.join('\n')).toContain('Speelronde 33 (Eredivisie) was stopped')
    expect(await database.db.select().from(matches)).toEqual([])
    expect(await database.db.select().from(standings)).toEqual([])
    expect(await database.db.select().from(matchImports)).toMatchObject([
      { failuresInARow: 1, lastOutcome: 'error', season: past },
    ])
  })

  it('does nothing while an import holds the lock, and says so', async () => {
    const server = await serve()
    const held = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, () => runCommand(server, past))

    expect(held.ran && held.result.code).toBe(1)
    expect(held.ran && held.result.lines.join('\n')).toContain('An import is still running')
    expect(server.paths()).toEqual([])
    expect(await database.db.select().from(matches)).toEqual([])
  })
})

describe('the line-ups on the page of a season (#2203)', () => {
  const lineups = readFileSync(new URL('./fixtures/wikipedia-lineups-2014-15.wiki', import.meta.url), 'utf8')

  it('are read by the import of the season', async () => {
    const title = 'Sc Heerenveen in het seizoen 2014/15 (mannen)'
    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      [pageUrl('', title)]: reply(200, lineups, wiki),
    })

    servers.push(server)

    const { lines } = await runCommand(server, '2014/15')

    expect(server.paths()).toContain(pageUrl('', title))
    expect(lines.join('\n')).toContain('Line-ups 2014/15: 0 written')
  })
})

describe('a season of the archive of the Fansite without a page with matches (#1637)', () => {
  const noPage = (season: string) =>
    `Matches ${season}: no matches page for this season, the matches come from the archive of the Fansite`

  it('is no fault: the line says why, the command exits with 0, and nothing is stored', async () => {
    const server = await serve()

    // 1992/93 is not in the list: it has the page of the nacompetitie (#1804).
    for (const season of ['1990/91', '1991/92', '1993/94', '1994/95']) {
      const { code, lines } = await runCommand(server, season)

      expect(lines, season).toEqual([noPage(season)])
      expect(code, season).toBe(0)
    }
    expect(await database.db.select().from(matches)).toEqual([])
  })

  it('stays a fault for a season outside the archive, with exit code 1', async () => {
    const server = await serve()

    for (const season of ['1989/90', '2007/08']) {
      const { code, lines } = await runCommand(server, season)

      expect(code, season).toBe(1)
      expect(lines.join('\n'), season).toMatch(/^Matches \d{4}\/\d{2}: warning, nothing changed/u)
    }
  })

  it('stays a fault for another failure of a season of the archive, such as a server error', async () => {
    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      [pageUrl('', pageTitles('1993/94').programme)]: reply(500, 'Oeps'),
    })

    servers.push(server)

    const { code, lines } = await runCommand(server, '1993/94')

    expect(code).toBe(1)
    expect(lines.join('\n')).toMatch(/^Matches 1993\/94: warning, nothing changed/u)
  })

  it('is no fault in the command for all seasons either, which sums up with 1 of 1 read', async () => {
    const server = await serve()
    const lines: string[] = []
    const code = await runSeasonsImport(database.url, '1993/94', {
      clock: () => new Date('1994-10-25T12:00:00Z'),
      makeFetcher: (robots) => fetcherFor([server], { robots }),
      wikipediaOrigin: server.origin,
      write: (line) => lines.push(line),
    })

    expect(code).toBe(0)
    expect(lines).toEqual([noPage('1993/94'), 'Seasons: 1 of 1 read.'])
  })
})

describe('2006/07: the programme of the season goes before the cross table (#1637)', () => {
  /** A cross table whose cell for the match at Ajax is not the result of the league match. */
  const crossTable = [
    '=== Uitslagen ===',
    '{| class="wikitable"',
    '! Thuis (beneden) / Uit (rechts)',
    '! [[AFC Ajax|AJA]]',
    '! [[sc Heerenveen|HEE]]',
    '|-',
    "|align=right|'''[[AFC Ajax|Ajax]]'''||bgcolor=\"#999999\"| ||bgcolor=\"#C0F0D0\"|4 – 0",
    '|-',
    "|align=right|'''[[sc Heerenveen]]'''||bgcolor=\"#C0F0D0\"|1 – 0||bgcolor=\"#999999\"| ",
    '|}',
  ].join('\n')
  const programme = readFileSync(new URL('./fixtures/wikipedia-season-programme-2006-07.wiki', import.meta.url), 'utf8')

  it('fills a match from the programme, and only the matches the programme does not know from the table', async () => {
    await database.pool.query('DELETE FROM clubs')

    const [{ insertId: ajax = 0 } = {}] = await database.db
      .insert(clubs)
      .values({ name: 'Ajax', slug: 'ajax', wikipediaPage: 'AFC Ajax' })

    await database.db.insert(matches).values({
      clubId: ajax,
      competition: 'Eredivisie',
      dataSource: 'oude-fansite',
      home: false,
      matchDate: '2006-08-19',
      opponent: 'Ajax',
      round: 'Speelronde 1',
      season: '2006/07',
      status: 'result_unknown',
    })

    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      [pageUrl('', 'Eredivisie 2006/07')]: reply(200, crossTable, wiki),
      [pageUrl('', 'Sc Heerenveen in het seizoen 2006/07')]: reply(200, programme, wiki),
    })

    servers.push(server)

    const { lines } = await runCommand(server, '2006/07')

    // The table says 0-4 for us at Ajax, the programme 3-2: the programme goes first.
    expect(await database.db.select().from(matches).where(eq(matches.season, '2006/07'))).toContainEqual(
      expect.objectContaining({ goalsAgainst: 2, goalsFor: 3, round: 'Speelronde 1', status: 'played' }),
    )
    expect(lines.join('\n')).toContain('result 3-2 filled from the programme')
    expect(lines.join('\n')).not.toContain('filled from the cross table')
  })

  it('gives a goal of the opponent the person of its page, also in a match the programme does not know (#918)', async () => {
    await database.pool.query('DELETE FROM clubs')

    const [{ insertId: ajax = 0 } = {}] = await database.db
      .insert(clubs)
      .values({ name: 'Ajax', slug: 'ajax', wikipediaPage: 'AFC Ajax' })
    const [{ insertId: matchId = 0 } = {}] = await database.db.insert(matches).values({
      clubId: ajax,
      competition: 'Eredivisie',
      dataSource: 'oude-fansite',
      goalsAgainst: 1,
      goalsFor: 0,
      home: true,
      matchDate: '2007-03-03',
      opponent: 'Ajax',
      round: 'Speelronde 25',
      season: '2006/07',
      status: 'played',
    })
    const [{ insertId: personId = 0 } = {}] = await database.db.insert(persons).values({ wikipediaPage: 'Een Spits' })

    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: false, sourceName: 'Spits', wikipediaPage: 'Een Spits' })

    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      [pageUrl('', 'Eredivisie 2006/07')]: reply(200, '', wiki),
      [pageUrl('', 'Sc Heerenveen in het seizoen 2006/07')]: reply(200, programme, wiki),
    })

    servers.push(server)

    const { lines } = await runCommand(server, '2006/07')

    expect((await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)))[0]?.personId).toBe(
      personId,
    )
    expect(lines.join('\n')).toContain(
      "Opponents' goals: 1 got a person through the page of the scorer, 0 left without (nobody has the page).",
    )
  })
})

describe('the Europa League matches of 2012/13', () => {
  const europa = '2012/13'
  const englishPage = fixture('wikipedia-europa-league-2012.wiki')

  /**
   * Serves the pages of the season 2012/13 (the ones of the made-up season, as the checks only
   * need their shape) on the Dutch Wikipedia, and the page of the Europa League on the English
   * one, which is the same server here.
   */
  async function serveEurope(english = englishPage) {
    const routes: Record<string, Handler> = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }

    for (const kind of ['cup', 'programme', 'standings'] as const) {
      routes[pageUrl('', pageTitles(europa)[kind])] = reply(200, lastSeason[kind], wiki)
    }
    routes[pageUrl('', europaLeaguePage(europa) ?? '')] = reply(200, english, wiki)

    const read = readEuropaLeague(english, europa)
    const server = await startServer({
      // The page is English, and its matches have the titles of the Dutch Wikipedia.
      ...articleRoutes(Object.values(lastSeason), {
        titles: read.kind === 'read' ? read.matches.flatMap((match) => match.opponentPage ?? []) : [],
      }),
      ...routes,
    })

    servers.push(server)

    return server
  }

  async function runEurope(server: TestServer) {
    const lines: string[] = []
    const code = await runSeasonImport(database.url, europa, {
      clock: () => now,
      englishOrigin: server.origin,
      makeFetcher: (robots) => fetcherFor([server], { robots }),
      wikipediaOrigin: server.origin,
      write: (line) => lines.push(line),
    })

    return {
      code,
      lines: lines
        .flatMap((line) => line.split('\n'))
        .filter((line) => !/: (new (club|name) |persons: |\d+ players? added from a goal: )/u.test(line)),
    }
  }

  it('reads the four matches next to the league and the cup, from the English page', async () => {
    const server = await serveEurope()

    const { code, lines } = await runEurope(server)

    expect(code).toBe(0)
    expect(lines[0]).toBe(
      'Matches 2012/13: 42 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-05-17',
    )
    expect(pageRequests(server)).toContain(
      '/wiki/2012%E2%80%9313_UEFA_Europa_League_qualifying_(third_and_play-off_round_matches)?action=raw',
    )
    expect(
      (
        await database.db
          .select()
          .from(matches)
          .where(eq(matches.competition, 'Europa League'))
          .orderBy(asc(matches.matchDate))
      ).map((match) => [match.round, match.opponent, match.home, match.goalsFor, match.goalsAgainst, match.matchDate]),
    ).toEqual([
      ['Derde voorronde, wedstrijd 1/2', 'Rapid Boekarest', true, 4, 0, '2012-08-02'],
      ['Derde voorronde, wedstrijd 2/2', 'Rapid Boekarest', false, 0, 1, '2012-08-09'],
      ['Play-offronde, wedstrijd 1/2', 'Molde FK', false, 0, 2, '2012-08-23'],
      ['Play-offronde, wedstrijd 2/2', 'Molde FK', true, 1, 2, '2012-08-30'],
    ])
    expect(
      await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.kind, 'europa-league')),
    ).toMatchObject([
      {
        language: 'en',
        season: europa,
        title: '2012–13 UEFA Europa League qualifying (third and play-off round matches)',
      },
    ])
  })

  it('changes nothing the second time', async () => {
    const server = await serveEurope()

    await runEurope(server)

    const before = await rowsOf(europa)
    const second = await runEurope(server)

    expect(second.lines[0]).toBe(
      'Matches 2012/13: 0 new, 0 updated, 42 unchanged, 0 removed; table of 18 clubs for 2026-05-17',
    )
    expect((await rowsOf(europa)).matches).toEqual(before.matches)
  })

  it('asks the English Wikipedia for no other season', async () => {
    const server = await serve()

    await runCommand(server, past)

    expect(pageRequests(server).every((path) => !path?.includes('Europa_League'))).toBe(true)
  })

  it('writes nothing when the scores do not add up to the aggregate of the page', async () => {
    const server = await serveEurope(englishPage.replace('|score      = 4–0', '|score      = 3–0'))

    const { code, lines } = await runEurope(server)

    expect(code).toBe(1)
    expect(lines.join('\n')).toContain(
      'the Europa League page of 2012/13: Rapid Boekarest: the matches add up to 3-1, the summary says 4-1',
    )
    expect(await database.db.select().from(matches)).toEqual([])
  })
})

describe('the command for all seasons', () => {
  /** The moment the seasons 2025/26 and 2026/27 are both over. */
  const later = new Date('2027-10-25T12:00:00Z')

  /** Runs the command at a moment against this server, and collects what it prints. */
  async function runAll(server: TestServer, argument: string | undefined, at: Date = now, fetchers?: unknown[]) {
    const lines: string[] = []
    const code = await runSeasonsImport(database.url, argument, {
      clock: () => at,
      makeFetcher: (robots) => {
        const fetcher = fetcherFor([server], { robots })

        fetchers?.push(fetcher)

        return fetcher
      },
      wikipediaOrigin: server.origin,
      write: (line) => lines.push(line),
    })

    return {
      code,
      lines: lines
        .flatMap((line) => line.split('\n'))
        .filter((line) => !/: (new (club|name) |persons: |\d+ players? added from a goal: )/u.test(line)),
    }
  }

  it('reads the seasons that are over one after the other, the oldest first, and sums up', async () => {
    const server = await serve()
    const fetchers: unknown[] = []

    const { code, lines } = await runAll(server, past, later, fetchers)

    expect(code).toBe(0)
    expect(lines).toEqual([
      expect.stringMatching(/^Matches 2025\/26: 38 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for /u),
      'Matches 2025/26: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed',
      'Missed penalties: 1 got a person through the page of the player, 0 left without (nobody has the page).',
      expect.stringMatching(/^Matches 2026\/27: 35 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for /u),
      'Matches 2026/27: league results of all clubs: 90 new, 0 updated, 0 unchanged, 0 removed',
      'Seasons: 2 of 2 read.',
    ])

    // One fetcher for the whole run, and the pages of the oldest season first.
    expect(fetchers).toHaveLength(1)

    // The pages of 2025/26 (and the play-offs of 2026) come before those of 2026/27.
    const order = pageRequests(server).map((path) =>
      path?.includes('2026/27') || path?.includes('voetbal_2027') ? 1 : 0,
    )

    expect(order).toContain(0)
    expect(order).toContain(1)
    expect(order).toEqual([...order].sort())
    expect(server.paths().filter((path) => path === '/robots.txt')).toHaveLength(1)
    expect(await database.db.select().from(matchImports).orderBy(asc(matchImports.season))).toMatchObject([
      { lastOutcome: 'imported', season: past },
      { lastOutcome: 'imported', season: current },
    ])
  })

  it('changes nothing the second time: every season is unchanged', async () => {
    const server = await serve()

    await runAll(server, past, later)

    const before = [await rowsOf(past), await rowsOf(current)]
    const second = await runAll(server, past, later)

    expect(second.code).toBe(0)
    expect(second.lines).toEqual([
      expect.stringMatching(/^Matches 2025\/26: 0 new, 0 updated, 38 unchanged, 0 removed; /u),
      'Matches 2025/26: league results of all clubs: 0 new, 0 updated, 306 unchanged, 0 removed',
      expect.stringMatching(/^Matches 2026\/27: 0 new, 0 updated, 35 unchanged, 0 removed; /u),
      'Matches 2026/27: league results of all clubs: 0 new, 0 updated, 90 unchanged, 0 removed',
      'Seasons: 2 of 2 read.',
    ])
    expect([await rowsOf(past), await rowsOf(current)]).toEqual(before)
  })

  it('goes on after a season that fails, leaves its rows alone, names it in the summary and exits with 1', async () => {
    // Wikipedia has no pages for 2024/25 here, so that season cannot be read.
    const server = await serve()

    const { code, lines } = await runAll(server, '2024/25')

    expect(code).toBe(1)
    expect(lines).toEqual([
      expect.stringMatching(/^Matches 2024\/25: warning, nothing changed and the last good copy stays: /u),
      expect.stringMatching(/^Matches 2025\/26: 38 new, 0 updated, 0 unchanged, 0 removed; /u),
      'Matches 2025/26: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed',
      'Missed penalties: 1 got a person through the page of the player, 0 left without (nobody has the page).',
      'Seasons: 1 of 2 read, 1 not read:',
      expect.stringMatching(/^ {2}2024\/25: warning, nothing changed and the last good copy stays: /u),
    ])
    expect(await database.db.select().from(matches).where(eq(matches.season, '2024/25'))).toEqual([])
    expect((await rowsOf(past)).matches).toHaveLength(38)
    expect(await database.db.select().from(matchImports).orderBy(asc(matchImports.season))).toMatchObject([
      { failuresInARow: 1, lastOutcome: 'error', season: '2024/25' },
      { failuresInARow: 0, lastOutcome: 'imported', season: past },
    ])
  })

  it('exits with 1 when the last season fails, after the first was stored', async () => {
    const server = await serve({ now: { ...thisSeason, programme: 'Geen wedstrijden meer.' } })

    const { code, lines } = await runAll(server, past, later)

    expect(code).toBe(1)
    expect(lines[0]).toMatch(/^Matches 2025\/26: 38 new/u)
    expect(lines.slice(-2)).toEqual([
      'Seasons: 1 of 2 read, 1 not read:',
      expect.stringMatching(/^ {2}2026\/27: warning, nothing changed/u),
    ])
    expect((await rowsOf(past)).matches).toHaveLength(38)
    expect(await database.db.select().from(matches).where(eq(matches.season, current))).toEqual([])
  })

  it('skips every season, with the sentence of the other command, while an import holds the lock', async () => {
    const server = await serve()
    const held = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, () =>
      runAll(server, past, later),
    )

    expect(held.ran && held.result.code).toBe(1)
    expect(held.ran && held.result.lines).toEqual([
      expect.stringContaining('Matches 2025/26: not read. An import is still running on this database'),
      expect.stringContaining('Matches 2026/27: not read. An import is still running on this database'),
      'Seasons: 0 of 2 read, 2 not read:',
      expect.stringContaining('  2025/26: An import is still running on this database'),
      expect.stringContaining('  2026/27: An import is still running on this database'),
    ])
    expect(server.paths()).toEqual([])
    expect(await database.db.select().from(matches)).toEqual([])
  })

  it('lets go of the lock after each season, so the hourly import can run in between', async () => {
    const server = await serve()

    await runAll(server, past, later)

    const free = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, async () => 'free')

    expect(free).toEqual({ ran: true, result: 'free' })
  })

  it('refuses a wrong first season before it asks Wikipedia or writes anything', async () => {
    const server = await serve()

    for (const argument of [undefined, 'abc', '2025/27', current, '2027/28']) {
      const { code, lines } = await runAll(server, argument)

      expect(code).toBe(1)
      expect(lines.join('\n')).toContain(fromSeasonUsage)
    }

    expect(server.paths()).toEqual([])
    expect(await database.db.select().from(matches)).toEqual([])
    expect(await database.db.select().from(matchImports)).toEqual([])
    expect(await database.db.select().from(wikipediaPages)).toEqual([])
  })

  it('does not read the current season', async () => {
    const server = await serve()

    await runAll(server, past)

    expect(await database.db.select().from(matches).where(eq(matches.season, current))).toEqual([])
    expect(pageRequests(server).every((path) => !path?.includes('2026/27'))).toBe(true)
  })
})

describe('a season that is over, read again', () => {
  /** The first match of the season starts half an hour later. */
  const edited = { ...lastSeason, programme: lastSeason.programme.replace('|time = 20:00 uur', '|time = 20:30 uur') }

  it('holds a change in it, since the matches of a season that is over do not change', async () => {
    const first = await serve()

    await runCommand(first, past)
    expect(lastSeason.programme).not.toBe(edited.programme)

    const before = await rowsOf(past)
    const second = await runCommand(await serve({ last: edited }), past)

    expect(second.code).toBe(0)
    expect(second.lines.join('\n')).toContain('0 new, 0 updated, 37 unchanged, 0 removed, 1 held;')
    expect(second.lines.join('\n')).toContain('warning, held, Speelronde 1 (Eredivisie): the season is over')
    expect((await rowsOf(past)).matches).toEqual(before.matches)
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { class: 'suspicious', season: past, status: 'pending' },
    ])
  })

  it('keeps the change waiting after seven days of the same page, when the command is run again (#1025)', async () => {
    await runCommand(await serve(), past)

    const server = await serve({ last: edited })
    const run = (at: Date) =>
      runSeasonImport(database.url, past, {
        clock: () => at,
        makeFetcher: (robots) => fetcherFor([server], { robots }),
        wikipediaOrigin: server.origin,
        write: () => undefined,
      })

    await run(now)
    await run(new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000))
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1'))).toMatchObject([
      { kickoffAt: new Date('2025-08-09T18:00:00Z') },
    ])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { decidedAt: null, resolution: null, status: 'pending', timesSeen: 2 },
    ])
  })
})

describe('the command that decides the changes', () => {
  const edited = { ...lastSeason, programme: lastSeason.programme.replace('|time = 20:00 uur', '|time = 20:30 uur') }

  async function held() {
    await runCommand(await serve(), past)
    await runCommand(await serve({ last: edited }), past)
  }

  async function decide(...args: string[]) {
    const lines: string[] = []
    const code = await runChangesCommand(database.url, args, { clock: () => now, write: (line) => lines.push(line) })

    return { code, lines }
  }

  it.each([
    [[], { kind: 'list' }],
    [['accept', 'all'], { action: 'accept', ids: 'all', kind: 'decide' }],
    [['reject', '12', '7'], { action: 'reject', ids: [12, 7], kind: 'decide' }],
  ])('reads %j', (args, expected) => {
    expect(parseChangesArguments(args)).toEqual(expected)
  })

  it.each([
    [['accept'], 'No change given to accept'],
    [['remove', '1'], 'is not accept or reject'],
    [['accept', 'one'], 'A change is a number'],
    [['accept', 'all', '3'], 'A change is a number'],
    [['reject', '-1'], 'A change is a number'],
  ])('refuses %j with a sentence and the usage', (args, reason) => {
    const request = parseChangesArguments(args)

    expect(request.kind === 'refused' ? request.message : '').toContain(reason)
    expect(request.kind === 'refused' ? request.message : '').toContain(changesUsage)
  })

  it('cleans the round of control characters, like the rest of the text from Wikipedia', async () => {
    await held()

    const [change] = await database.db.select().from(matchChanges)

    expect(nameChange({ ...(change as MatchChange), round: 'Eerste\u001b[31m ronde' })).not.toContain('\u001b')
  })

  it('lists the changes that wait, with the old and the new value and that they wait for a person', async () => {
    expect(await decide()).toEqual({ code: 0, lines: ['No changes wait.'] })

    await held()

    const { code, lines } = await decide()

    expect(code).toBe(0)
    expect(lines).toEqual([
      'Changes that wait: 1',
      expect.stringMatching(/^#\d+ Speelronde 1 \(Eredivisie 2025\/26\): the season is over/u),
      expect.stringContaining('  now: home '),
      expect.stringContaining('  Wikipedia: home '),
      expect.stringMatching(
        /^ {2}first seen .* UTC, last seen .* UTC, seen 1 time; the season is over or nearly over, so it waits until a person decides$/u,
      ),
    ])
  })

  it('shows them in the status, and a status without changes says nothing about them', async () => {
    const status = async () => {
      const lines: string[] = []

      await showStatus(database.url, { clock: () => now, write: writeWithoutCoverage(lines) })

      return lines.join('\n')
    }

    expect(await status()).not.toContain('Changes of matches that wait')

    await held()
    expect(await status()).toContain('Changes of matches that wait: 1')
  })

  it('accepts a change by its number: the match becomes what Wikipedia showed', async () => {
    await held()

    const [change] = await database.db.select().from(matchChanges)
    const { code, lines } = await decide('accept', String(change?.id))

    expect(code).toBe(0)
    expect(lines).toEqual([`#${change?.id} Speelronde 1 (Eredivisie 2025/26): accepted`])
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1'))).toMatchObject([
      { kickoffAt: new Date('2025-08-09T18:30:00Z') },
    ])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { decidedAt: now, resolution: 'person', status: 'accepted' },
    ])
  })

  it('rejects all of them: the matches stay', async () => {
    await held()

    expect((await decide('reject', 'all')).code).toBe(0)
    expect(await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1'))).toMatchObject([
      { kickoffAt: new Date('2025-08-09T18:00:00Z') },
    ])
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ resolution: 'person', status: 'rejected' }])
    expect((await decide()).lines).toEqual(['No changes wait.'])
  })

  it('says so, with exit code 1, for a number that waits no more', async () => {
    await held()

    expect(await decide('accept', '999999')).toEqual({ code: 1, lines: ['#999999: no change with this number waits'] })
    expect(await decide('reject', 'all')).toMatchObject({ code: 0 })
    expect(await decide('reject', 'all')).toEqual({ code: 0, lines: ['No changes wait.'] })
  })

  it('does nothing while an import holds the lock, and says so', async () => {
    await held()

    const run = await withLock(database.pool, lockNameFor(database.url, 'import'), 0, () => decide('accept', 'all'))

    expect(run.ran && run.result.code).toBe(1)
    expect(run.ran && run.result.lines.join('\n')).toContain('An import is still running')
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ status: 'pending' }])
  })
})

describe('the site', () => {
  it('asks for one season: with both seasons in the database it gets the rows of that season only', async () => {
    const server = await serve()

    await importMatches(database.db, fetcherFor([server]), { clock: () => now, origin: server.origin })
    await runCommand(server, past)

    const thisYear = await listSeasonMatches(database.db, current)
    const lastYear = await listSeasonMatches(database.db, past)

    expect(thisYear).toHaveLength(35)
    expect(lastYear).toHaveLength(38)
    expect(thisYear.every((match) => match.matchDate >= '2026-07-01' && match.matchDate < '2027-07-01')).toBe(true)
    expect(lastYear.every((match) => match.matchDate >= '2025-07-01' && match.matchDate < '2026-07-01')).toBe(true)
    expect(lastYear.flatMap((match) => match.goals).length).toBeGreaterThan(50)
    expect(await listSeasonStandings(database.db, current)).toHaveLength(18)
    expect((await listSeasonStandings(database.db, current)).every((row) => row.validOn === '2026-10-24')).toBe(true)
    expect((await listSeasonStandings(database.db, past)).every((row) => row.validOn === '2026-05-17')).toBe(true)
    expect((await listWikipediaPages(database.db, current)).map((page) => page.title)).toEqual([
      'Eredivisie 2026/27 (mannenvoetbal)',
      'Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden',
      'KNVB Beker 2026/27 (mannen)',
    ])
    expect(await listWikipediaPages(database.db, 'Geen')).toEqual([])
  })
})

describe('the health and the status', () => {
  /** Runs `pnpm run import:status` at a moment and returns the exit code and the lines. */
  async function status(at: Date = now) {
    const lines: string[] = []
    const code = await showStatus(database.url, { clock: () => at, write: writeWithoutCoverage(lines) })

    return { code, lines: lines.join('\n') }
  }

  it('says nothing about a season that is over, and a failed read of it makes nothing unhealthy', async () => {
    const server = await serve()
    const broken = await serve({ last: { ...lastSeason, programme: 'Geen wedstrijden meer.' } })

    // The current season is healthy; the season that is over fails three times in a row.
    await importMatches(database.db, fetcherFor([server]), { clock: () => now, origin: server.origin })

    for (let run = 0; run < 3; run++) {
      expect((await runCommand(broken, past)).code).toBe(1)
    }

    expect(await database.db.select().from(matchImports).where(eq(matchImports.season, past))).toMatchObject([
      { failuresInARow: 3, lastOutcome: 'error' },
    ])

    const { code, lines } = await status()

    expect(lines).toContain('Matches 2026/27 (Wikipedia): healthy')
    expect(lines).not.toContain('2025/26')
    expect(code).toBe(0)
  })

  it('shows the same status for the current season before and after the season that is over was read', async () => {
    const server = await serve()

    await importMatches(database.db, fetcherFor([server]), { clock: () => now, origin: server.origin })

    const before = await status()

    await runCommand(server, past)

    // The status of the current season is the same, and says nothing of the goals without a
    // player or the pages of the season that is over. The line with the names of the persons
    // counts all seasons, so it grows, and so do the lines with the persons read from Wikidata
    // and the formations.
    const withoutNames = (shown: { code: number; lines: string }) => ({
      ...shown,
      lines: shown.lines
        .split('\n')
        .filter(
          (line) =>
            !line.startsWith('Person names:') &&
            !line.startsWith('Persons from Wikidata:') &&
            !line.startsWith('Missed penalties ') &&
            !line.startsWith('  with a Q-number:') &&
            !line.startsWith('  line: ') &&
            !line.startsWith('  country: '),
        )
        .join('\n'),
    })

    expect(withoutNames(await status())).toEqual(withoutNames(before))
    expect(before.code).toBe(0)
    expect(before.lines).toContain('goals of ours without a player')
  })
})

describe('the program that starts it', () => {
  const script = fileURLToPath(new URL('./import.ts', import.meta.url))

  async function start(args: string[]) {
    try {
      const { stderr, stdout } = await promisify(execFile)(process.execPath, [script, ...args], {
        env: { ...process.env, DATABASE_URL: database.url },
      })

      return { code: 0, stderr, stdout }
    } catch (error) {
      const { code, stderr, stdout } = error as { code: number; stderr: string; stdout: string }

      return { code, stderr, stdout }
    }
  }

  it('starts the command for all seasons, which refuses a wrong first season without a request', async () => {
    const [none, wrong, current, two] = await Promise.all([
      start(['--from-season']),
      start(['--from-season', '2025/27']),
      start(['--from-season', '2099/00']),
      start(['--from-season', '2020/21', '2021/22']),
    ])

    expect([none.code, wrong.code, current.code]).toEqual([1, 1, 1])
    expect(none.stdout).toContain(fromSeasonUsage)
    expect(wrong.stdout).toContain('second year must follow the first')
    expect(current.stdout).toContain('has not started yet')
    expect(two.code).toBe(2)
    expect(two.stderr).toContain(fromSeasonUsage)
    expect(await database.db.select().from(matchImports)).toEqual([])
  }, 30_000)

  it('shows how to use it when it gets no season, a wrong one or something else, without a request', async () => {
    // Each start is a process that loads TypeScript, so they run together and the test may take
    // longer than the usual 5 seconds on a busy machine.
    const [noSeason, wrong, stray, both, two] = await Promise.all([
      start(['--season']),
      start(['--season', '2025/27']),
      start(['2025/26']),
      start(['--season', '--status', '2025/26']),
      start(['--season', '2025/26', '2024/25']),
    ])

    expect([noSeason.code, wrong.code]).toEqual([1, 1])
    expect(noSeason.stdout).toContain(seasonUsage)
    expect(wrong.stdout).toContain('second year must follow the first')
    expect([stray.code, both.code, two.code]).toEqual([2, 2, 2])
    expect(stray.stderr).toContain(seasonUsage)
    expect(await database.db.select().from(matchImports)).toEqual([])
  }, 30_000)
})
