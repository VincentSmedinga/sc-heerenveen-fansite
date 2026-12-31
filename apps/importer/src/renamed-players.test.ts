import type { TestDatabase } from '@fansite/db/test-database'

import { searchPlayers, updatePlayerAddresses } from '@fansite/db/person-slugs'
import { readSpelledPersons } from '@fansite/db/person-spellings'
import {
  clubs,
  matchAppearances,
  matches,
  matchGoals,
  matchRecords,
  persons,
  personSlugs,
  personSpellings,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { readCentenaryBook } from './centenary-book-file.ts'
import { decodeOriginal } from './centenary-book-originals.ts'
import { playerLinker } from './link-players.ts'
import { importRenamedPlayers } from './renamed-players.ts'
import { madeUpMatch } from './test-centenary-book.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

describe('the step that renames the players the owner renamed', () => {
  let personId: number

  beforeEach(async () => {
    for (const table of ['matches', 'players', 'persons', 'clubs']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }

    const [{ insertId }] = await database.db.insert(persons).values({
      familyName: 'El Khattabi',
      givenName: 'Ali',
      name: 'Ali El Khattabi',
      nameSource: 'sort_key',
      wikipediaPage: 'Ali El Khattabi',
    })
    personId = insertId
    await database.db
      .insert(players)
      .values({ personId, searchTerm: 'El Khattabi', season: '1997/98', sourceName: 'Ali El Khattabi' })
    await updatePlayerAddresses(database.db)

    const [{ insertId: clubId }] = await database.db
      .insert(clubs)
      .values({ country: 'NL', name: 'Sparta', slug: 'sparta' })
    const [{ insertId: matchId }] = await database.db.insert(matches).values({
      clubId,
      competition: 'Eredivisie',
      dataSource: 'oude-fansite',
      goalsAgainst: 1,
      goalsFor: 1,
      home: true,
      matchDate: '1999-09-01',
      opponent: 'Sparta',
      round: '1',
      season: '1999/00',
      status: 'played',
    })
    await database.db.insert(matchRecords).values({ matchId, status: 'klaar' })
    await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: false, personId, place: 0, sourceName: 'Ali El Khattabi', starter: true })
    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 10, ours: false, ownGoal: false, personId, sourceName: 'Ali El Khattabi' })
  })

  it('renames the person and every copy, and keeps the old name as a spelling', async () => {
    const report = await importRenamedPlayers(database.db)

    expect(report.lines).toEqual(['Ali El Khattabi is now Ali Elkhattabi: 1 squad rows, 1 line-up rows, 1 goals'])
    expect(await database.db.select().from(persons).where(eq(persons.id, personId))).toMatchObject([
      { familyName: 'Elkhattabi', familyNamePrefix: null, name: 'Ali Elkhattabi', slug: 'ali-elkhattabi' },
    ])
    expect(await database.db.select().from(players)).toMatchObject([
      { searchTerm: 'Elkhattabi', sourceName: 'Ali Elkhattabi' },
    ])
    expect(await database.db.select().from(matchAppearances)).toMatchObject([{ sourceName: 'Ali Elkhattabi' }])
    expect(await database.db.select().from(matchGoals)).toMatchObject([{ sourceName: 'Ali Elkhattabi' }])
    const spellings = await database.db.select().from(personSpellings).orderBy(asc(personSpellings.name))

    expect(spellings.map((row) => row.name)).toEqual(['Ali El Khattabi', 'El Khattabi'])
  })

  it('still finds him for a goal that names only the old surname', async () => {
    await importRenamedPlayers(database.db)

    const squad = await database.db.select().from(players)
    const link = playerLinker(squad, await readSpelledPersons(database.db))

    expect(link({ ours: true, ownGoal: false, player: 'El Khattabi', playerPage: null })).toBe(squad[0]!.id)
  })

  it('keeps the old address, and finds him by the old and the new name', async () => {
    await importRenamedPlayers(database.db)

    const slugs = await database.db.select().from(personSlugs).orderBy(asc(personSlugs.slug))

    expect(slugs.map((row) => row.slug)).toEqual(['ali-el-khattabi', 'ali-elkhattabi'])

    for (const words of [['el', 'khattabi'], ['elkhattabi']]) {
      expect((await searchPlayers(database.db, { words })).total).toBe(1)
    }
  })

  it('changes nothing a second time', async () => {
    await importRenamedPlayers(database.db)

    expect(await importRenamedPlayers(database.db)).toMatchObject({ changed: 0, lines: [], unchanged: 1 })
  })

  it('leaves a name the editors set on the person', async () => {
    await database.db.update(persons).set({ name: 'Ali E.', nameSource: 'redactie' }).where(eq(persons.id, personId))
    await importRenamedPlayers(database.db)

    expect(await database.db.select().from(persons)).toMatchObject([{ name: 'Ali E.' }])
  })
})

describe('the centenary book and the renamed players', () => {
  it('reads a file with an old spelling in the new one', async () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'fansite-renamed-'))
    const match = madeUpMatch({
      goals: [{ minute: 5, ours: false, ownGoal: false, penalty: false, player: 'Ali El Khattabi' }],
      result: { against: 1, extraTime: false, for: 0, penalties: null },
    })
    const lineup = { ...match.lineup, goalkeeper: 'Lee-Roy Echteld' }

    writeFileSync(
      path.join(folder, '1990-91.json'),
      JSON.stringify({ matches: [{ ...match, lineup }], season: '1990/91', version: 1 }),
    )

    const [season] = await readCentenaryBook(folder)

    rmSync(folder, { recursive: true })
    expect(season?.matches[0]?.lineup.goalkeeper).toBe('Leeroy Echteld')
    expect(season?.matches[0]?.goals[0]?.player).toBe('Ali Elkhattabi')
  })

  it('puts back a kept match with the new spelling', () => {
    const original = JSON.stringify({
      appearances: [{ sourceName: 'Lee-Roy Echteld' }],
      goals: [{ sourceName: 'Ali El Khattabi' }],
      match: {},
    })

    expect(decodeOriginal(original).state).toMatchObject({
      appearances: [{ sourceName: 'Leeroy Echteld' }],
      goals: [{ sourceName: 'Ali Elkhattabi' }],
    })
  })
})
