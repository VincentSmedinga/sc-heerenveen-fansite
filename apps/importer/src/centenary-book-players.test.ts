// The players the centenary book adds to a season (`centenary-book-players.ts`), tried with
// made-up players, persons and matches only.
import type { TestDatabase } from '@fansite/db/test-database'

import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import {
  matchAppearances,
  matchBookOriginals,
  matches,
  matchGoals,
  persons,
  personSpellings,
  players,
  playerSeasonStats,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { CentenaryBookMatch, CentenaryBookSeason } from './centenary-book-file.ts'
import type { TestServer } from './test-server.ts'

import { CentenaryBookError, centenaryBookProblems, parseCentenaryBookFile } from './centenary-book-file.ts'
import { suggestions } from './centenary-book-players.ts'
import { importCentenaryBook } from './centenary-book.ts'
import { oldSiteSteps, runOldSiteImport } from './import-old-site.ts'
import { importPastSquad } from './import-past-squad.ts'
import { pageUrl } from './read-wikipedia.ts'
import { removeCentenaryBook } from './remove-centenary-book.ts'
import { articleRoutes } from './test-articles.ts'
import { madeUpMatch, madeUpPlayers } from './test-centenary-book.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

/** Two made-up players who are not in the squad of any season below. */
const known = 'Sietse Sprinter'
const fresh = 'Ype Nieuweling'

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
    'matches',
    'player_season_stats',
    'players',
    'person_spellings',
    'persons',
    'clubs',
    'referees',
    'squad_completeness',
    'squad_imports',
    'wikipedia_pages',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  for (const season of ['2013/14', '2014/15']) {
    await addSquad(season, madeUpPlayers)
  }
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

async function addPerson(name: string, values: Partial<typeof persons.$inferInsert> = {}): Promise<number> {
  const [{ insertId }] = await database.db
    .insert(persons)
    .values({ familyName: name, name, nameSource: 'guess', ...values })

  return insertId
}

async function addSpelling(personId: number, name: string) {
  await database.db.insert(personSpellings).values({ name, nameKey: name.toLowerCase(), personId })
}

async function addSquad(season: string, names: readonly string[]) {
  await database.db
    .insert(players)
    .values(names.map((name) => ({ searchTerm: name, season, source: 'statistieken' as const, sourceName: name })))
}

function bookSeason(
  season: string,
  forwards: string[] = [known, fresh],
  newPlayers: CentenaryBookSeason['newPlayers'] = [{ country: 'NL', name: fresh, position: 'aanvaller' }],
): CentenaryBookSeason {
  return {
    // Two matches, so a name is in the season more than once.
    matches: [
      matchWith(season, forwards),
      matchWith(season, forwards, { date: `${season.slice(0, 4)}-09-11`, opponent: 'Havenstad' }),
    ],
    ...(newPlayers === undefined ? {} : { newPlayers }),
    season,
    version: 1,
  }
}

/** A match of a season in which these players take the place of the two made-up forwards. */
function matchWith(season: string, forwards: string[], match: Partial<CentenaryBookMatch> = {}) {
  const { lineup } = madeUpMatch()

  return madeUpMatch({
    date: `${season.slice(0, 4)}-09-04`,
    lineup: { ...lineup, forwards },
    ...match,
  })
}

const run = (seasons: CentenaryBookSeason[], details = false) =>
  database.db.transaction((tx) => importCentenaryBook(tx, seasons, { details }))

const remove = (seasons: string[]) => database.db.transaction((tx) => removeCentenaryBook(tx, seasons))

async function everything() {
  return {
    appearances: await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id)),
    kept: await database.db.select().from(matchBookOriginals).orderBy(asc(matchBookOriginals.matchId)),
    matches: await database.db.select().from(matches).orderBy(asc(matches.id)),
    persons: await database.db.select().from(persons).orderBy(asc(persons.id)),
    players: await database.db.select().from(players).orderBy(asc(players.id)),
  }
}

const rowsNamed = (name: string) =>
  database.db.select().from(players).where(eq(players.sourceName, name)).orderBy(asc(players.season))

const personsNamed = (name: string) => database.db.select().from(persons).where(eq(persons.name, name))

/** The error of a run that must be refused, after which nothing may have changed. */
async function refused(seasons: CentenaryBookSeason[]): Promise<CentenaryBookError> {
  const before = await everything()
  const error = await run(seasons).then(
    () => undefined,
    (reason: unknown) => reason,
  )

  expect(error).toBeInstanceOf(CentenaryBookError)
  expect(await everything()).toEqual(before)

  return error as CentenaryBookError
}

