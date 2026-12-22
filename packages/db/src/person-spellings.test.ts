import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { saveOpponentChoice } from './opponent-choices.ts'
import { linkOpponentPersons } from './opponent-persons.ts'
import { mergeChosenPersons } from './person-merge.ts'
import {
  addPersonSpelling,
  readPersonSpellings,
  readSpelledPersons,
  refuseSpelling,
  removePersonSpelling,
  rowOfSpelling,
} from './person-spellings.ts'
import {
  adminUsers,
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matches,
  matchReports,
  persons,
  personSpellings,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase
let clubId: number
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of [
    'audit_log',
    'opponent_person_choices',
    'club_squad_players',
    'match_appearances',
    'match_reports',
    'matches',
    'persons',
    'clubs',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  const [club] = await database.db.insert(clubs).values({ name: 'Ander FC', slug: 'ander-fc' }).$returningId()

  clubId = club?.id ?? 0

  const [match] = await database.db
    .insert(matches)
    .values({
      clubId,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date('2026-10-24T18:45:00Z'),
      matchDate: '2026-10-24',
      opponent: 'Ander FC',
      round: 'Speelronde 10',
      season: '2026/27',
      status: 'played',
    })
    .$returningId()

  matchId = match?.id ?? 0
  await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
})

const addPerson = async (name: string, values: Partial<typeof persons.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(persons)
    .values({ name, ...values })
    .$returningId()

  return added?.id ?? 0
}

const addSpelling = async (id: number, name: string, spelling: string) =>
  addPersonSpelling(database.db, { id, name }, spelling)

const addRow = async (name: string) => {
  const [added] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: false, place: 1, sourceName: name, starter: true })
    .$returningId()

  return added?.id ?? 0
}

const personOf = async (id: number) =>
  (await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, id)))[0]?.personId

