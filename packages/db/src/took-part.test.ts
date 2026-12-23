import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { findPlayerBySlug, playerSlugs, searchPlayers } from './person-slugs.ts'
import {
  listPersonSeasons,
  listSeasonNumbers,
  listSeasonPlayers,
  listSeasonPlayerStats,
  listSquadPeople,
} from './queries.ts'
import { persons, personSlugs, players, playerSeasonStats, squadCompleteness } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

// What visitors read of a season in which a player did not take part (issue 2412): nothing.

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.pool.query('DELETE FROM squad_completeness')
})

const person = async (name: string, slug: string) => {
  const [{ insertId }] = await database.db.insert(persons).values({ familyName: name, name, slug })

  await database.db.insert(personSlugs).values({ personId: insertId, slug })

  return insertId
}

const add = async (season: string, name: string, personId: number, inSquad = true) =>
  (await database.db.insert(players).values({ inSquad, personId, searchTerm: name, season, sourceName: name }))[0]
    .insertId

const played = async (playerId: number, season: string, appearances: number) => {
  await database.db
    .insert(playerSeasonStats)
    .values({ appearances, assists: 0, competition: 'Eredivisie', goals: 0, playerId, season })
}

const names = async (season: string) => (await listSeasonPlayers(database.db, season)).map((row) => row.name)

describe('a season in which a player did not take part', () => {
  it('is not on the page of the season, in its figures or in the seasons of the person', async () => {
    const loaned = await person('Lars Leen', 'lars-leen')
    const row = await add('2004/05', 'Lars Leen', loaned, false)

    await played(row, '2004/05', 0)

    expect(await names('2004/05')).toEqual([])
    expect(await listSeasonPlayerStats(database.db, '2004/05')).toEqual([])
    expect(await listPersonSeasons(database.db)).toEqual([])
    expect(await listSquadPeople(database.db)).toEqual([])
  })

  it('leaves a person without another season no page, address or search result', async () => {
    const loaned = await person('Lars Leen', 'lars-leen')

    await add('2004/05', 'Lars Leen', loaned, false)

    expect(await findPlayerBySlug(database.db, 'lars-leen')).toBeUndefined()
    expect(await playerSlugs(database.db)).toEqual([])
    expect(await searchPlayers(database.db, { words: ['leen'] })).toEqual({ players: [], total: 0 })
  })

  it('keeps the page of a person with another season, without this one', async () => {
    const loaned = await person('Lars Leen', 'lars-leen')

    await add('2004/05', 'Lars Leen', loaned, false)
    await add('2005/06', 'Lars Leen', loaned)

    expect(await findPlayerBySlug(database.db, 'lars-leen')).toMatchObject({ slug: 'lars-leen' })
    expect(await playerSlugs(database.db)).toEqual(['lars-leen'])
    expect((await searchPlayers(database.db, { words: ['leen'] })).players).toMatchObject([{ seasons: ['2005/06'] }])
    expect(await listPersonSeasons(database.db)).toMatchObject([{ season: '2005/06' }])
  })

  it('does not count in the how-manyth season', async () => {
    const loaned = await person('Lars Leen', 'lars-leen')

    await database.db.insert(squadCompleteness).values(
      ['2002/03', '2003/04', '2004/05', '2005/06'].map((season) => ({
        bestSource: 'selectie' as const,
        calculatedAt: new Date('2026-12-23T00:00:00Z'),
        checks: [],
        level: 'compleet' as const,
        playerCount: 1,
        probability: 100,
        season,
      })),
    )
    await add('2003/04', 'Lars Leen', loaned)
    await add('2004/05', 'Lars Leen', loaned, false)
    await add('2005/06', 'Lars Leen', loaned)

    expect(await listSeasonNumbers(database.db, '2005/06')).toEqual(new Map([['Lars Leen', 2]]))
  })

  it('stays for a player who left and played, and comes back once he is back in the squad', async () => {
    const left = await person('Wim Weg', 'wim-weg')
    const loaned = await person('Lars Leen', 'lars-leen')

    await played(await add('2004/05', 'Wim Weg', left, false), '2004/05', 3)
    const row = await add('2004/05', 'Lars Leen', loaned, false)

    expect(await names('2004/05')).toEqual(['Wim Weg'])

    await database.db.update(players).set({ inSquad: true }).where(eq(players.id, row))

    expect(await names('2004/05')).toEqual(['Lars Leen', 'Wim Weg'])
    expect(await findPlayerBySlug(database.db, 'lars-leen')).toMatchObject({ slug: 'lars-leen' })
  })
})