describe('a player of the book who is not in the squad of the season', () => {
  it('gets a row when we know one person of that name, and a new player of the list a person', async () => {
    const personId = await addPerson(known)
    const report = await run([bookSeason('2013/14')])

    // The log is public without `--book-details`: it counts.
    expect(report.lines).toContain('1 players we know are added to their season')
    expect(report.lines).toContain('1 new players are added')
    expect(report.lines.join(' ')).not.toContain(known)
    expect(report.lines.join(' ')).not.toContain(fresh)

    const [row] = await rowsNamed(known)

    expect(row).toMatchObject({ personId, season: '2013/14', source: 'wedstrijdgegevens' })

    const [person] = await personsNamed(fresh)
    const [made] = await rowsNamed(fresh)

    expect(person).toMatchObject({ familyName: 'Nieuweling', givenName: 'Ype', nameSource: 'guess' })
    expect(made).toMatchObject({ country: 'NL', personId: person!.id, position: 'aanvaller', searchTerm: 'Nieuweling' })

    const appearances = await database.db.select().from(matchAppearances)

    expect(appearances.find((one) => one.sourceName === fresh)).toMatchObject({ playerId: made!.id })
    // The address of the page, as every person gets one.
    await updatePlayerAddresses(database.db)
    expect((await personsNamed(fresh))[0]?.slug).toBe('ype-nieuweling')
  })

  it('names them with details', async () => {
    await addPerson(known)

    const report = await run([bookSeason('2013/14')], true)

    expect(report.lines).toContain(`${known} (2013/14) is added to the squad: we know him`)
    expect(report.lines).toContain(`${fresh} (2013/14) is a new player`)
  })

  it('is named in a dry run of the command, which writes nothing', async () => {
    await addPerson(known)

    const folder = mkdtempSync(path.join(tmpdir(), 'fansite-book-'))
    const before = await everything()
    const lines: string[] = []

    try {
      writeFileSync(path.join(folder, '2013-14.json'), JSON.stringify(bookSeason('2013/14')))

      const code = await runOldSiteImport(database.url, {
        bookDetails: true,
        dryRun: true,
        env: { CENTENARY_BOOK_FOLDER: folder },
        steps: oldSiteSteps.filter((step) => step.name === 'jubileumboek'),
        write: (line) => lines.push(line),
      })

      expect(code).toBe(0)
    } finally {
      rmSync(folder, { force: true, recursive: true })
    }
    expect(lines.join('\n')).toContain(`${fresh} (2013/14) is a new player`)
    expect(await everything()).toEqual(before)
  })

  it('changes nothing in a second run', async () => {
    await addPerson(known)
    await run([bookSeason('2013/14'), bookSeason('2014/15')])

    const before = await everything()
    const report = await run([bookSeason('2013/14'), bookSeason('2014/15')])

    expect(report).toMatchObject({ changed: 0, created: 0 })
    expect(report.lines.join(' ')).not.toContain('added')
    expect(await everything()).toEqual(before)
  })

  it('makes one person for a new player of two seasons', async () => {
    await addPerson(known)
    await run([bookSeason('2013/14'), bookSeason('2014/15', [known, fresh], [])])

    const made = await personsNamed(fresh)

    expect(made).toHaveLength(1)
    expect((await rowsNamed(fresh)).map((row) => row.personId)).toEqual([made[0]!.id, made[0]!.id])
  })

  it('uses the row of the person when the squad writes the name otherwise', async () => {
    const personId = await addPerson(known)

    const [{ insertId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'Sprinter', season: '2013/14', sourceName: 'S. Sprinter' })
    await run([bookSeason('2013/14', [known, 'Klaas Punt'], [])])

    expect(await rowsNamed(known)).toEqual([])

    const appearances = await database.db.select().from(matchAppearances)

    expect(appearances.find((one) => one.sourceName === known)).toMatchObject({ playerId: insertId })
  })

  it('refuses a name that more than one person has', async () => {
    await addPerson(known)
    await addPerson(known)

    const error = await refused([bookSeason('2013/14')])

    expect(error.summary).toBe('1 names fit more than one person, so nothing was written.')
    expect(error.message).toContain('more than one person has this name')
  })

  it('refuses a name spelled otherwise and suggests the one we know, without linking it', async () => {
    await addPerson('Siëtse Sprinter')

    const error = await refused([bookSeason('2013/14', [known, 'Klaas Pont'], [])])

    expect(error.summary).toBe(
      '2 players of the centenary book are not in players of their season, so nothing was written.',
    )
    expect(error.message).toContain('perhaps Siëtse Sprinter')
    expect(error.message).toContain('perhaps Klaas Punt (in the squad)')
  })

  it('refuses a name of the list that we know, as a person or in the squad', async () => {
    await addPerson(fresh.toUpperCase())
    await addPerson(known)

    const error = await refused([
      bookSeason('2013/14', [known, fresh], [{ name: fresh }, { name: 'Klaas Punt' }]),
      bookSeason('2014/15', ['Klaas Punt', 'Jan Spits'], [{ name: 'Klaas Punt' }]),
    ]).catch((reason: unknown) => reason as CentenaryBookError)

    expect(error.summary).toContain('names in newPlayers are known already')
    expect(error.message).toContain(`${fresh} (2013/14) is in newPlayers`)
    // Known from the squad alone: no person has this name.
    expect(error.message).toContain('Klaas Punt (2013/14) is in newPlayers')
  })

  it('refuses a name of the list that is another spelling of a person', async () => {
    await addPerson(known)
    await addSpelling(await addPerson('Ype Nieuwling'), fresh)

    const error = await refused([bookSeason('2013/14')])

    expect(error.summary).toBe('1 names in newPlayers are known already, so nothing was written.')
  })

  it('suggests the person of a spelling and never links on it', async () => {
    const other = await addPerson('S. Sprinter')

    await addSpelling(other, known)

    const error = await refused([bookSeason('2013/14')])

    expect(error.message).toContain('perhaps S. Sprinter')

    await database.db
      .insert(players)
      .values({ personId: other, searchTerm: 'Sprinter', season: '2013/14', sourceName: 'Sietze Sprinter' })

    expect((await refused([bookSeason('2013/14')])).message).toContain('perhaps Sietze Sprinter (in the squad)')
  })

  it('refuses a name that is one person by name and another by spelling', async () => {
    await addPerson(known)
    await addSpelling(await addPerson('S. Sprinter'), known)

    const error = await refused([bookSeason('2013/14')])

    expect(error.summary).toBe('1 names fit more than one person, so nothing was written.')
  })

  it('refuses a new name that does not fit a person', async () => {
    const long = `Ype ${'Nieuweling'.repeat(30)}`

    await addPerson(known)

    const error = await refused([bookSeason('2013/14', [known, long], [{ name: long }])])

    expect(error.summary).toBe('1 names in newPlayers are too long for a person, so nothing was written.')
  })

  it('knows a person it made after a later import merged them into another', async () => {
    await addPerson(known)
    await run([bookSeason('2013/14')])

    const [made] = await personsNamed(fresh)
    const kept = await addPerson(fresh, { wikipediaPage: fresh })

    await database.db.update(players).set({ personId: kept }).where(eq(players.personId, made!.id))
    await database.db.delete(persons).where(eq(persons.id, made!.id))
    await run([bookSeason('2013/14'), bookSeason('2014/15')])

    expect((await rowsNamed(fresh)).map((row) => row.personId)).toEqual([kept, kept])
    expect(await personsNamed(fresh)).toHaveLength(1)
  })

  it('keeps an added player with another match when the first has no kept row', async () => {
    const squadOnly = bookSeason('2013/14', ['Klaas Punt', 'Lolke Vleugel'], [])

    await addPerson(known)
    await run([squadOnly])

    const [first, second] = await database.db.select().from(matches).orderBy(asc(matches.kickoffAt))

    await database.db.delete(matchBookOriginals).where(eq(matchBookOriginals.matchId, first!.id))
    await run([bookSeason('2013/14')])

    const [row] = await database.db.select().from(matchBookOriginals)

    expect(row).toMatchObject({ matchId: second!.id })
    expect(row!.original).toContain(fresh)
  })

  it('stops with a message when no match of the season has a kept row', async () => {
    await addPerson(known)
    await run([bookSeason('2013/14', ['Klaas Punt', 'Lolke Vleugel'], [])])
    await database.db.delete(matchBookOriginals)

    const error = await refused([bookSeason('2013/14')])

    expect(error.summary).toContain('add the player to the squad of the season first')
  })
})

