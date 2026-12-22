import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { impossibleAge, listImpossibleAges } from './impossible-ages.ts'
import { saveOpponentChoice, saveScorerChoice } from './opponent-choices.ts'
import { linkOpponentPersons } from './opponent-persons.ts'
import {
  adminUsers,
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  persons,
  players,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const day = '2026-10-24'

let database: TestDatabase
let clubId: number
let matchId: number
let userId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const addMatch = async (matchDate: string) => {
  const [match] = await database.db
    .insert(matches)
    .values({
      clubId,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 0,
      home: true,
      kickoffAt: new Date(`${matchDate}T18:45:00Z`),
      matchDate,
      opponent: 'N.E.C.',
      round: `Speelronde ${matchDate}`,
      season: '2026/27',
      status: 'played',
    })
    .$returningId()

  await database.db.insert(matchReports).values({ matchId: match?.id ?? 0, status: 'klaar' })

  return match?.id ?? 0
}

beforeEach(async () => {
  for (const table of [
    'opponent_person_choices',
    'opponent_scorer_choices',
    'club_squad_players',
    'match_goals',
    'match_appearances',
    'match_reports',
    'matches',
    'players',
    'persons',
    'clubs',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  const [club] = await database.db.insert(clubs).values({ name: 'N.E.C.', slug: 'nec' }).$returningId()

  clubId = club?.id ?? 0

  const [user] = await database.db
    .insert(adminUsers)
    .values({ email: 'sanne@example.org', role: 'editor' })
    .$returningId()

  userId = user?.id ?? 0
  matchId = await addMatch(day)
})

const addPerson = async (
  name: string,
  birthDate: null | string = null,
  birthDatePrecision: 'day' | 'month' | 'year' | null = birthDate === null ? null : 'day',
) => {
  const [added] = await database.db.insert(persons).values({ birthDate, birthDatePrecision, name }).$returningId()

  return added?.id ?? 0
}

const addRow = async (name: string, values: Partial<typeof matchAppearances.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: false, place: 1, sourceName: name, starter: true, ...values })
    .$returningId()

  return added?.id ?? 0
}

const personOf = async (id: number) =>
  (await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, id)))[0]?.personId

describe('impossibleAge (#2396)', () => {
  const born = (birthDate: null | string, birthDatePrecision: 'day' | 'month' | 'year' = 'day') => ({
    birthDate,
    birthDatePrecision,
  })

  it('allows 15 up to and including 40 on the day of the match', () => {
    expect(impossibleAge(born('2011-10-25'), day)).toBe(14)
    expect(impossibleAge(born('2011-10-24'), day)).toBeUndefined()
    expect(impossibleAge(born('1985-10-25'), day)).toBeUndefined()
    expect(impossibleAge(born('1985-10-24'), day)).toBe(41)
  })

  it('takes the most favourable day of a year or a month', () => {
    expect(impossibleAge(born('2011-01-01', 'year'), day)).toBeUndefined()
    expect(impossibleAge(born('2012-01-01', 'year'), day)).toBe(14)
    expect(impossibleAge(born('1985-01-01', 'year'), day)).toBeUndefined()
    expect(impossibleAge(born('1984-01-01', 'year'), day)).toBe(41)
    expect(impossibleAge(born('1985-10-01', 'month'), day)).toBeUndefined()
    expect(impossibleAge(born('1985-09-01', 'month'), day)).toBe(41)
  })

  it('says nothing without a birth date', () => {
    expect(impossibleAge({ birthDate: null, birthDatePrecision: null }, day)).toBeUndefined()
  })
})

