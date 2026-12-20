import type { TestDatabase } from '@fansite/db/test-database'

import { linkMatchToReferee } from '@fansite/db/referees'
import { adminUsers, auditLog, clubs, matches, referees, refereeSpellings } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createAccount } from './accounts'
import {
  findAdminReferee,
  listAdminReferees,
  mergeReferees,
  saveReferee,
  searchReferees,
  validateReferee,
} from './referees'

let database: TestDatabase
let userId: number
let clubId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM clubs')
  await database.pool.query('DELETE FROM referees')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  const [club] = await database.db.insert(clubs).values({ name: 'Verzonnen', slug: 'verzonnen' }).$returningId()

  clubId = club?.id ?? 0
})

/** A match with this text of the source as its referee, linked as the importer does. */
async function addMatch(referee: string, day: string) {
  const [match] = await database.db
    .insert(matches)
    .values({
      clubId,
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date(`${day}T18:45:00Z`),
      matchDate: day,
      opponent: 'Verzonnen',
      referee,
      round: day,
      season: '2024/25',
      status: 'played',
    })
    .$returningId()
  const id = match?.id ?? 0

  return { id, refereeId: (await linkMatchToReferee(database.db, id)) ?? 0 }
}

const row = async (id: number) => (await database.db.select().from(referees).where(eq(referees.id, id)))[0]
const log = () => database.db.select().from(auditLog)
const values = { achternaam: 'Voorbeeld', land: 'NL', tussenvoegsel: 'van der', voornaam: 'Jan' }

describe('the list of the referees', () => {
  it('is in the order of the family names, with the matches, and can be searched without accents', async () => {
    await addMatch('Piet Zandman', '2024-09-01')
    await addMatch('Rénée van Dongen', '2024-09-08')
    await addMatch('Rénée van Dongen', '2024-09-15')

    const found = await listAdminReferees(database.db)

    expect(found.map(({ matches: n, name }) => [name, n])).toEqual([
      ['Rénée van Dongen', 2],
      ['Piet Zandman', 1],
    ])
    expect(searchReferees(found, 'renee').map(({ name }) => name)).toEqual(['Rénée van Dongen'])
  })
})

describe('the check of the form', () => {
  it('asks a family name, a known country and no brackets', () => {
    expect(validateReferee(values)).toEqual({})
    expect(Object.keys(validateReferee({ ...values, achternaam: '' }))).toEqual(['achternaam'])
    expect(Object.keys(validateReferee({ ...values, land: 'XX' }))).toEqual(['land'])
    expect(Object.keys(validateReferee({ ...values, voornaam: 'Jan (Sch)' }))).toEqual(['voornaam'])
    expect(Object.keys(validateReferee({ ...values, achternaam: 'a'.repeat(99) }))).toEqual(['achternaam'])
  })
})

describe('changing a referee', () => {
  it('saves the name and the country, keeps the old spelling and writes the log', async () => {
    const { refereeId } = await addMatch('J. Voorbeeld', '2024-09-01')

    expect(await saveReferee(database.db, userId, refereeId, values)).toEqual({ status: 'done' })
    expect(await row(refereeId)).toMatchObject({
      country: 'NL',
      familyName: 'Voorbeeld',
      familyNamePrefix: 'van der',
      givenName: 'Jan',
    })
    expect((await findAdminReferee(database.db, refereeId))?.spellings).toEqual([
      'J. Voorbeeld',
      'Jan van der Voorbeeld',
    ])
    expect((await log())[0]).toMatchObject({
      action: 'referee.edit',
      detail: 'scheidsrechter J. Voorbeeld (geen land) → Jan van der Voorbeeld (Nederland)',
      itemId: refereeId,
      userId,
    })
    // An import with either spelling still finds him.
    expect((await addMatch('J. Voorbeeld', '2024-09-08')).refereeId).toBe(refereeId)
    expect((await addMatch('Jan van der Voorbeeld', '2024-09-15')).refereeId).toBe(refereeId)
  })

  it('writes nothing when nothing changes, and refuses the name of another referee', async () => {
    const { refereeId } = await addMatch('Jan Voorbeeld', '2024-09-01')
    const other = await addMatch('Karin Proefstad', '2024-09-08')
    const same = { achternaam: 'Voorbeeld', land: '', tussenvoegsel: '', voornaam: 'Jan' }

    expect(await saveReferee(database.db, userId, refereeId, same)).toEqual({ status: 'unchanged' })
    expect(await saveReferee(database.db, userId, other.refereeId, same)).toEqual({
      other: 'Jan Voorbeeld',
      status: 'taken',
    })
    expect(await saveReferee(database.db, userId, 999_999, same)).toEqual({ status: 'missing' })
    expect(await log()).toEqual([])
  })
})

describe('merging two referees', () => {
  it('moves the matches and the spellings, keeps the country and serves a later import', async () => {
    const kept = await addMatch('Jan Voorbeeld', '2024-09-01')
    const other = await addMatch('J. Voorbeeld (Sch)', '2024-09-08')

    expect(await mergeReferees(database.db, userId, { keptId: kept.refereeId, otherId: other.refereeId })).toEqual({
      status: 'done',
    })

    expect(await row(other.refereeId)).toBeUndefined()
    expect(await row(kept.refereeId)).toMatchObject({ country: 'GB-SCT' })
    expect(await findAdminReferee(database.db, kept.refereeId)).toMatchObject({
      matches: 2,
      spellings: ['J. Voorbeeld', 'Jan Voorbeeld'],
    })
    expect(await database.db.select().from(refereeSpellings)).toHaveLength(2)
    expect((await log())[0]).toMatchObject({ action: 'referee.merge', itemId: kept.refereeId, userId })
    expect((await addMatch('J. Voorbeeld', '2024-09-15')).refereeId).toBe(kept.refereeId)
    expect(await database.db.select().from(referees)).toHaveLength(1)
  })

  it('keeps the country of the one that stays, and refuses one referee twice or a missing one', async () => {
    const kept = await addMatch('Jan Voorbeeld (Eng)', '2024-09-01')
    const other = await addMatch('J. Voorbeeld (Sch)', '2024-09-08')
    const ids = { keptId: kept.refereeId, otherId: other.refereeId }

    expect(await mergeReferees(database.db, userId, { ...ids, otherId: ids.keptId })).toEqual({ status: 'same' })
    expect(await mergeReferees(database.db, userId, { ...ids, otherId: 999_999 })).toEqual({ status: 'missing' })
    await mergeReferees(database.db, userId, ids)
    expect(await row(ids.keptId)).toMatchObject({ country: 'GB-ENG' })
  })
})
