import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { readPlayerRecordStats } from '@fansite/db/match-records'
import {
  adminUsers,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchPenaltyMisses,
  matchRecords,
  matchSubstitutions,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Fetcher } from './fetcher.ts'

import { importWikipediaLineups } from './import-wikipedia-lineups.ts'

const origin = 'https://nl.wikipedia.org'
const page = (season: string) =>
  readFileSync(new URL(`./fixtures/wikipedia-lineups-${season}.wiki`, import.meta.url), 'utf8')

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM admin_users')
})

/** A fetcher with a page of a season, that keeps what was asked. */
function fetcherOf(text: null | string) {
  const asked: string[] = []
  const fetcher: Fetcher = {
    fetch: async (input) => {
      const url = String(input)

      asked.push(url)

      return text === null
        ? { kind: 'error', message: 'HTTP 500', reason: 'http-status', status: 500, url }
        : {
            body: new TextEncoder().encode(text),
            contentType: 'text/x-wiki',
            etag: null,
            kind: 'fetched',
            lastModified: null,
            url,
          }
    },
  }

  return { asked, fetcher }
}

const run = (season: string, text: null | string = page(season.replace('/', '-'))) =>
  importWikipediaLineups(database.db, fetcherOf(text).fetcher, season, { origin, pause: 0 })

/** The squad of the season, with a shirt number for each player in the order of the list. */
async function addSquad(season: string, names: string[]) {
  for (const [index, name] of names.entries()) {
    await database.db.insert(players).values({
      searchTerm: name,
      season,
      shirtNumber: index + 1,
      source: 'selectie',
      sourceName: name,
    })
  }
}

const squad1415 = [
  'Kristoffer Nordfeldt',
  'Stefano Marzo',
  'Jordy Buijs',
  'Joost van Aken',
  'Jukka Raitala',
  'Marten de Roon',
  'Hakim Ziyech',
  'Joey van den Berg',
  'Luciano Slagveer',
  'Mark Uth',
  'Daley Sinkgraven',
  'Yanic Wildschut',
  'Thomas Dalgaard',
  'Morten Thorsby',
  'Doke Schmidt',
  'Pelé van Anholt',
]

async function addMatch(values: {
  date: string
  goals?: { minute: number; name: string; ours?: boolean }[]
  goalsAgainst: number
  goalsFor: number
  home: boolean
  opponent: string
  season: string
}) {
  const { date, goals = [], season, ...match } = values
  const [row] = await withClubs(database.db, [
    {
      ...match,
      competition: 'Eredivisie',
      kickoffAt: new Date(`${date}T18:00:00Z`),
      matchDate: date,
      round: date,
      season,
      status: 'played',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(row!).$returningId()

  for (const { minute, name, ours = true } of goals) {
    await database.db.insert(matchGoals).values({ matchId: inserted!.id, minute, ours, sourceName: name })
  }

  return inserted!.id
}

const dordrecht = () =>
  addMatch({
    date: '2014-08-09',
    goals: [
      { minute: 14, name: 'Ziyech' },
      { minute: 44, name: 'Korte', ours: false },
      { minute: 81, name: 'van Overeem', ours: false },
    ],
    goalsAgainst: 2,
    goalsFor: 1,
    home: true,
    opponent: 'FC Dordrecht',
    season: '2014/15',
  })

const recordOf = async (matchId: number) =>
  (await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId)))[0]

const appearancesOf = (matchId: number) =>
  database.db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.id))

