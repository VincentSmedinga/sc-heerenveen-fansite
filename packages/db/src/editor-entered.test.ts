import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewMatchWithoutClub } from './clubs.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import { listScheduledMatches } from './match-records.ts'
import {
  hasEditedMatches,
  listAllMatches,
  listAllMatchGoals,
  listClubMatches,
  listMatchSources,
  listSeasonMatches,
} from './queries.ts'
import { adminUsers, isOldMatch, matchEdits, matches, matchRecords } from './schema.ts'
import { madeUpMatches } from './seed.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(matches)
  await database.db.delete(adminUsers)
})

const [made] = madeUpMatches(new Date('2026-09-01T12:00:00Z'))

/** One made-up match, stored with the given fields, and its id and club. */
async function store(fields: Partial<NewMatchWithoutClub> = {}) {
  const [row] = await withClubs(database.db, [{ ...made!, ...fields }])
  const [{ id } = { id: 0 }] = await database.db.insert(matches).values(row!).$returningId()

  return { clubId: row!.clubId, id }
}

const editor = async () => {
  const [{ id } = { id: 0 }] = await database.db
    .insert(adminUsers)
    .values({ email: 'beheer@example.test', role: 'editor' })
    .$returningId()

  return id
}

/** What each of the lists with a credit says of the only match. */
async function entered(clubId: number) {
  const [season] = await listSeasonMatches(database.db, made!.season)
  const [club] = await listClubMatches(database.db, clubId)
  const [all] = await listAllMatches(database.db)
  const [sources] = await listMatchSources(database.db)

  return [
    season?.editorEntered,
    club?.editorEntered,
    all?.editorEntered,
    sources?.editorEntered,
    await hasEditedMatches(database.db),
  ]
}

const yes = [true, true, true, true, true]
const no = [false, false, false, false, false]

describe('editorEntered', () => {
  it('is false for a match no editor has touched', async () => {
    const { clubId, id } = await store()

    await database.db.insert(matchRecords).values({ matchId: id, status: 'klaar' })

    expect(await entered(clubId)).toEqual(no)
  })

  it.each([
    ['a match the editors added', { dataSource: 'redactie', sourceLine: 'Krant, 1 mei 2009' }],
    ['a half-time score they typed', { halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' }],
    ['what they entered before the centenary book', { dataSource: 'jubileumboek', previousSources: ['redactie'] }],
  ] as const)('is true for %s', async (_, fields) => {
    const { clubId } = await store(fields as Partial<NewMatchWithoutClub>)

    expect(await entered(clubId)).toEqual(yes)
  })

  it('is true for a part they filled in', async () => {
    const { clubId, id } = await store()

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-09-01T12:00:00Z'),
      editedBy: await editor(),
      factsEdited: true,
      matchId: id,
    })

    expect(await entered(clubId)).toEqual(yes)
  })

  it('is true for a record they saved', async () => {
    const { clubId, id } = await store()

    await database.db.insert(matchRecords).values({ matchId: id, savedBy: await editor(), status: 'klaar' })

    expect(await entered(clubId)).toEqual(yes)
  })

  it('counts for the match it is of and not for another', async () => {
    const { clubId } = await store()

    await store({ dataSource: 'redactie', matchDate: '2026-12-13', round: 'Speelronde 9', sourceLine: 'Krant' })

    const list = await listClubMatches(database.db, clubId)

    expect(Object.fromEntries(list.map((match) => [match.round, match.editorEntered]))).toEqual({
      [made!.round]: false,
      'Speelronde 9': true,
    })
  })

  it('comes with the matches that have a page of their own', async () => {
    await store({
      afterNinetyAgainst: null,
      afterNinetyFor: null,
      extraTime: false,
      goalsAgainst: null,
      goalsFor: null,
      previousSources: ['redactie'],
      status: 'scheduled',
    })
    const [found] = await listScheduledMatches(database.db, made!.season)

    expect(found?.match.id).toBeDefined()
    expect(found?.match.editorEntered).toBe(true)
  })
})

describe('what the matches came from before the centenary book', () => {
  it('comes with every list the site credits from', async () => {
    const previousSources = ['wikipedia', 'oude-fansite'] as ('oude-fansite' | 'wikipedia')[]
    const { clubId } = await store({ dataSource: 'jubileumboek', previousSources })

    const [season] = await listSeasonMatches(database.db, made!.season)
    const [club] = await listClubMatches(database.db, clubId)
    const [all] = await listAllMatches(database.db)
    const [goals] = await listAllMatchGoals(database.db)

    for (const match of [season, club, all, goals]) {
      expect(match?.previousSources).toEqual(previousSources)
    }
  })
})

describe('isOldMatch', () => {
  it('is a match of the archive, or one of the book that came from there or from nowhere', () => {
    expect(isOldMatch({ dataSource: 'oude-fansite', previousSources: null })).toBe(true)
    expect(isOldMatch({ dataSource: 'jubileumboek', previousSources: null })).toBe(true)
    expect(isOldMatch({ dataSource: 'jubileumboek', previousSources: ['oude-fansite'] })).toBe(true)
    expect(isOldMatch({ dataSource: 'jubileumboek', previousSources: ['wikipedia'] })).toBe(false)
    expect(isOldMatch({ dataSource: 'wikipedia', previousSources: null })).toBe(false)
  })
})
