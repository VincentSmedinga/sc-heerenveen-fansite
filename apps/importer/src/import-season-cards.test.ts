import type { TestDatabase } from '@fansite/db/test-database'

import {
  clubs,
  matchAppearances,
  matches,
  matchRecords,
  matchUnrecordedCards,
  persons,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestServer } from './test-server.ts'

import { importSeasonCards } from './import-season-cards.ts'
import { transfersPageTitle } from './read-transfers.ts'
import { pageUrl } from './read-wikipedia.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

// What the import does with the cards of the page of a season (#2729), with a page served from
// this computer.

const page = readFileSync(new URL('./fixtures/wikipedia-season-cards-2010-11.wiki', import.meta.url), 'utf8')
const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8' }
const season = '2010/11'

let database: TestDatabase
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['matches', 'players', 'persons', 'club_names', 'clubs']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

async function addClub(name: string) {
  const [{ insertId }] = await database.db.insert(clubs).values({ name, slug: name.toLowerCase().replaceAll(' ', '-') })

  return insertId
}

async function addMatch(matchDate: string, opponent: string, home: boolean, competition = 'Eredivisie' as const) {
  const [{ insertId }] = await database.db.insert(matches).values({
    clubId: await addClub(opponent),
    competition,
    dataSource: 'wikipedia',
    dateText: matchDate,
    goalsAgainst: 0,
    goalsFor: 0,
    home,
    matchDate,
    opponent,
    resultSetAt: new Date('2026-12-01T00:00:00Z'),
    round: matchDate,
    season,
    status: 'played',
  })

  return insertId
}

/** A player of the season with a person, or a person only when `name` has no row. */
async function addPlayer(name: string) {
  const [{ insertId: personId }] = await database.db.insert(persons).values({ name, slug: name.toLowerCase() })
  const [{ insertId: playerId }] = await database.db
    .insert(players)
    .values({ personId, searchTerm: name, season, sourceName: name })

  return { personId, playerId }
}

async function run(text = page) {
  const server = await serve(text)

  return importSeasonCards(database.db, fetcherFor([server]), season, { origin: server.origin, pause: 0 })
}

async function serve(text: string) {
  const server = await startServer({
    '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
    [pageUrl('', transfersPageTitle(season))]: reply(200, text, wiki),
  })

  servers.push(server)

  return server
}

const cards = () => database.db.select().from(matchUnrecordedCards).orderBy(asc(matchUnrecordedCards.id))

const shown = async () => (await cards()).map((card) => [card.name, card.kind, card.minute, card.personId])

