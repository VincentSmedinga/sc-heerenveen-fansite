import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matches, matchPlayerRatings, persons, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { outOfFormSeasons, readAppreciation } from './player-appreciation'

let database: TestDatabase
let clubId: number

beforeAll(async () => {
  database = await createTestDatabase()
  const [club] = await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' })

  clubId = club.insertId
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(matchPlayerRatings)
  await database.db.delete(matches)
  await database.db.delete(players)
  await database.db.delete(persons)
})

const now = new Date('2026-12-29T12:00:00Z')

async function addPlayer(name: string) {
  const [person] = await database.db.insert(persons).values({ familyName: name, name, slug: name.toLowerCase() })
  const [player] = await database.db
    .insert(players)
    .values({ personId: person.insertId, searchTerm: name, season: '2003/04', sourceName: name })

  return { personId: person.insertId, playerId: player.insertId }
}

let day = 0

async function addMatch() {
  day += 1
  const [match] = await database.db.insert(matches).values({
    clubId,
    competition: 'Eredivisie',
    dataSource: 'oude-fansite',
    goalsAgainst: 1,
    goalsFor: 2,
    home: false,
    matchDate: new Date(Date.UTC(2003, 7, day)).toISOString().slice(0, 10),
    opponent: 'FC Twente',
    round: `Speelronde ${day}`,
    season: '2003/04',
    status: 'played',
  })

  return match.insertId
}

const rate = (matchId: number, playerId: number, average: string, source: 'fans' | 'oude-fansite' = 'oude-fansite') =>
  database.db.insert(matchPlayerRatings).values({ average, matchId, playerId, ratingCount: 10, source, spread: '1.00' })

/** Two players: the first gets `own` in each of `count` matches, the other 7,00. */
async function season(count: number, own: (index: number) => string, source?: 'fans') {
  const jan = await addPlayer('Jan')
  const piet = await addPlayer('Piet')

  for (let index = 0; index < count; index += 1) {
    const matchId = await addMatch()

    await rate(matchId, jan.playerId, own(index), source)
    await rate(matchId, piet.playerId, '7.00', source)
  }

  return jan
}

describe('the threshold of the appreciation', () => {
  it('has one for a player with ten rated matches who never won a season', async () => {
    const { personId } = await season(10, (index) => (index === 3 ? '8.00' : '5.00'))
    const found = await readAppreciation(database.db, personId, now)

    expect(found?.yearWinner).toEqual([])
    // His best match is the one he won, so it stands apart and not in the list too.
    expect(found?.best).toMatchObject({ away: 'sc Heerenveen', home: 'FC Twente', score: '1–2' })
    expect(found?.matches).toEqual([])
    // No grade and no number of ratings goes to the writer.
    expect(JSON.stringify(found)).not.toMatch(/average|count|grade/iu)
  })

  it('has none for a player with nine rated matches who never won a season', async () => {
    const { personId } = await season(9, () => '5.00')

    await expect(readAppreciation(database.db, personId, now)).resolves.toBeUndefined()
  })

  it('has one for an Útblinker of the year with fewer matches', async () => {
    const { personId } = await season(3, () => '8.00')
    const found = await readAppreciation(database.db, personId, now)

    expect(found?.yearWinner).toEqual(['2003/04'])
    // The other two matches he won, without the best one.
    expect(found?.matches).toHaveLength(2)
  })

  it('counts no grade of the supporters of now', async () => {
    const { personId } = await season(10, () => '8.00', 'fans')

    await expect(readAppreciation(database.db, personId, now)).resolves.toBeUndefined()
  })
})

describe('a season out of form', () => {
  const place = (season: string, average: number, rank: number) => ({ average, place: rank, players: 9, season })

  it('lies 0,3 under his own mean and in the bottom third of its season', () => {
    // The mean is 6,6: 6,3 is just 0,3 under it, and place 7 of 9 is in the bottom third.
    expect(outOfFormSeasons([place('2001/02', 6.9, 2), place('2002/03', 6.3, 7)])).toEqual(['2002/03'])
  })

  it('takes the last whole third of a ranking that does not split in three', () => {
    const of25 = (season: string, average: number, rank: number) => ({ average, place: rank, players: 25, season })

    expect(outOfFormSeasons([of25('2001/02', 7, 1), of25('2002/03', 6, 17)])).toEqual([])
    expect(outOfFormSeasons([of25('2001/02', 7, 1), of25('2002/03', 6, 18)])).toEqual(['2002/03'])
  })

  it('is none for a smaller drop, or above the bottom third', () => {
    expect(outOfFormSeasons([place('2001/02', 6.8, 2), place('2002/03', 6.3, 7)])).toEqual([])
    expect(outOfFormSeasons([place('2001/02', 6.9, 2), place('2002/03', 6.3, 6)])).toEqual([])
    expect(outOfFormSeasons([place('2001/02', 6.3, 9)])).toEqual([])
  })
})
