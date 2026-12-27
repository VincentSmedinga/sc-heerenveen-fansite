import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { listWikipediaPages } from '@fansite/db/queries'
import {
  clubs,
  leagueResults,
  matches,
  matchGoals,
  matchImports,
  persons,
  players,
  stadiumNames,
  standings,
  wikipediaPages,
} from '@fansite/db/schema'
import { seedStadiums } from '@fansite/db/stadiums'
import { createTestDatabase } from '@fansite/db/test-database'
import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Handler, TestServer } from './test-server.ts'

import { runSeasonImport } from './import-season.ts'
import { footballBoxPages } from './read-football-box.ts'
import { pageUrl } from './read-wikipedia.ts'
import { articleRoutes } from './test-articles.ts'
import { footballBoxText, footballBoxTitles } from './test-football-box.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Mon, 09 Nov 2026 08:00:00 GMT' }

/** Monday 9 November 2026: the three seasons are long over. */
const now = new Date('2026-11-09T12:00:00Z')

const seasons = ['2007/08', '2008/09', '2009/10']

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
    'league_results',
    'matches',
    'persons',
    'club_names',
    'clubs',
    'players',
    'wikipedia_pages',
    'match_imports',
    'standings',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

/** Runs `pnpm run import:season <season>` against the two servers, and collects the lines. */
async function run({ dutch, english }: { dutch: TestServer; english: TestServer }, season: string) {
  const lines: string[] = []
  const code = await runSeasonImport(database.url, season, {
    clock: () => now,
    englishOrigin: english.origin,
    makeFetcher: (robots) => fetcherFor([dutch, english], { robots }),
    wikipediaOrigin: dutch.origin,
    write: (line) => lines.push(line),
  })

  return { code, lines: lines.flatMap((line) => line.split('\n')) }
}

/**
 * Starts two web servers, one for the Dutch Wikipedia and one for the English, each with the
 * pages of its language, so a test sees which Wikipedia a page is asked from. The Dutch one
 * also has an article for every club and person the import asks about. `change` changes the
 * text of a page by its title. The tests ask no real site.
 */
async function serve(change: Record<string, (text: string) => string> = {}) {
  const robots = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }
  const routes: Record<'en' | 'nl', Record<string, Handler>> = { en: {}, nl: {} }
  const pages = seasons.flatMap(footballBoxPages)

  for (const page of pages) {
    const text = (change[page.title] ?? ((same) => same))(footballBoxText(page.title))

    routes[page.language][pageUrl('', page.title)] = reply(200, text, wiki)
  }

  // The import of a season with a group stage reads its table too (#1405).
  const groupStageRoutes: Record<string, Handler> = {}
  const groupStagePages = {
    'UEFA Cup 2008/09': 'wikipedia-group-stage-uefa-cup.wiki',
    'UEFA Europa League 2009/10': 'wikipedia-group-stage-europa-league.wiki',
  }

  for (const [title, file] of Object.entries(groupStagePages)) {
    const text = readFileSync(new URL(`./fixtures/${file}`, import.meta.url), 'utf8')

    Object.assign(groupStageRoutes, articleRoutes([text]), { [pageUrl('', title)]: reply(200, text, wiki) })
  }

  const dutch = await startServer({
    ...articleRoutes(
      pages.filter((page) => page.language === 'nl').map((page) => footballBoxText(page.title)),
      {
        titles: [
          'AZ (voetbalclub)',
          'JFK Ventspils',
          'PAOK Saloniki',
          'Portsmouth FC',
          'PSV (voetbalclub)',
          'RBC (voetbalclub)',
          'Roda JC Kerkrade',
          'SBV Vitesse',
          'SC Braga',
          'SDC Putten',
          'Sporting Clube de Portugal',
          'Vitória FC (Setúbal)',
          'Willem II (voetbalclub)',
        ],
      },
    ),
    ...articleRoutes(['[[AC Milan]] [[ADO Den Haag]] [[FC Groningen]] [[FC Utrecht]] [[Helsingborgs IF]]']),
    ...articleRoutes(['[[Heracles Almelo]] [[Hertha BSC]] [[RKC Waalwijk]] [[Sparta Rotterdam]] [[VfL Wolfsburg]]']),
    ...articleRoutes(['[[VVV-Venlo]]']),
    ...groupStageRoutes,
    ...robots,
    ...routes.nl,
  })
  const english = await startServer({ ...robots, ...routes.en }, 'localhost')

  servers.push(dutch, english)

  return { dutch, english }
}