describe('the rules of the import that link on name (#2396)', () => {
  it('leave a player of 41 or of 14 open, and count him', async () => {
    await addPerson('Jan Jansen', '1985-10-24')
    await addPerson('Piet Pietersen', '2011-10-25')
    await addPerson('Klaas de Oude Boer', '1980-01-01')

    const rows = [await addRow('Jan Jansen'), await addRow('Piet Pietersen'), await addRow('Klaas Boer')]

    expect(await linkOpponentPersons(database.db)).toMatchObject({ age: 3, middle: 0, name: 0 })
    expect(await Promise.all(rows.map(personOf))).toEqual([null, null, null])
  })

  it('link at 15, at 40 and without a birth date', async () => {
    const young = await addPerson('Jan Jansen', '2011-10-24')
    const old = await addPerson('Piet Pietersen', '1985-10-25')
    const unknown = await addPerson('Klaas Klaassen')
    const rows = [await addRow('Jan Jansen'), await addRow('Piet Pietersen'), await addRow('Klaas Klaassen')]

    expect(await linkOpponentPersons(database.db)).toMatchObject({ age: 0, name: 3 })
    expect(await Promise.all(rows.map(personOf))).toEqual([young, old, unknown])
  })

  it('does not choose between two profiles by age', async () => {
    await addPerson('Jan Jansen', '1970-01-01')
    await addPerson('Jan Jansen', '2000-01-01')

    const row = await addRow('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ age: 0, several: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('leave a link through the squad of the club and through a goal alone', async () => {
    const squad = await addPerson('Jan Jansen', '1970-01-01')
    const scorer = await addPerson('Piet Pietersen', '1970-01-01')

    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: squad, readAt: new Date(), sourceName: 'Jan Jansen' })

    const rows = [await addRow('Jan Jansen'), await addRow('Pietersen')]

    await database.db
      .insert(matchGoals)
      .values({ appearanceId: rows[1], matchId, ours: false, personId: scorer, sourceName: 'Pietersen' })

    expect(await linkOpponentPersons(database.db)).toMatchObject({ age: 0, goal: 1, squad: 1 })
    expect(await Promise.all(rows.map(personOf))).toEqual([squad, scorer])
  })
})

describe('listImpossibleAges (#2396)', () => {
  it('is empty when every age can be', async () => {
    const person = await addPerson('Jan Jansen', '2000-01-01')

    await addRow('Jan Jansen', { personId: person })

    expect(await listImpossibleAges(database.db)).toEqual([])
  })

  it('lists both sides, line-ups and goals, the newest match first, once for a person and match', async () => {
    const earlier = await addMatch('2026-09-12')
    const theirs = await addPerson('Jan Jansen', '1970-01-01')
    const ours = await addPerson('Piet Pietersen', '2016-01-01', 'year')
    const [player] = await database.db
      .insert(players)
      .values({
        personId: ours,
        searchTerm: 'pietersen',
        season: '2026/27',
        sourceName: 'Piet Pietersen',
      })
      .$returningId()
    const row = await addRow('Jan Jansen', { matchId: earlier, personId: theirs })

    await database.db.insert(matchGoals).values([
      { appearanceId: row, matchId: earlier, ours: false, personId: theirs, sourceName: 'Jansen' },
      { matchId, ours: false, personId: theirs, sourceName: 'Jansen' },
      { matchId, ours: true, playerId: player?.id, sourceName: 'Pietersen' },
    ])

    const before = await database.db.select().from(matchGoals)
    const found = await listImpossibleAges(database.db)

    expect(found.map(({ age, matchDate, name, target }) => ({ age, matchDate, name, side: target.side }))).toEqual([
      { age: 56, matchDate: day, name: 'Jan Jansen', side: 'goal' },
      { age: 10, matchDate: day, name: 'Piet Pietersen', side: 'ours' },
      { age: 56, matchDate: '2026-09-12', name: 'Jan Jansen', side: 'row' },
    ])
    expect(found[1]?.target).toEqual({ playerId: player?.id, side: 'ours' })
    expect(await database.db.select().from(matchGoals)).toEqual(before)
  })

  it('leaves out what an editor chose, for a row and for a scorer', async () => {
    const person = await addPerson('Jan Jansen', '1970-01-01')
    const other = await addMatch('2026-09-12')

    await addRow('Jan Jansen', { personId: person })
    await database.db.insert(matchGoals).values({ matchId: other, ours: false, personId: person, sourceName: 'Jansen' })

    expect(await listImpossibleAges(database.db)).toHaveLength(2)

    await saveOpponentChoice(database.db, { clubId, name: 'Jan Jansen', personId: person, userId })
    await saveScorerChoice(database.db, { matchId: other, name: 'Jansen', personId: person, userId })

    expect(await listImpossibleAges(database.db)).toEqual([])
  })
})