describe('the list newPlayers of a file', () => {
  it('is optional, holds a name once and only a name that is in a match', () => {
    const season = bookSeason('2013/14')

    expect(centenaryBookProblems(season)).toEqual([])
    expect(centenaryBookProblems(bookSeason('2013/14', [known, fresh], undefined))).toEqual([])
    expect(
      centenaryBookProblems({ ...season, newPlayers: [{ name: fresh }, { name: fresh }, { name: 'Niemand' }] }),
    ).toEqual([
      `2013/14: ${fresh} is twice in newPlayers`,
      '2013/14: Niemand is in newPlayers, but in no match of the file',
    ])
  })

  it('refuses a field or a country that it does not know', () => {
    const file = (entry: object) => JSON.stringify({ ...bookSeason('2013/14'), newPlayers: [entry] })

    expect(() => parseCentenaryBookFile(file({ name: fresh }))).not.toThrow()
    expect(() => parseCentenaryBookFile(file({ born: 1990, name: fresh }))).toThrow(CentenaryBookError)
    expect(() => parseCentenaryBookFile(file({ country: 'XX', name: fresh }))).toThrow(CentenaryBookError)
  })
})

describe('suggestions', () => {
  it('takes a shortened first name with the same family name, the squad first', () => {
    expect(suggestions('Robert van der Veen', ['Rob van der Veen'], ['Rob van der Veen', 'Anne Boonstra'])).toEqual([
      'Rob van der Veen (in the squad)',
    ])
    expect(suggestions('Wiebe de Boer', [], ['Anne Boonstra'])).toEqual([])
  })
})