describe('the line-ups of Wikipedia (#2203)', () => {
  it('stores a minute after the 90th as added time', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15', page('2014-15').replace("(75' Thorsby)", "(92' Thorsby)"))

    expect(
      await database.db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId)),
    ).toContainEqual(expect.objectContaining({ minute: 90, stoppageMinutes: 2 }))
  })

  it('asks for nothing for another season', async () => {
    const { asked, fetcher } = fetcherOf(page('2014-15'))

    expect(await importWikipediaLineups(database.db, fetcher, '2013/14', { origin, pause: 0 })).toEqual([])
    expect(asked).toEqual([])
  })

  it('writes a record with our side from left to right, the shirt numbers and the goals', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    const lines = await run('2014/15')

    expect(lines).toContain('Line-ups 2014/15: 1 written, 0 unchanged, 1 skipped, 1 klaar, 0 bezig.')
    expect(await recordOf(matchId)).toMatchObject({
      formationOpponent: null,
      formationOurs: '4-3-3',
      opponentComplete: false,
      savedBy: null,
      source: 'Wikipedia',
      status: 'klaar',
    })

    const appearances = await appearancesOf(matchId)

    expect(appearances.map((one) => one.place)).toEqual(appearances.map((_, index) => index + 1))
    expect(appearances.map((one) => [one.sourceName, one.shirtNumber, one.starter, one.captain])).toEqual([
      ['Kristoffer Nordfeldt', 1, true, false],
      // Each line of the page is turned round.
      ['Jukka Raitala', 5, true, false],
      ['Joost van Aken', 4, true, false],
      ['Jordy Buijs', 3, true, false],
      ['Stefano Marzo', 2, true, false],
      ['Joey van den Berg', 8, true, false],
      ['Hakim Ziyech', 7, true, false],
      ['Marten de Roon', 6, true, true],
      ['Daley Sinkgraven', 11, true, false],
      ['Mark Uth', 10, true, false],
      ['Luciano Slagveer', 9, true, false],
      ['Yanic Wildschut', 12, false, false],
      ['Thomas Dalgaard', 13, false, false],
      ['Morten Thorsby', 14, false, false],
    ])

    const goals = await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))

    expect(goals.filter((goal) => goal.appearanceId !== null).map((goal) => goal.sourceName)).toEqual(['Ziyech'])
    expect(await database.db.select().from(matchSubstitutions)).toHaveLength(3)
    expect(await database.db.select().from(matchCards)).toHaveLength(2)

    // A record that is `klaar` counts in the figures of a player.
    const stats = await readPlayerRecordStats(database.db, '2014/15')

    expect(stats.find((one) => one.name === 'Mark Uth')?.minutes).toBe(54)
    expect(stats.find((one) => one.name === 'Thomas Dalgaard')?.minutes).toBe(36)
  })

  it('changes nothing in a second run', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15')
    const before = await appearancesOf(matchId)
    const lines = await run('2014/15')

    expect(lines).toContain('Line-ups 2014/15: 0 written, 1 unchanged, 1 skipped, 1 klaar, 0 bezig.')
    expect(await appearancesOf(matchId)).toEqual(before)
  })

  it('writes a record again when only a place differs (#1937)', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15')
    await database.db.update(matchAppearances).set({ place: 99 }).where(eq(matchAppearances.matchId, matchId))
    const lines = await run('2014/15')

    expect(lines).toContain('Line-ups 2014/15: 1 written, 0 unchanged, 1 skipped, 1 klaar, 0 bezig.')
    expect((await appearancesOf(matchId)).map((one) => one.place)).not.toContain(99)
  })

  it('leaves a record of the editors and one of another source as they are', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15')
    const [editor] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.org', role: 'owner' })
      .$returningId()

    await database.db.update(matchRecords).set({ savedBy: editor!.id, status: 'bezig' })
    expect(await run('2014/15')).toContain(
      'Line-ups 2014/15: 2014-08-09 against FC Dordrecht: skipped, it has a record already',
    )
    expect(await recordOf(matchId)).toMatchObject({ savedBy: editor!.id, status: 'bezig' })

    await database.db.update(matchRecords).set({ savedBy: null, source: 'het wedstrijdformulier' })
    await run('2014/15')
    expect(await recordOf(matchId)).toMatchObject({ source: 'het wedstrijdformulier', status: 'bezig' })
  })

  const feyenoord = () =>
    addMatch({
      date: '2014-08-15',
      goalsAgainst: 0,
      goalsFor: 0,
      home: false,
      opponent: 'Feyenoord',
      season: '2014/15',
    })

  it('gives no record to a match with a name that fits nobody, names them and goes on', async () => {
    // Thorsby came on against Dordrecht only.
    await addSquad(
      '2014/15',
      squad1415.filter((name) => name !== 'Morten Thorsby'),
    )
    const skipped = await dordrecht()
    const written = await feyenoord()

    const lines = await run('2014/15')

    expect(await recordOf(skipped)).toBeUndefined()
    expect(lines.join('\n')).toContain("'Thorsby' does not fit one player of the season")
    expect(await recordOf(written)).toBeDefined()
  })

  it('gives no record to a match with a name that fits two players', async () => {
    await addSquad('2014/15', [...squad1415, 'Joris van den Berg'])
    const matchId = await dordrecht()

    expect((await run('2014/15')).join('\n')).toContain("'van den Berg' does not fit one player of the season")
    expect(await recordOf(matchId)).toBeUndefined()
  })

  it('keeps a record without the minute of a red card as bezig', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()
    const text = page('2014-15').replace('{{Gele kaart|37}} de Roon', '{{Rode kaart|0|}} de Roon')

    const lines = await run('2014/15', text)

    expect(await recordOf(matchId)).toMatchObject({ status: 'bezig' })
    expect(lines.join('\n')).toContain('the rood card of de Roon is left out')
  })

  it('stores our missed penalty in the record and not beside it, with the first name Reza', async () => {
    await addSquad('2016/17', [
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
    ])
    const matchId = await addMatch({
      date: '2016-09-20',
      goalsAgainst: 0,
      goalsFor: 0,
      home: true,
      opponent: 'De Graafschap',
      season: '2016/17',
    })

    await database.db
      .insert(matchPenaltyMisses)
      .values({ createdAt: new Date(), matchId, name: 'Reza Ghoochannejhad', ours: true })

    await run('2016/17')

    const [incident] = await database.db.select().from(matchIncidents)
    const taker = (await appearancesOf(matchId)).find((one) => one.id === incident!.appearanceId)

    expect(incident).toMatchObject({ kind: 'strafschop-gestopt', minute: 17 })
    expect(taker?.sourceName).toBe('Reza Ghoochannejhad')
    expect(await database.db.select().from(matchPenaltyMisses)).toEqual([])
  })

  const theirMiss = () =>
    page('2014-15').replace(
      '{{Goal|81}} [[Joris van Overeem]]',
      '{{Goal|81}} [[Joris van Overeem]]<br>[[Testnemer (voetballer)|Testnemer]] {{Penmis|gepakt|92}}<br>Los Nemer {{penmis}}',
    )

  const missRows = () => database.db.select().from(matchPenaltyMisses).orderBy(asc(matchPenaltyMisses.id))

  it('stores the missed penalties of the opponent beside the record, and nothing twice (#2209)', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    const lines = await run('2014/15', theirMiss())
    const rows = await missRows()

    expect(rows).toEqual([
      expect.objectContaining({
        matchId,
        minute: 90,
        name: 'Testnemer',
        ours: false,
        reason: 'gepakt',
        stoppageMinutes: 2,
        wikipediaPage: 'Testnemer (voetballer)',
      }),
      expect.objectContaining({ minute: null, name: 'Los Nemer', ours: false, reason: null, wikipediaPage: null }),
    ])
    expect(lines.join('\n')).not.toContain('left out')

    await run('2014/15', theirMiss())

    expect(await missRows()).toEqual(rows)
  })

  it('leaves a match of the centenary book, and what is beside it, as it is', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15', theirMiss())
    await database.db.insert(matchPenaltyMisses).values({ createdAt: new Date(), matchId, name: 'Uth', ours: true })
    await database.db.update(matches).set({ dataSource: 'jubileumboek' }).where(eq(matches.id, matchId))
    await database.db.update(matchAppearances).set({ place: 99 }).where(eq(matchAppearances.matchId, matchId))

    const before = [await appearancesOf(matchId), await missRows()]

    expect(await run('2014/15', theirMiss())).toContain(
      'Line-ups 2014/15: 2014-08-09 against FC Dordrecht: skipped, it comes from the centenary book',
    )
    expect([await appearancesOf(matchId), await missRows()]).toEqual(before)
  })

  it('stores them beside a record of the editors too, and not beside one with players of the opponent', async () => {
    await addSquad('2014/15', squad1415)
    const matchId = await dordrecht()

    await run('2014/15')
    const [editor] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.org', role: 'owner' })
      .$returningId()

    await database.db.update(matchRecords).set({ savedBy: editor!.id })
    await run('2014/15', theirMiss())

    expect(await missRows()).toHaveLength(2)

    await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: false, place: 1, sourceName: 'Tegenstander', starter: true })
    await run('2014/15', theirMiss())

    expect(await missRows()).toEqual([])
  })

  it('writes a line and leaves the matches alone when the page cannot be read', async () => {
    await dordrecht()

    expect(await run('2014/15', null)).toEqual([expect.stringContaining('Line-ups 2014/15: not read from Wikipedia')])
    expect(await database.db.select().from(matches)).toHaveLength(1)
  })
})