/** The paths of the pages of the list among the requests of a server. */
const pageRequests = (server: TestServer) => {
  const paths = new Set(footballBoxTitles.map((title) => pageUrl('', title)))

  return server.paths().filter((path) => path !== undefined && paths.has(path))
}

/** Every row the import writes for a season, to see that a run changed none of them. */
async function rowsOf(season: string) {
  return {
    goals: await database.db
      .select({ goal: matchGoals })
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(eq(matches.season, season))
      .orderBy(asc(matchGoals.id)),
    matches: await database.db.select().from(matches).where(eq(matches.season, season)).orderBy(asc(matches.id)),
    pages: (await database.db.select().from(wikipediaPages).where(eq(wikipediaPages.season, season))).map((page) => ({
      ...page,
      readAt: null,
    })),
  }
}

describe('pnpm run import:season 1992/93', () => {
  const title = 'Eerste divisie 1992/93 (nacompetitie)/Wedstrijden'

  /** The Dutch Wikipedia with the page of the nacompetitie and the articles it links. */
  async function serveNacompetitie(change: (text: string) => string = (text) => text) {
    const robots = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }
    const text = change(footballBoxText(title))
    const dutch = await startServer({
      ...articleRoutes([footballBoxText(title)]),
      ...robots,
      [pageUrl('', title)]: reply(200, text, wiki),
    })
    const english = await startServer(robots, 'localhost')

    servers.push(dutch, english)

    return { dutch, english }
  }

  /** The season as the old fansite left it: a home match at Sportpark Noord, and the squad. */
  async function addSeasonOfTheArchive() {
    await seedStadiums(database.db)

    const [ground] = await database.db
      .select({ id: stadiumNames.stadiumId })
      .from(stadiumNames)
      .where(eq(stadiumNames.name, 'Sportpark Noord'))

    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eerste divisie',
          dataSource: 'oude-fansite',
          goalsAgainst: 0,
          goalsFor: 2,
          home: true,
          matchDate: '1993-05-01',
          opponent: 'Testclub',
          round: 'Wedstrijd 33',
          season: '1992/93',
          stadiumId: ground!.id,
          status: 'played',
        },
      ]),
    )
    await database.pool.query(
      "INSERT INTO standings (season, position, club, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, valid_on, competition) VALUES ('1992/93', 2, 'sc Heerenveen', 34, 19, 10, 5, 85, 48, 37, 48, '1993-05-16', 'Eerste divisie')",
    )
    await database.db.insert(players).values(
      ['Gerrie Schaap', 'Erik Tammer', 'Erik Regtop'].map((name) => ({
        position: 'aanvaller' as const,
        searchTerm: name.split(' ').slice(1).join(' '),
        season: '1992/93',
        sourceName: name,
      })),
    )

    return ground!.id
  }

  const ofTheArchive = () => database.db.select().from(matches).where(eq(matches.dataSource, 'oude-fansite'))

  it('adds the four matches next to those of the archive, at Sportpark Noord, with our goals', async () => {
    const ground = await addSeasonOfTheArchive()
    const before = {
      archive: await ofTheArchive(),
      squad: await database.db.select().from(players),
      table: await database.db.select().from(standings),
    }
    const { code, lines } = await run(await serveNacompetitie(), '1992/93')
    const added = await database.db
      .select()
      .from(matches)
      .where(eq(matches.competition, 'Nacompetitie'))
      .orderBy(asc(matches.matchDate))

    expect(code).toBe(0)
    expect(lines[0]).toBe(
      'Matches 1992/93: 4 new, 0 updated, 0 unchanged, 0 removed; the pages of this season have no table',
    )
    expect(added.map((match) => [match.round, match.dataSource, match.opponent, match.home])).toEqual([
      ['Groep A, wedstrijd 1/4', 'wikipedia', 'N.E.C.', true],
      ['Groep A, wedstrijd 2/4', 'wikipedia', 'Fortuna Sittard', false],
      ['Groep A, wedstrijd 3/4', 'wikipedia', 'N.E.C.', false],
      ['Groep A, wedstrijd 4/4', 'wikipedia', 'Fortuna Sittard', true],
    ])
    expect(added.filter((match) => match.home).map((match) => match.stadiumId)).toEqual([ground, ground])

    const goals = await database.db.select().from(matchGoals).where(eq(matchGoals.ours, true))

    expect(goals).toHaveLength(7)
    expect(goals.every((goal) => goal.playerId !== null && goal.minute !== null)).toBe(true)
    expect(await ofTheArchive()).toEqual(before.archive)
    expect((await database.db.select().from(players)).map((player) => player.sourceName)).toEqual(
      before.squad.map((player) => player.sourceName),
    )
    expect(await database.db.select().from(standings)).toEqual(before.table)
    expect(await listWikipediaPages(database.db, '1992/93')).toEqual([
      { kind: 'matches', language: 'nl', readAt: now, title },
    ])
  })

  it('changes nothing when it runs a second time', async () => {
    await addSeasonOfTheArchive()

    const wikipedia = await serveNacompetitie()

    await run(wikipedia, '1992/93')

    const before = await rowsOf('1992/93')
    const { lines } = await run(wikipedia, '1992/93')

    expect(lines[0]).toBe(
      'Matches 1992/93: 0 new, 0 updated, 4 unchanged, 0 removed; the pages of this season have no table',
    )
    expect(await rowsOf('1992/93')).toEqual(before)
  })

  it('writes nothing, and names the page, when a match of ours has no result', async () => {
    await addSeasonOfTheArchive()

    const before = await rowsOf('1992/93')
    const { code, lines } = await run(
      await serveNacompetitie((text) => text.replace('| score      = 3 – 1', '| score      = ')),
      '1992/93',
    )

    expect(code).toBe(1)
    expect(lines.join('\n')).toContain(`the page '${title}'`)
    expect(await rowsOf('1992/93')).toEqual(before)
  })
})