describe('the spellings of a person (#2398)', () => {
  it('refuses what is no full name, the name itself and a spelling twice', async () => {
    expect(refuseSpelling(' - ', 'Jan Jansen')).toBe('empty')
    expect(refuseSpelling('Jansen', 'Jan Jansen')).toBe('short')
    expect(refuseSpelling('a'.repeat(101), 'Jan Jansen')).toBe('long')
    expect(refuseSpelling('JAN jansén', 'Jan Jansen')).toBe('name')
    expect(refuseSpelling('Marcelinho', 'Marcelo')).toBeNull()

    const id = await addPerson('Jan Jansen')

    expect(await addSpelling(id, 'Jan Jansen', 'Jan  Janssen')).toBe('done')
    expect(await addSpelling(id, 'Jan Jansen', 'jan janssen')).toBe('twice')
    expect(await readPersonSpellings(database.db, id)).toEqual([
      { key: 'jan janssen', name: 'Jan Janssen', others: [] },
    ])
  })

  it('keeps a spelling that is taken away out of use, and takes it back', async () => {
    const id = await addPerson('Jan Jansen')

    await addSpelling(id, 'Jan Jansen', 'Jan Janssen')

    expect(await removePersonSpelling(database.db, id, 'jan janssen', new Date())).toBe('Jan Janssen')
    expect(await removePersonSpelling(database.db, id, 'jan janssen', new Date())).toBeUndefined()
    expect(await readPersonSpellings(database.db, id)).toEqual([])
    expect((await readSpelledPersons(database.db)).size).toBe(0)
    expect(await addSpelling(id, 'Jan Jansen', 'Jan Janssen')).toBe('done')
  })

  it('names the other persons who go by a spelling, by name or by a spelling', async () => {
    const id = await addPerson('Jan Jansen')
    const named = await addPerson('Jan Janssen')
    const spelled = await addPerson('Johan Jansen')

    await addSpelling(id, 'Jan Jansen', 'Jan Janssen')
    await addSpelling(spelled, 'Johan Jansen', 'Jan Janssen')

    const [spelling] = await readPersonSpellings(database.db, id)

    expect(spelling?.others.map((other) => other.id).sort()).toEqual([named, spelled].sort())
  })

  it('links a player of the opponent with a spelling, at any club', async () => {
    const id = await addPerson('Jan Jansen')

    await addSpelling(id, 'Jan Jansen', 'Jantje Janssen')

    const row = await addRow('jantje JANSSEN')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 1 })
    expect(await personOf(row)).toBe(id)
  })

  it('links neither of two persons who fit, by name or by spelling', async () => {
    const id = await addPerson('Jan Jansen')

    await addPerson('Jan Janssen')
    await addSpelling(id, 'Jan Jansen', 'Jan Janssen')

    const row = await addRow('Jan Janssen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, several: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('lets the squad of the club and the choice of an editor go before a spelling', async () => {
    const inSquad = await addPerson('Jan Jansen')
    const other = await addPerson('Johan Jansen')

    await addSpelling(inSquad, 'Jan Jansen', 'Jan Janssen')
    await addSpelling(other, 'Johan Jansen', 'Jan Janssen')
    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: inSquad, readAt: new Date(), sourceName: 'Jan Jansen' })

    const row = await addRow('Jan Janssen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ squad: 1 })
    expect(await personOf(row)).toBe(inSquad)

    const [admin] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.com', name: 'Redactie', role: 'editor' })
      .$returningId()

    await saveOpponentChoice(database.db, {
      clubId,
      name: 'Jan Janssen',
      personId: other,
      userId: admin?.id ?? 0,
    })
    await database.db.update(matchAppearances).set({ personId: null })
    await linkOpponentPersons(database.db)

    expect(await personOf(row)).toBe(other)
  })

  it('leaves a link that there is, also when the spelling goes', async () => {
    const id = await addPerson('Jan Jansen')

    await addSpelling(id, 'Jan Jansen', 'Jan Janssen')

    const row = await addRow('Jan Janssen')

    await linkOpponentPersons(database.db)
    await removePersonSpelling(database.db, id, 'jan janssen', new Date())
    await linkOpponentPersons(database.db)

    expect(await personOf(row)).toBe(id)
  })

  it('makes no link on a spelling at an age that cannot be', async () => {
    const id = await addPerson('Jan Jansen', { birthDate: '1960-01-01', birthDatePrecision: 'day' })

    await addSpelling(id, 'Jan Jansen', 'Jan Janssen')

    const row = await addRow('Jan Janssen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ age: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('takes the spellings and the name of a person who is merged away', async () => {
    const kept = await addPerson('Jan Jansen')
    const gone = await addPerson('Johan Janssen')

    await addSpelling(gone, 'Johan Janssen', 'Jantje Jansen')
    const [{ insertId: admin }] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.com', name: 'Redactie', role: 'editor' })
    await mergeChosenPersons(database.db, {
      describe: () => 'Samengevoegd',
      keptId: kept,
      otherId: gone,
      userId: admin,
    })

    expect((await readPersonSpellings(database.db, kept)).map((spelling) => spelling.name)).toEqual([
      'Jantje Jansen',
      'Johan Janssen',
    ])
    expect(await database.db.select().from(personSpellings).where(eq(personSpellings.personId, gone))).toEqual([])
  })

  it('finds the one row of a squad of the person of a spelling', () => {
    const rows = [{ id: 1, personId: 7 }]
    const spelled = new Map([['jan janssen', new Set([7])]])

    expect(rowOfSpelling(rows, spelled, 'Jan Janssen')).toEqual(rows[0])
    expect(rowOfSpelling(rows, spelled, 'Jan Janssen', 8)).toBeUndefined()
    expect(rowOfSpelling(rows, new Map([['jan janssen', new Set([7, 8])]]), 'Jan Janssen')).toBeUndefined()
    expect(rowOfSpelling([...rows, { id: 2, personId: 7 }], spelled, 'Jan Janssen')).toBeUndefined()
  })
})
