import type { TestDatabase } from '@fansite/db/test-database'

import { saveOpponentChoice } from '@fansite/db/opponent-choices'
import { clubs, matchAppearances, matches, matchGoals, persons } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { type StorableReport, storeReport } from './store-match-report.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

describe('storing a report that changed (#2395)', () => {
  let matchId: number
  let clubId: number

  beforeEach(async () => {
    for (const table of ['opponent_person_choices', 'matches', 'persons', 'clubs']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }

    const [club] = await database.db.insert(clubs).values({ name: 'NEC', slug: 'nec' }).$returningId()
    clubId = club!.id
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        home: true,
        kickoffAt: new Date('2001-09-01T18:00:00Z'),
        matchDate: '2001-09-01',
        opponent: 'NEC',
        round: '1',
        season: '2001/02',
        status: 'played',
      })
      .$returningId()
    matchId = match!.id
  })

  async function person(name: string) {
    const [created] = await database.db.insert(persons).values({ name }).$returningId()

    return created!.id
  }

  type Player = [name: string, shirtNumber?: number]

  const report = (players: Player[]): StorableReport => ({
    appearances: players.map(([name, shirtNumber = null]) => ({
      name,
      ours: false,
      playerId: null,
      shirtNumber,
      starter: true,
    })),
    cards: [],
    formationOpponent: null,
    formationOurs: null,
    incidents: [],
    opponentComplete: false,
    substitutions: [],
  })

  const store = (players: Player[], exceptions?: { club: string; name: string }[]) =>
    storeReport(database.db, matchId, 'test', report(players), 'klaar', [], exceptions)

  const rows = async () =>
    (await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.place))).map((row) => [
      row.sourceName,
      row.personId,
    ])

  it('gives a goal with "Geen assist" no assist, and the next run changes nothing (#2300)', async () => {
    const [goal] = await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 10, noAssist: true, ours: false, sourceName: 'Piet Pietersen' })
      .$returningId()
    const storeWithAssist = () =>
      storeReport(database.db, matchId, 'test', report([['Piet Pietersen'], ['Klaas Klaassen']]), 'klaar', [
        { appearance: 0, assist: 1, goalId: goal!.id },
      ])

    expect((await storeWithAssist()).outcome).toBe('written')
    expect(await database.db.select().from(matchGoals)).toMatchObject([{ assistAppearanceId: null, noAssist: true }])
    expect((await storeWithAssist()).outcome).toBe('unchanged')
  })

  it('keeps the person of a player when a second person has the name', async () => {
    const first = await person('Piet Pietersen')

    await store([['Piet Pietersen'], ['Klaas Klaassen']])
    await person('Piet Pietersen')

    expect((await store([['Jan Janssen'], ['Piet Pietersen'], ['Kees Kees']])).outcome).toBe('written')
    expect(await rows()).toEqual([
      ['Jan Janssen', null],
      ['Piet Pietersen', first],
      ['Kees Kees', null],
    ])
  })

  it('does not swap two players with one name, by shirt number', async () => {
    const first = await person('Piet Pietersen')
    const second = await person('Piet Pietersen')

    await store([
      ['Piet Pietersen', 4],
      ['Piet Pietersen', 9],
    ])
    const stored = await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.place))

    await database.pool.query('UPDATE match_appearances SET person_id = ? WHERE id = ?', [first, stored[0]!.id])
    await database.pool.query('UPDATE match_appearances SET person_id = ? WHERE id = ?', [second, stored[1]!.id])
    await store([
      ['Piet Pietersen', 9],
      ['Piet Pietersen', 4],
    ])

    expect(await rows()).toEqual([
      ['Piet Pietersen', second],
      ['Piet Pietersen', first],
    ])
  })

  it('does not swap two players with one name without shirt numbers, by their order', async () => {
    const first = await person('Piet Pietersen')

    await store([['Piet Pietersen']])
    const second = await person('Piet Pietersen')

    await store([['Piet Pietersen'], ['Piet Pietersen']])
    await database.pool.query('UPDATE match_appearances SET person_id = ? WHERE place = 2', [second])
    await store([['Piet Pietersen'], ['Piet Pietersen'], ['Klaas Klaassen']])

    expect(await rows()).toEqual([
      ['Piet Pietersen', first],
      ['Piet Pietersen', second],
      ['Klaas Klaassen', null],
    ])
  })

  it('lets a choice of an editor go before the person the player had', async () => {
    const before = await person('Piet Pietersen')
    const chosen = await person('Iemand Anders')

    await store([['Piet Pietersen']])
    expect(await rows()).toEqual([['Piet Pietersen', before]])
    await saveOpponentChoice(database.db, { clubId, name: 'Piet Pietersen', personId: chosen, userId: null })
    await store([['Piet Pietersen'], ['Klaas Klaassen']])

    expect((await rows())[0]).toEqual(['Piet Pietersen', chosen])
  })

  it('does not keep the person of a pair of name and club on the list of exceptions', async () => {
    await person('Piet Pietersen')
    await store([['Piet Pietersen']])

    await store([['Piet Pietersen'], ['Klaas Klaassen']], [{ club: 'NEC', name: 'Piet Pietersen' }])

    expect((await rows())[0]).toEqual(['Piet Pietersen', null])
  })
})