describe('pnpm run import:season for 2007/08, 2008/09 and 2009/10', () => {
  it('stores the 133 matches of the pages of the list with the source wikipedia, and a second run changes nothing', async () => {
    const wikipedia = await serve()
    const first = []

    for (const season of seasons) {
      first.push(await run(wikipedia, season))
    }

    expect(first.map((result) => result.code)).toEqual([0, 0, 0])
    expect(first.map((result) => result.lines[0])).toEqual([
      'Matches 2007/08: 42 new, 0 updated, 0 unchanged, 0 removed; the pages of this season have no table',
      'Matches 2008/09: 45 new, 0 updated, 0 unchanged, 0 removed; the pages of this season have no table',
      'Matches 2009/10: 46 new, 0 updated, 0 unchanged, 0 removed; the pages of this season have no table',
    ])
    // Each season has the results of every club, and they agree with the table of its page.
    expect(first.flatMap((result) => result.lines).filter((line) => line.includes('league results'))).toEqual(
      seasons.map(
        (season) => `Matches ${season}: league results of all clubs: 306 new, 0 updated, 0 unchanged, 0 removed`,
      ),
    )

    const stored = await database.db.select().from(matches)

    expect(stored).toHaveLength(133)
    expect(stored.every((match) => match.dataSource === 'wikipedia' && match.status === 'played')).toBe(true)
    expect(await database.db.select().from(standings)).toEqual([])

    const before = await Promise.all(seasons.map(rowsOf))
    const second = []

    for (const season of seasons) {
      second.push(await run(wikipedia, season))
    }

    expect(second.map((result) => result.lines[0])).toEqual([
      'Matches 2007/08: 0 new, 0 updated, 42 unchanged, 0 removed; the pages of this season have no table',
      'Matches 2008/09: 0 new, 0 updated, 45 unchanged, 0 removed; the pages of this season have no table',
      'Matches 2009/10: 0 new, 0 updated, 46 unchanged, 0 removed; the pages of this season have no table',
    ])
    expect(await Promise.all(seasons.map(rowsOf))).toEqual(before)
    expect(second.flatMap((result) => result.lines)).toContain(
      'Matches 2009/10: league results of all clubs: 0 new, 0 updated, 306 unchanged, 0 removed',
    )
    expect(await database.db.select().from(matches)).toHaveLength(133)
    expect(await database.db.select().from(leagueResults)).toHaveLength(918)
  })

  it('does not count a match as updated because a later step gave the opponent a person', async () => {
    const wikipedia = await serve()

    await run(wikipedia, '2009/10')

    const [goal] = await database.db.select().from(matchGoals).where(eq(matchGoals.ours, false)).limit(1)
    const [{ insertId: personId = 0 } = {}] = await database.db.insert(persons).values({ name: 'Proef Spits' })

    await database.db.update(matchGoals).set({ personId }).where(eq(matchGoals.id, goal!.id))

    expect((await run(wikipedia, '2009/10')).lines[0]).toContain('0 new, 0 updated, 46 unchanged')

    // A match that does change still counts, such as one that was still without its referee.
    const [match] = await database.db.select().from(matches).where(isNotNull(matches.referee)).limit(1)

    await database.db.update(matches).set({ referee: null }).where(eq(matches.id, match!.id))

    expect((await run(wikipedia, '2009/10')).lines[0]).toContain('1 updated, 45 unchanged')
  })

  it('asks for the pages of the season alone, each on the Wikipedia of its language', async () => {
    const wikipedia = await serve()

    await run(wikipedia, '2008/09')

    expect(pageRequests(wikipedia.dutch)).toEqual([
      pageUrl('', 'KNVB Beker 2008/09 (mannen)'),
      pageUrl('', 'Sc Heerenveen in het seizoen 2008/09 (mannen)'),
      pageUrl('', 'Eredivisie 2008/09 (mannenvoetbal)'),
      // Once more for the cards of its matches (#2731).
      pageUrl('', 'Sc Heerenveen in het seizoen 2008/09 (mannen)'),
    ])
    expect(pageRequests(wikipedia.english)).toEqual([
      pageUrl('', '2008–09 UEFA Cup first round'),
      pageUrl('', '2008–09 UEFA Cup group stage'),
    ])
    // Nothing but robots.txt and the raw text of a page under /wiki/ is asked of either.
    expect(
      [...wikipedia.dutch.paths(), ...wikipedia.english.paths()].every(
        (path) => path === '/robots.txt' || /^\/wiki\/[^?]+\?action=raw$/u.test(path ?? ''),
      ),
    ).toBe(true)
  })

  it('keeps the pages with their language, for the credit', async () => {
    const wikipedia = await serve()

    await run(wikipedia, '2007/08')

    expect(await listWikipediaPages(database.db, '2007/08')).toEqual([
      { kind: 'programme', language: 'nl', readAt: now, title: 'Eredivisie 2007/08 (mannenvoetbal)' },
      { kind: 'cup', language: 'nl', readAt: now, title: 'KNVB Beker 2007/08 (mannen)' },
      { kind: 'matches', language: 'en', readAt: now, title: '2007–08 UEFA Cup first round' },
      { kind: 'matches', language: 'nl', readAt: now, title: 'Play-offs Nederlands voetbal 2008' },
    ])
  })

  it('stores the final of the cup of 2009 with extra time and the shoot-out, and its goals', async () => {
    const wikipedia = await serve()

    await run(wikipedia, '2008/09')

    const [final] = await database.db.select().from(matches).where(eq(matches.round, 'Finale'))
    const goals = await database.db
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.matchId, final?.id ?? 0))

    expect(final).toMatchObject({
      afterNinetyAgainst: 1,
      afterNinetyFor: 1,
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 2,
      goalsFor: 2,
      penaltiesAgainst: 4,
      penaltiesFor: 5,
      stadium: 'De Kuip',
    })
    expect(goals.map((goal) => [goal.minute, goal.sourceName])).toEqual([
      [27, 'Goran Popov'],
      [54, 'Eljero Elia'],
      [112, 'Bonaventure Kalou'],
      [118, 'Youssouf Hersi'],
    ])
  })

  it('ties a goal to a player of the season by the name, and logs the goals that find none', async () => {
    await database.db.insert(players).values(
      ['Gerald Sibon', 'Michal Papadopulos'].map((name) => ({
        position: 'aanvaller' as const,
        searchTerm: name.split(' ').slice(1).join(' '),
        season: '2009/10',
        sourceName: name,
      })),
    )

    const wikipedia = await serve()
    const { lines } = await run(wikipedia, '2009/10')
    const squad = await database.db.select().from(players)
    const goals = await database.db.select().from(matchGoals).where(eq(matchGoals.ours, true))
    const idOf = (name: string) => squad.find((player) => player.sourceName === name)?.id

    expect(
      goals.filter((goal) => goal.sourceName === 'Sibon').every((goal) => goal.playerId === idOf('Gerald Sibon')),
    ).toBe(true)
    expect(goals.filter((goal) => goal.sourceName === 'Sibon').length).toBeGreaterThan(5)
    expect(goals.filter((goal) => goal.sourceName === 'Losada').every((goal) => goal.playerId === null)).toBe(true)
    // An English link is no person: no goal of an English page has a page or a person.
    expect(goals.every((goal) => goal.wikipediaPage === null && goal.personId === null)).toBe(true)
    expect(lines.find((line) => line.includes('no player in the squad table'))).toMatch(
      /^Matches 2009\/10: warning, \d+ goals of ours have no player in the squad table: Assaidi, /u,
    )
  })

  it('leaves a match without scorers when they do not add up to the result, with a line in the log', async () => {
    const wikipedia = await serve()
    const { lines } = await run(wikipedia, '2009/10')
    const [match] = await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 15'))

    expect(match).toMatchObject({ goalsAgainst: 1, goalsFor: 3, opponent: 'RKC Waalwijk' })
    expect(
      await database.db
        .select()
        .from(matchGoals)
        .where(eq(matchGoals.matchId, match?.id ?? 0)),
    ).toEqual([])
    expect(lines).toContain(
      'Matches 2009/10: warning, no scorers: Speelronde 15 (Eredivisie): the scorers are 3-0, the result is 3-1',
    )
  })

  it('skips a match the editors added on the same day, with one line, and never changes it', async () => {
    const wikipedia = await serve()

    // The editors have the home match against Ajax of 1 May 2008 under another round, with a
    // field left open.
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Play-offs Champions League',
          dataSource: 'redactie',
          goalsAgainst: 2,
          goalsFor: 1,
          home: true,
          matchDate: '2008-05-01',
          opponent: 'Ajax',
          round: 'Halve finale heen',
          season: '2007/08',
          sourceLine: 'Leeuwarder Courant, 2 mei 2008',
          status: 'played',
        },
      ]),
    )
    await database.db.update(clubs).set({ wikipediaPage: 'AFC Ajax' }).where(eq(clubs.name, 'Ajax'))

    const editorMatch = () => database.db.select().from(matches).where(eq(matches.dataSource, 'redactie'))
    const before = await editorMatch()
    const { code, lines } = await run(wikipedia, '2007/08')

    expect(code).toBe(0)
    expect(lines[0]).toBe(
      'Matches 2007/08: 41 new, 0 updated, 1 unchanged, 0 removed; the pages of this season have no table',
    )
    expect(lines.filter((line) => line.includes('Halve finale, wedstrijd 1/2'))).toEqual([
      `Matches 2007/08: warning, Play-offs Champions League Halve finale, wedstrijd 1/2 (2008-05-01) left out: the editors added this match (match ${before[0]?.id}), and the import of Wikipedia leaves it as it is`,
    ])
    expect(lines.some((line) => line.includes('match difference'))).toBe(false)
    expect(await editorMatch()).toEqual(before)
    expect(before[0]).toMatchObject({ referee: null, stadium: null })
    expect(await database.db.select().from(matches)).toHaveLength(42)

    // A second run finds it again, and still changes nothing.
    await run(wikipedia, '2007/08')

    expect(await editorMatch()).toEqual(before)
    expect(await database.db.select().from(matches)).toHaveLength(42)
  })

  it('adds the league and the cup to the six matches of 2007/08 that are there, and leaves those', async () => {
    const wikipedia = await serve()

    // As on acceptance: the pages of the play-offs and the UEFA Cup have been read.
    await run(wikipedia, '2007/08')
    await database.db.delete(matches).where(inArray(matches.competition, ['Eredivisie', 'KNVB Beker']))
    await database.db.delete(leagueResults)

    const before = await rowsOf('2007/08')
    const { code, lines } = await run(wikipedia, '2007/08')
    const stored = await database.db.select().from(matches)
    const count = (competition: string) => stored.filter((match) => match.competition === competition).length

    expect(code).toBe(0)
    expect(lines[0]).toContain('36 new, 0 updated, 6 unchanged, 0 removed')
    expect(stored).toHaveLength(42)
    expect([count('Eredivisie'), count('KNVB Beker'), count('UEFA Cup'), count('Play-offs Champions League')]).toEqual([
      34, 2, 2, 4,
    ])
    expect(stored.filter((match) => before.matches.some((old) => old.id === match.id))).toEqual(before.matches)
    expect(await database.db.select().from(leagueResults)).toHaveLength(306)
    expect(await database.db.select().from(standings)).toEqual([])
  })

  it('ties our goals in the cup of 2007/08 to the players of that season', async () => {
    await database.db.insert(players).values(
      ['Gerald Sibon', 'Miralem Sulejmani', 'Michael Bradley'].map((name) => ({
        position: 'aanvaller' as const,
        searchTerm: name.split(' ').slice(1).join(' '),
        season: '2007/08',
        sourceName: name,
      })),
    )

    await run(await serve(), '2007/08')

    const squad = await database.db.select().from(players)
    const goals = await database.db
      .select({ goal: matchGoals })
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(and(eq(matches.competition, 'KNVB Beker'), eq(matchGoals.ours, true)))
      .orderBy(asc(matchGoals.id))

    expect(
      goals.map(({ goal }) => [goal.minute, squad.find((player) => player.id === goal.playerId)?.sourceName]),
    ).toEqual([
      [16, 'Gerald Sibon'],
      [30, 'Miralem Sulejmani'],
      [52, 'Michael Bradley'],
      [72, 'Michael Bradley'],
    ])
  })

  it('writes nothing, and names the page, when the programme or the cup is not what we know', async () => {
    for (const [title, change] of [
      [
        'Eredivisie 2007/08 (mannenvoetbal)',
        (text: string) => text.replace('[[Abe Lenstra Stadion]]\n|0-0', '[[Abe Lenstra Stadion]]\n|'),
      ],
      ['KNVB Beker 2007/08 (mannen)', (text: string) => text.replace("– '''[[sc Heerenveen]]'''", "– '''[[PSV]]'''")],
    ] as const) {
      const { code, lines } = await run(await serve({ [title]: change }), '2007/08')

      expect(code).toBe(1)
      expect(lines.join('\n')).toContain(`the page '${title}'`)
      expect(await database.db.select().from(matches)).toEqual([])
      expect(await database.db.select().from(leagueResults)).toEqual([])
      expect(await database.db.select().from(wikipediaPages)).toEqual([])
      await database.pool.query('DELETE FROM match_imports')
    }
  })

  it.each(['2007/08', '2008/09'])(
    'warns about a cup match of ours in a table that is not read, in %s (#2562)',
    async (season) => {
      const title = `KNVB Beker ${season} (mannen)`
      const day = `3 februari ${season.slice(0, 2)}${season.slice(-2)}`
      const row = `{|\n|-\n| ${day}\n| [[sc Heerenveen]] – [[SDC Putten]]\n| 1 – 0\n|}`
      const { code, lines } = await run(await serve({ [title]: (text) => `${text}\n${row}` }), season)

      expect(code).toBe(0)
      expect(lines).toContain(
        `Matches ${season}: warning, KNVB Beker: the page '${title}' has a match of ours that we did not read and do not have: ${day}, sc Heerenveen – SDC Putten`,
      )
    },
  )

  it('warns when the results do not agree with the table of the page', async () => {
    const wikipedia = await serve({
      'Eredivisie 2007/08 (mannenvoetbal)': (text) => text.replace('|4-0\n', '|\n'),
    })
    const { code, lines } = await run(wikipedia, '2007/08')

    expect(code).toBe(0)
    expect(lines).toContain(
      'Matches 2007/08: warning, league results left out: Ronde 1: AZ - VVV-Venlo has no day or score we know',
    )
    expect(lines.some((line) => line.includes('the results do not agree with the table: AZ 33 results'))).toBe(true)
    expect(await database.db.select().from(leagueResults)).toHaveLength(305)
  })

  it.each(['2008/09', '2009/10'])(
    'takes only the results of the programme of %s, and leaves our matches as they are (#2727)',
    async (season) => {
      const title = `Eredivisie ${season} (mannenvoetbal)`
      const wikipedia = await serve({
        // Another day and another score for one of our matches: nothing of ours may change.
        [title]: (text) =>
          text.replace(/(\[\[sc Heerenveen\]\][^\n]*\n(?:\|\[\[[^\n]*Stadion[^\n]*\n)?)\|\d+-\d+/u, '$1|9-9'),
      })

      await run(wikipedia, season)

      const stored = await database.db.select().from(matches).where(eq(matches.season, season))
      const results = await database.db.select().from(leagueResults).where(eq(leagueResults.season, season))

      expect(results.filter((result) => result.homeGoals === 9)).toHaveLength(1)
      expect(stored.filter((match) => match.goalsFor === 9 || match.goalsAgainst === 9)).toEqual([])
      expect(results).toHaveLength(306)
      expect(
        await database.db
          .select({ kind: wikipediaPages.kind, language: wikipediaPages.language })
          .from(wikipediaPages)
          .where(eq(wikipediaPages.title, title)),
      ).toEqual([{ kind: 'programme', language: 'nl' }])
    },
  )

  it('stores the 34 league matches of 2008/09 from the table, with scorers that have no minute', async () => {
    const wikipedia = await serve()
    const { code } = await run(wikipedia, '2008/09')
    const league = await database.db
      .select()
      .from(matches)
      .where(eq(matches.competition, 'Eredivisie'))
      .orderBy(asc(matches.matchDate))

    expect(code).toBe(0)
    expect(league).toHaveLength(34)
    expect(league.every((match) => match.dataSource === 'wikipedia' && match.season === '2008/09')).toBe(true)
    expect(league.filter((match) => match.home)).toHaveLength(17)
    // An away match: the first of the season, at FC Volendam.
    expect(league[0]).toMatchObject({
      goalsAgainst: 2,
      goalsFor: 3,
      home: false,
      matchDate: '2008-08-31',
      opponent: 'FC Volendam',
      round: 'Speelronde 1',
      stadium: 'Kras Stadion',
    })

    const goals = await database.db
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.matchId, league[0]?.id ?? 0))
      .orderBy(asc(matchGoals.id))

    expect(goals.map((goal) => [goal.ours, goal.minute, goal.sourceName, goal.wikipediaPage])).toEqual([
      [false, null, 'Tuyp', 'Jack Tuyp'],
      [false, null, 'Tuyp', 'Jack Tuyp'],
      [true, null, 'Grindheim', 'Christian Grindheim'],
      [true, null, 'Elyounoussi', 'Tarik Elyounoussi'],
      [true, null, 'Pranjic', 'Danijel Pranjić'],
    ])
  })

  it('adds the league matches to a season that has the other matches already, and then changes nothing', async () => {
    const wikipedia = await serve()

    // As on acceptance before this page was read: the pages are known, the league is not there.
    await run(wikipedia, '2008/09')
    await database.db.delete(matches).where(eq(matches.competition, 'Eredivisie'))
    await database.db
      .delete(wikipediaPages)
      .where(eq(wikipediaPages.title, 'Sc Heerenveen in het seizoen 2008/09 (mannen)'))

    expect((await run(wikipedia, '2008/09')).lines[0]).toBe(
      'Matches 2008/09: 34 new, 0 updated, 11 unchanged, 0 removed; the pages of this season have no table',
    )

    const before = await rowsOf('2008/09')

    expect((await run(wikipedia, '2008/09')).lines[0]).toBe(
      'Matches 2008/09: 0 new, 0 updated, 45 unchanged, 0 removed; the pages of this season have no table',
    )
    expect(await rowsOf('2008/09')).toEqual(before)
  })

  it('keeps the page of the season for the credit of the matches, next to its row for the squad', async () => {
    const title = 'Sc Heerenveen in het seizoen 2008/09 (mannen)'
    const squadReadAt = new Date('2026-11-01T12:00:00Z')

    // The import of the squad has read the same page.
    await database.db
      .insert(wikipediaPages)
      .values({ kind: 'squad', readAt: squadReadAt, season: '2008/09', title, version: 'an older version' })

    const wikipedia = await serve()

    await run(wikipedia, '2008/09')

    expect(
      await database.db
        .select({ kind: wikipediaPages.kind, readAt: wikipediaPages.readAt, version: wikipediaPages.version })
        .from(wikipediaPages)
        .where(eq(wikipediaPages.title, title))
        .orderBy(asc(wikipediaPages.kind)),
    ).toEqual([
      { kind: 'matches', readAt: now, version: wiki['Last-Modified'] },
      { kind: 'squad', readAt: squadReadAt, version: 'an older version' },
    ])
    expect((await listWikipediaPages(database.db, '2008/09')).map((page) => [page.language, page.title])).toEqual([
      ['nl', 'Eredivisie 2008/09 (mannenvoetbal)'],
      ['en', '2008–09 UEFA Cup first round'],
      ['en', '2008–09 UEFA Cup group stage'],
      ['nl', 'KNVB Beker 2008/09 (mannen)'],
      ['nl', title],
    ])
  })

  it('leaves a league match without scorers when they do not add up to the result, with a line in the log', async () => {
    const wikipedia = await serve({
      'Sc Heerenveen in het seizoen 2008/09 (mannen)': (text) =>
        text.replace('[[Jack Tuyp|Tuyp]] 2X', '[[Jack Tuyp|Tuyp]]'),
    })
    const { code, lines } = await run(wikipedia, '2008/09')
    const [match] = await database.db.select().from(matches).where(eq(matches.round, 'Speelronde 1'))

    expect(code).toBe(0)
    expect(match).toMatchObject({ goalsAgainst: 2, goalsFor: 3, opponent: 'FC Volendam' })
    expect(
      await database.db
        .select()
        .from(matchGoals)
        .where(eq(matchGoals.matchId, match?.id ?? 0)),
    ).toEqual([])
    expect(lines).toContain(
      'Matches 2008/09: warning, no scorers: Speelronde 1 (Eredivisie): the scorers are 3-1, the result is 3-2',
    )
  })

  it('skips a league match the editors added on the same day, with one line, and never changes it', async () => {
    const wikipedia = await serve()

    // The editors have the away match at FC Volendam under another round, with a field left
    // open.
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          dataSource: 'redactie',
          goalsAgainst: 2,
          goalsFor: 3,
          home: false,
          matchDate: '2008-08-31',
          opponent: 'FC Volendam',
          round: 'Eerste speelronde',
          season: '2008/09',
          sourceLine: 'Leeuwarder Courant, 1 september 2008',
          status: 'played',
        },
      ]),
    )
    await database.db.update(clubs).set({ wikipediaPage: 'FC Volendam' }).where(eq(clubs.name, 'FC Volendam'))

    const editorMatch = () => database.db.select().from(matches).where(eq(matches.dataSource, 'redactie'))
    const before = await editorMatch()
    const { code, lines } = await run(wikipedia, '2008/09')

    expect(code).toBe(0)
    expect(lines[0]).toBe(
      'Matches 2008/09: 44 new, 0 updated, 1 unchanged, 0 removed; the pages of this season have no table',
    )
    expect(lines.filter((line) => line.includes('Speelronde 1 '))).toEqual([
      `Matches 2008/09: warning, Eredivisie Speelronde 1 (2008-08-31) left out: the editors added this match (match ${before[0]?.id}), and the import of Wikipedia leaves it as it is`,
    ])
    expect(await editorMatch()).toEqual(before)
    expect(before[0]).toMatchObject({ stadium: null })
    expect(await database.db.select().from(matches)).toHaveLength(45)
    expect(
      await database.db
        .select()
        .from(matchGoals)
        .where(eq(matchGoals.matchId, before[0]?.id ?? 0)),
    ).toEqual([])
  })

  it('changes nothing when a page has changed shape, and says which', async () => {
    const wikipedia = await serve({
      '2008–09 UEFA Cup group stage': (text) => text.replace('===Group E===', '===Group F==='),
    })
    const { code, lines } = await run(wikipedia, '2008/09')

    expect(code).toBe(1)
    expect(lines[0]).toContain(
      "nothing changed and the last good copy stays: the page '2008–09 UEFA Cup group stage' has a match of ours under a heading we do not know: 'Group F'",
    )
    expect(await database.db.select().from(matches)).toEqual([])
    expect(await database.db.select().from(wikipediaPages)).toEqual([])
    expect(await database.db.select().from(matchImports)).toMatchObject([{ lastOutcome: 'error', season: '2008/09' }])
  })
})
