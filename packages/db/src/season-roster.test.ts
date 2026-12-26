import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { listSeasonRoster } from './queries.ts'
import { clubs, matchAppearances, matches, matchGoals, matchReports, persons, players } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

// Who we know a goal of in a season, for the sentence with those who did not play (#2606).

let database: TestDatabase
let clubId: number

const season = '2006/07'

const add = async (name: string, inSquad = true) => {
  const [{ insertId: personId }] = await database.db.insert(persons).values({ familyName: name, name, slug: name })
  const [{ insertId: id }] = await database.db
    .insert(players)
    .values({ inSquad, personId, searchTerm: name, season, sourceName: name })

  return { id, personId }
}

const match = async (competition: 'Eredivisie' | 'KNVB Beker', day: number, matchSeason = season) =>
  (
    await database.db.insert(matches).values({
      clubId,
      competition,
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date(`2006-09-${String(day).padStart(2, '0')}T12:30:00Z`),
      matchDate: `2006-09-${String(day).padStart(2, '0')}`,
      opponent: `Club ${day}`,
      round: `Speelronde ${day}`,
      season: matchSeason,
      status: 'played',
    })
  )[0].insertId

beforeAll(async () => {
  database = await createTestDatabase()
  clubId = (await database.db.insert(clubs).values({ name: 'Club', slug: 'club' }))[0].insertId

  const byPlayer = await add('Byplayer')
  const byPerson = await add('Byperson')
  const byAppearance = await add('Byappearance')
  const cupOnly = await add('Cuponly')
  const ownGoal = await add('Owngoal')
  const lastSeason = await add('Lastseason')
  await add('Without')
  await add('Gone', false)

  const league = await match('Eredivisie', 1)
  const cup = await match('KNVB Beker', 2)
  await database.db.insert(matchReports).values({ matchId: league, status: 'bezig' })
  const [{ insertId: appearanceId }] = await database.db.insert(matchAppearances).values({
    matchId: league,
    ours: true,
    place: 1,
    playerId: byAppearance.id,
    sourceName: 'Byappearance',
    starter: true,
  })
  const goal = { matchId: league, ours: true, sourceName: 'x' }

  await database.db.insert(matchGoals).values([
    { ...goal, playerId: byPlayer.id },
    { ...goal, personId: byPerson.personId },
    { ...goal, appearanceId },
    { ...goal, matchId: cup, playerId: cupOnly.id },
    { ...goal, ownGoal: true, playerId: ownGoal.id },
    { ...goal, matchId: await match('Eredivisie', 3, '2005/06'), playerId: lastSeason.id },
  ])
})

afterAll(async () => {
  await database?.drop()
})

const scorers = async (competitions?: ('Eredivisie' | 'KNVB Beker')[]) =>
  (await listSeasonRoster(database.db, season, competitions))
    .filter((row) => row.scored)
    .map((row) => row.name)
    .sort()

describe('listSeasonRoster', () => {
  it('knows a goal by the row of the player, the person or the line-up, also without a report', async () => {
    expect(await scorers()).toEqual(['Byappearance', 'Byperson', 'Byplayer', 'Cuponly'])
  })

  it('counts only the goals of the competitions it is asked for', async () => {
    expect(await scorers(['Eredivisie'])).toEqual(['Byappearance', 'Byperson', 'Byplayer'])
    expect(await scorers(['KNVB Beker'])).toEqual(['Cuponly'])
  })

  it('gives every row of the season and says who took part', async () => {
    const rows = await listSeasonRoster(database.db, season)

    expect(rows).toHaveLength(8)
    expect(rows.filter((row) => !row.tookPart).map((row) => row.name)).toEqual(['Gone'])
  })
})
