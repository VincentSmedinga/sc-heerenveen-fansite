import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { listOldAcquaintanceRows } from './old-acquaintances.ts'
import { clubs, clubSquadPlayers, persons, players, playerSeasonStats } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

// The players of the squad of an opponent who were with us before (#2586). The people are made
// up.
let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM club_squad_players')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.pool.query('DELETE FROM clubs')
})

afterAll(async () => {
  await database?.drop()
})

const readAt = new Date('2026-12-20T10:00:00Z')

const addClub = async (slug: string) => {
  const [club] = await database.db
    .insert(clubs)
    .values({ name: slug, slug, wikipediaPage: `${slug} (voetbalclub)` })
    .$returningId()

  return club?.id ?? 0
}

const addPerson = async (name: string) => {
  const [person] = await database.db.insert(persons).values({ name }).$returningId()

  return person?.id ?? 0
}

const addSeason = async (personId: null | number, season: string, { inSquad = true, name = 'Speler' } = {}) => {
  const [row] = await database.db
    .insert(players)
    .values({ inSquad, personId, searchTerm: name, season, source: 'selectie', sourceName: `${name} ${personId}` })
    .$returningId()

  return row?.id ?? 0
}

const inClub = (clubId: number, personId: null | number, sourceName: string) =>
  database.db.insert(clubSquadPlayers).values({ clubId, personId, readAt, sourceName })

const found = async (slug = 'testdorp') =>
  (await listOldAcquaintanceRows(database.db, slug, '2026/27')).map(({ person, season }) => [person.id, season])

describe('listOldAcquaintanceRows', () => {
  it('gives nothing for a squad without anyone who was with us', async () => {
    const club = await addClub('testdorp')

    await inClub(club, await addPerson('Piet Nieuw'), 'Piet Nieuw')

    expect(await found()).toEqual([])
  })

  it('gives each season of each of them, with the article of the club and the time of reading', async () => {
    const club = await addClub('testdorp')
    const first = await addPerson('Jan Oud')
    const second = await addPerson('Kees Vroeger')

    await inClub(club, first, 'J. Oud')
    await inClub(club, second, 'Kees Vroeger')
    await addSeason(first, '2017/18')
    await addSeason(first, '2018/19')
    await addSeason(second, '2025/26', { inSquad: false, name: 'Kees' })
    const row = await addSeason(second, '2024/25', { inSquad: false })
    await database.db.insert(playerSeasonStats).values({
      appearances: 3,
      assists: 0,
      competition: 'Eredivisie',
      goals: 0,
      playerId: row,
      season: '2024/25',
    })

    const rows = await listOldAcquaintanceRows(database.db, 'testdorp', '2026/27')

    // `2025/26` holds nothing of the second: he was only on a list of transfers then.
    expect(await found()).toEqual([
      [first, '2018/19'],
      [first, '2017/18'],
      [second, '2024/25'],
    ])
    expect(rows[0]).toMatchObject({ clubPage: 'testdorp (voetbalclub)', readAt })
  })

  it('leaves out who is in our squad now, and keeps who left us this season after he played', async () => {
    const club = await addClub('testdorp')
    const ours = await addPerson('Nu Hier')
    const left = await addPerson('Net Weg')

    await inClub(club, ours, 'Nu Hier')
    await inClub(club, left, 'Net Weg')
    await addSeason(ours, '2025/26')
    await addSeason(ours, '2026/27')
    const row = await addSeason(left, '2026/27', { inSquad: false })
    await database.db.insert(playerSeasonStats).values({
      appearances: 1,
      assists: 0,
      competition: 'Eredivisie',
      goals: 0,
      playerId: row,
      season: '2026/27',
    })

    expect(await found()).toEqual([[left, '2026/27']])
  })

  it('goes by the person only, never by the name, and by the club of the address', async () => {
    const club = await addClub('testdorp')
    const other = await addClub('elders')
    const namesake = await addPerson('Jan Zelfde')
    const elsewhere = await addPerson('Els Elders')

    await inClub(club, null, 'Jan Zelfde')
    await inClub(other, elsewhere, 'Els Elders')
    await addSeason(namesake, '2020/21')
    await addSeason(elsewhere, '2020/21')

    expect(await found()).toEqual([])
  })

  it('leaves out a season after the one asked for', async () => {
    const club = await addClub('testdorp')
    const person = await addPerson('Later Komt')

    await inClub(club, person, 'Later Komt')
    await addSeason(person, '2027/28')

    expect(await found()).toEqual([])
  })
})