describe('taking the book out', () => {
  beforeEach(async () => {
    await addPerson(known)
  })

  it('takes out the rows and persons the book added, and keeps a person while a season holds him', async () => {
    const before = await everything()

    await run([bookSeason('2013/14'), bookSeason('2014/15')])
    await remove(['2013/14'])

    expect((await rowsNamed(fresh)).map((row) => row.season)).toEqual(['2014/15'])
    expect(await personsNamed(fresh)).toHaveLength(1)

    await remove(['2014/15'])

    expect(await everything()).toEqual(before)
  })

  it('keeps a person about whom more is known by now', async () => {
    await run([bookSeason('2013/14')])
    await database.db.update(persons).set({ birthDate: '1990-01-01' }).where(eq(persons.name, fresh))

    const lines = await remove(['2013/14'])

    expect(lines).toContain(`The person ${fresh} stays: more is known about him now`)
    expect(await rowsNamed(fresh)).toEqual([])
    expect(await personsNamed(fresh)).toHaveLength(1)
  })

  it('leaves a row and a person that something else uses, and says so', async () => {
    await run([bookSeason('2013/14')])

    const [row] = await rowsNamed(fresh)

    await database.db
      .insert(playerSeasonStats)
      .values({ appearances: 3, assists: 0, competition: 'Eredivisie', goals: 1, playerId: row!.id, season: '2013/14' })

    const lines = await remove(['2013/14'])

    expect(lines).toContain(`${fresh} (2013/14) stays in the squad: he has figures of the season`)
    expect(lines).toContain(`The person ${fresh} stays: he is in a squad`)
    expect(await rowsNamed(fresh)).toHaveLength(1)
    expect(await rowsNamed(known)).toEqual([])
    expect(await database.db.select().from(matchGoals)).toEqual([])
  })
})

describe('a squad import after the book', () => {
  /** A made-up page of a season with the two players the book added. */
  const page = [
    "'''sc Heerenveen''' in het seizoen 2013/2014.",
    '',
    '== Selectie ==',
    '{| class="wikitable"',
    '! Nr.',
    '! Naam',
    '! Nat.',
    '! Vorige club',
    '|-',
    '!style="background:white" colspan="12"|Aanvallers',
    '|-',
    `| 9 || [[${known}]] || {{NL}} || eigen jeugd`,
    '|-',
    `| 10 || [[${fresh}]] || {{NL}} || eigen jeugd`,
    '|-',
    '|}',
    '',
    '== Transfers ==',
  ].join('\n')

  it('keeps the rows the book added, adds to them and makes no second one', async () => {
    await database.db.delete(players).where(eq(players.season, '2013/14'))
    await addSquad('2013/14', madeUpPlayers)
    await addPerson(known, { wikipediaPage: known })
    await run([bookSeason('2013/14')])

    const before = [...(await rowsNamed(known)), ...(await rowsNamed(fresh))]
    const server = await startServer({
      '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }),
      ...articleRoutes([page]),
      [pageUrl('', 'Sc Heerenveen in het seizoen 2013/14 (mannen)')]: reply(200, page, {
        'Content-Type': 'text/x-wiki; charset=UTF-8',
      }),
    })

    servers.push(server)

    const report = await importPastSquad(database.db, fetcherFor([server]), '2013/14', {
      clock: () => new Date('2026-10-25T12:00:00Z'),
      origin: server.origin,
      pause: 0,
      wikidata: null,
    })

    expect(report, JSON.stringify(report)).toMatchObject({ kind: 'imported' })

    const after = [...(await rowsNamed(known)), ...(await rowsNamed(fresh))]

    expect(after.map((row) => row.id)).toEqual(before.map((row) => row.id))
    expect(after.map((row) => [row.source, row.shirtNumber])).toEqual([
      ['selectie', 9],
      ['selectie', 10],
    ])
    expect(await personsNamed(fresh)).toHaveLength(1)

    // Another source has them now, so taking the book out leaves them.
    const lines = await remove(['2013/14'])

    expect(lines).toContain(`${fresh} (2013/14) stays in the squad: another import or an editor has changed the row`)
    expect(await rowsNamed(fresh)).toHaveLength(1)
  })
})