describe('the cards of a season page', () => {
  it('stores our cards with the player of the squad, and names who it can not place', async () => {
    await addMatch('2010-10-27', 'Ajax', false)
    const { personId } = await addPlayer('Mika Väyrynen')

    const lines = await run()

    expect(await shown()).toEqual([
      ['Väyrynen', 'geel', 25, personId],
      ['Koning', 'geel', 34, null],
    ])
    expect(lines.join('\n')).toContain('1 card without a player: Koning (27-10 against Ajax)')
  })

  it('leaves a name that fits two players without one', async () => {
    await addMatch('2010-10-27', 'Ajax', false)
    await addPlayer('Mika Väyrynen')
    await addPlayer('Jan Väyrynen')

    await run()

    expect((await cards())[0]?.personId).toBeNull()
  })

  it('reads no card on 18 December, where the page repeats 12 December', async () => {
    await addMatch('2010-12-12', 'FC Twente', true)
    const graafschap = await addMatch('2010-12-18', 'De Graafschap', true)

    await run()

    expect(await cards()).toHaveLength(2)
    expect((await cards()).filter((card) => card.matchId === graafschap)).toEqual([])
  })

  it('changes nothing the second time, and follows a card that changes or goes', async () => {
    await addMatch('2010-10-27', 'Ajax', false)

    await run()
    const first = await cards()
    expect(await run()).not.toContainEqual(expect.stringContaining('stored'))
    expect(await cards()).toEqual(first)

    await run(page.replace('{{Gele kaart|34}} [[Gerry Koning|Koning]]', '{{Gele kaart|35}} [[Gerry Koning|Koning]]'))
    expect((await cards()).map((card) => card.minute)).toEqual([25, 35])

    await run(page.replace('<br /> {{Gele kaart|34}} [[Gerry Koning|Koning]]', ''))
    expect((await cards()).map((card) => card.name)).toEqual(['Väyrynen'])
  })

  it('picks between two matches against the same club by the day of the page', async () => {
    const autumn = await addMatch('2010-10-27', 'Ajax', false)
    const [first] = await database.db.select().from(matches).where(eq(matches.id, autumn))

    await database.db
      .insert(matches)
      .values({ ...first!, dateText: '2011-03-05', id: undefined, matchDate: '2011-03-05', round: '2011-03-05' })
    await run()

    expect((await cards()).map((card) => card.matchId)).toEqual([autumn, autumn])
  })

  it('finds a match by its day when the page writes a club we do not know', async () => {
    await addMatch('2010-10-27', 'AFC Amsterdam', false)

    await run()

    expect((await cards()).map((card) => card.name)).toEqual(['Väyrynen', 'Koning'])
  })

  it('keeps what it has when the page lost every card', async () => {
    await addMatch('2010-10-27', 'Ajax', false)
    await run()

    const lines = await run(page.replace(/\{\{(?:gele|rode) kaart[^}]*\}\}[^<|\n]*/giu, ''))

    expect(await cards()).toHaveLength(2)
    expect(lines.join('\n')).toContain('the cards we have stay')
  })

  it('takes the cards of a match away once it has a record with our line-up', async () => {
    const matchId = await addMatch('2010-10-27', 'Ajax', false)

    await run()
    await database.db.insert(matchRecords).values({ matchId, source: 'redactie', status: 'klaar' })
    await database.db.insert(matchAppearances).values(
      Array.from({ length: 11 }, (_, index) => ({
        matchId,
        ours: true,
        place: index,
        sourceName: `Speler ${index}`,
        starter: true,
      })),
    )

    await run()

    expect(await cards()).toEqual([])
    expect(await database.db.select().from(matches).where(eq(matches.id, matchId))).toHaveLength(1)
  })

  it('leaves the cards beside a match of the centenary book, with our line-up or without', async () => {
    const matchId = await addMatch('2010-10-27', 'Ajax', false)

    await run()

    const before = await cards()

    expect(before.length).toBeGreaterThan(0)
    await database.db.update(matches).set({ dataSource: 'jubileumboek' }).where(eq(matches.id, matchId))
    await database.db.insert(matchRecords).values({ matchId, source: 'redactie', status: 'klaar' })
    await database.db.insert(matchAppearances).values(
      Array.from({ length: 11 }, (_, index) => ({
        matchId,
        ours: true,
        place: index,
        sourceName: `Speler ${index}`,
        starter: true,
      })),
    )
    await run()

    expect(await cards()).toEqual(before)
  })

  it('does nothing for a season without cards on its page', async () => {
    const server = await serve(page)

    await expect(
      importSeasonCards(database.db, fetcherFor([server]), '2014/15', { origin: server.origin, pause: 0 }),
    ).resolves.toEqual([])
  })
})

// The seasons of #2731: a page with pictures of cards, and the English page with blocks.
describe('the cards of 2008/09 and 2009/10', () => {
  const fixtureOf = (name: string) =>
    readFileSync(new URL(`./fixtures/wikipedia-season-cards-${name}.wiki`, import.meta.url), 'utf8')

  async function runSeason(one: '2008/09' | '2009/10', title: string, text: string) {
    const dutch = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      ...(one === '2008/09' ? { [pageUrl('', title)]: reply(200, text, wiki) } : {}),
    })
    const english = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      ...(one === '2009/10' ? { [pageUrl('', title)]: reply(200, text, wiki) } : {}),
    })

    servers.push(dutch, english)

    return importSeasonCards(database.db, fetcherFor([dutch, english]), one, {
      englishOrigin: english.origin,
      origin: dutch.origin,
      pause: 0,
    })
  }

  const inSeason = async (one: string, matchDate: string, opponent: string, home: boolean) => {
    const matchId = await addMatch(matchDate, opponent, home)

    await database.db.update(matches).set({ season: one }).where(eq(matches.id, matchId))
  }

  it('reads the page of the club for 2008/09 from the Dutch Wikipedia, without minutes', async () => {
    await inSeason('2008/09', '2008-11-22', 'FC Twente', false)

    await runSeason('2008/09', transfersPageTitle('2008/09'), fixtureOf('2008-09'))

    expect((await cards()).map((card) => [card.name, card.kind, card.minute])).toEqual([
      ['Gerald Sibon', 'geel', null],
      ['Väyrynen', 'geel-rood', null],
    ])
  })

  it('reads 2009/10 from the English Wikipedia, and changes nothing the second time', async () => {
    await inSeason('2009/10', '2009-09-12', 'FC Groningen', true)
    const run = () => runSeason('2009/10', '2009–10 SC Heerenveen season', fixtureOf('2009-10'))

    await run()
    const first = await cards()

    expect(first.filter((card) => card.name === 'Dingsdag').map((card) => [card.kind, card.minute])).toEqual([
      ['geel', 74],
      ['geel-rood', 90],
    ])
    expect(await run()).not.toContainEqual(expect.stringContaining('stored'))
    expect(await cards()).toEqual(first)
  })
})
