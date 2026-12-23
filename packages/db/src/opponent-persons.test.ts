import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { linkOpponentGoals, linkOpponentPersons, opponentNamesToSearch } from './opponent-persons.ts'
import * as personsModule from './persons.ts'
import {
  adminUsers,
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matchEdits,
  matches,
  matchGoals,
  matchPenaltyMisses,
  matchReports,
  personPages,
  persons,
  personSpellings,
  players,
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
    'club_squad_players',
    'match_edits',
    'match_goals',
    'match_appearances',
    'match_reports',
    'matches',
    'players',
    'person_pages',
    'persons',
    'clubs',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  const [club] = await database.db.insert(clubs).values({ name: 'N.E.C.', slug: 'nec' }).$returningId()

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
      opponent: 'N.E.C.',
      round: 'Speelronde 10',
      season: '2026/27',
      status: 'played',
    })
    .$returningId()

  matchId = match?.id ?? 0
  await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
})

const addPerson = async (name: string) => {
  const [added] = await database.db.insert(persons).values({ name }).$returningId()

  return added?.id ?? 0
}

const addAppearance = async (name: string, values: Partial<typeof matchAppearances.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: false, place: 1, sourceName: name, starter: true, ...values })
    .$returningId()

  return added?.id ?? 0
}

const personOf = async (id: number) =>
  (await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, id)))[0]?.personId

describe('linkOpponentPersons (#1544)', () => {
  it('gives a player of the opponent the person of a goal of the same match', async () => {
    const person = await addPerson('Jan de Vries')
    const row = await addAppearance('De Vries')

    await database.db.insert(matchGoals).values({
      appearanceId: row,
      matchId,
      ours: false,
      personId: person,
      sourceName: 'De Vries',
    })

    expect(await linkOpponentPersons(database.db)).toMatchObject({ goal: 1, name: 0 })
    expect(await personOf(row)).toBe(person)
  })

  it('gives him the one person whose name is his name, whatever the capitals and accents', async () => {
    const person = await addPerson('Éric van Dijk')
    const row = await addAppearance('eric VAN dijk')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ goal: 0, name: 1 })
    expect(await personOf(row)).toBe(person)
  })

  it('gives him the person of the squad of the club, also when two persons carry his name (#1542)', async () => {
    const wanted = await addPerson('Jan Jansen')

    await addPerson('Jan Jansen')
    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: wanted, readAt: new Date('2026-11-20T10:00:00Z'), sourceName: 'Jan Jansen' })

    const row = await addAppearance('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, several: 0, squad: 1 })
    expect(await personOf(row)).toBe(wanted)
  })

  it('finds a player of the squad by the name of his person too (#1697)', async () => {
    const wanted = await addPerson('Jan Nieuwman')

    // Two persons carry the name, so only the squad of the club can say who it is.
    await addPerson('Jan Nieuwman')
    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: wanted, readAt: new Date('2026-11-20T10:00:00Z'), sourceName: 'Jan Oudman' })

    const row = await addAppearance('Jan Nieuwman')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ squad: 1 })
    expect(await personOf(row)).toBe(wanted)
  })

  it('does not use the squad of another club, or a squad player without a person', async () => {
    const person = await addPerson('Jan Jansen')
    const [other] = await database.db.insert(clubs).values({ name: 'Ajax', slug: 'ajax' }).$returningId()
    const readAt = new Date('2026-11-20T10:00:00Z')

    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId: other?.id ?? 0, personId: person, readAt, sourceName: 'Jan Jansen' })
    await database.db.insert(clubSquadPlayers).values({ clubId, personId: null, readAt, sourceName: 'Piet Bakker' })
    await addPerson('Piet Bakker')
    await addPerson('Piet Bakker')

    const jan = await addAppearance('Jan Jansen')
    const piet = await addAppearance('Piet Bakker')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ several: 1, squad: 0 })
    expect(await personOf(jan)).toBe(person)
    expect(await personOf(piet)).toBeNull()
  })

  it('leaves him without a person when his name fits nobody', async () => {
    await addPerson('Piet Jansen')

    const row = await addAppearance('Klaas Bakker')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, nobody: 1, several: 0, squad: 0 })
    expect(await personOf(row)).toBeNull()
  })

  it('leaves him without a person when his name fits two persons', async () => {
    await addPerson('Jan Jansen')
    await addPerson('Jan Jansen')

    const row = await addAppearance('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, nobody: 0, several: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('never touches a row of ours, who has his person through his player', async () => {
    await addPerson('Jan de Vries')

    const [player] = await database.db
      .insert(players)
      .values({ searchTerm: 'jan de vries', season: '2026/27', sourceName: 'Jan de Vries' })
      .$returningId()
    const row = await addAppearance('Jan de Vries', { ours: true, playerId: player?.id ?? 0 })

    expect(await linkOpponentPersons(database.db)).toEqual({
      age: 0,
      club: 0,
      excepted: 0,
      fuzzyLinks: [],
      goal: 0,
      letter: 0,
      middle: 0,
      middleLinks: [],
      name: 0,
      nobody: 0,
      several: 0,
      squad: 0,
      start: 0,
    })
    expect(await personOf(row)).toBeNull()
  })

  it('never changes a row that has a person already, not even when the name says another', async () => {
    const kept = await addPerson('Piet Jansen')

    await addPerson('Jan de Vries')

    const row = await addAppearance('Jan de Vries', { personId: kept })

    expect(await linkOpponentPersons(database.db)).toEqual({
      age: 0,
      club: 0,
      excepted: 0,
      fuzzyLinks: [],
      goal: 0,
      letter: 0,
      middle: 0,
      middleLinks: [],
      name: 0,
      nobody: 0,
      several: 0,
      squad: 0,
      start: 0,
    })
    expect(await personOf(row)).toBe(kept)
  })

  it('does not link a name on the list of namesakes, for that club only', async () => {
    await addPerson('Jan de Vries')

    const row = await addAppearance('Jan de Vries')

    expect(
      await linkOpponentPersons(database.db, { exceptions: [{ club: 'n.e.c.', name: 'jan de vries' }] }),
    ).toMatchObject({ excepted: 1, name: 0 })
    expect(await personOf(row)).toBeNull()
    expect(
      await linkOpponentPersons(database.db, { exceptions: [{ club: 'Ajax', name: 'Jan de Vries' }] }),
    ).toMatchObject({
      excepted: 0,
      name: 1,
    })
    expect(await personOf(row)).not.toBeNull()
  })

  it('has an empty list of namesakes to begin with', () => {
    expect(personsModule.opponentPersonExceptions).toEqual([])
  })

  it('finds nothing to do the second time, and limits a run to one match', async () => {
    const person = await addPerson('Jan de Vries')
    const first = await addAppearance('Jan de Vries')
    const [other] = await database.db
      .insert(matches)
      .values({
        clubId,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        home: false,
        kickoffAt: new Date('2026-11-01T18:45:00Z'),
        matchDate: '2026-11-01',
        opponent: 'N.E.C.',
        round: 'Speelronde 12',
        season: '2026/27',
        status: 'played',
      })
      .$returningId()

    await database.db.insert(matchReports).values({ matchId: other?.id ?? 0, status: 'klaar' })

    const second = await addAppearance('Jan de Vries', { matchId: other?.id ?? 0 })

    expect(await linkOpponentPersons(database.db, { matchId })).toMatchObject({ name: 1 })
    expect(await personOf(first)).toBe(person)
    expect(await personOf(second)).toBeNull()
    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 1 })
    expect(await linkOpponentPersons(database.db)).toEqual({
      age: 0,
      club: 0,
      excepted: 0,
      fuzzyLinks: [],
      goal: 0,
      letter: 0,
      middle: 0,
      middleLinks: [],
      name: 0,
      nobody: 0,
      several: 0,
      squad: 0,
      start: 0,
    })
    expect(await personOf(second)).toBe(person)
  })

  it('lets a person who is deleted go from the row, and keeps the row', async () => {
    const person = await addPerson('Jan de Vries')
    const row = await addAppearance('Jan de Vries')

    await linkOpponentPersons(database.db)
    await database.db.delete(persons).where(eq(persons.id, person))

    expect(await personOf(row)).toBeNull()
  })
})

describe('a profile of the editors with only a family name (#2397)', () => {
  it('is not linked by the name alone, but one with a given name or an article is', async () => {
    const editors = { familyName: 'Smit', name: 'Smit', nameSource: 'redactie' as const }
    const [added] = await database.db.insert(persons).values(editors).$returningId()
    const row = await addAppearance('Smit')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, nobody: 1 })
    expect(await personOf(row)).toBeNull()

    await database.db.update(persons).set({ givenName: 'Jan' }).where(eq(persons.id, added!.id))

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 1 })
  })

  it('is not linked by one letter of difference either, at a club that knows him', async () => {
    const [added] = await database.db
      .insert(persons)
      .values({ familyName: 'Smit', name: 'Smit', nameSource: 'redactie' })
      .$returningId()

    // A goal of his, so the club knows him.
    await database.db.insert(matchGoals).values({ matchId, ours: false, personId: added!.id, sourceName: 'Scorer' })

    const row = await addAppearance('Smit')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 0, nobody: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('is linked by a spelling the editors gave it, and still not by its own name (#2398)', async () => {
    const [added] = await database.db
      .insert(persons)
      .values({ familyName: 'Smit', name: 'Smit', nameSource: 'redactie' })
      .$returningId()

    await database.db.insert(personSpellings).values([
      { name: 'Jan Smit', nameKey: 'jan smit', personId: added!.id },
      { name: 'Smits', nameKey: 'smits', personId: added!.id },
    ])

    const spelled = await addAppearance('Jan Smit')
    const own = await addAppearance('Smit')
    const oneWord = await addAppearance('Smits')

    await linkOpponentPersons(database.db)

    expect(await personOf(spelled)).toBe(added!.id)
    expect(await personOf(own)).toBeNull()
    expect(await personOf(oneWord)).toBeNull()
  })

  it('has no spelling that the rule of one letter reads (#2398)', async () => {
    const added = await addPerson('Jan Smit')

    await database.db.insert(personSpellings).values({ name: 'John Smit', nameKey: 'john smit', personId: added })
    // A goal of his, so the club knows him.
    await database.db.insert(matchGoals).values({ matchId, ours: false, personId: added, sourceName: 'Scorer' })

    const row = await addAppearance('John Smith')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 0, nobody: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('still counts as a second person of the name', async () => {
    await database.db.insert(persons).values({ familyName: 'Smit', name: 'Smit', nameSource: 'redactie' })
    await addPerson('Smit')
    await addAppearance('Smit')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0, several: 1 })
  })
})

describe('linkOpponentPersons with a middle name (#2204)', () => {
  const addPrefixed = async (name: string, familyNamePrefix: string) => {
    const [added] = await database.db.insert(persons).values({ familyNamePrefix, name }).$returningId()

    return added?.id ?? 0
  }

  it('links a name with a middle name to a person without it, and names the link', async () => {
    const person = await addPerson('Jan Jansen')
    const row = await addAppearance('Jan Pieter Jansen')

    await addAppearance('Jan Pieter Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({
      middle: 2,
      middleLinks: [{ club: 'N.E.C.', name: 'Jan Pieter Jansen', person: 'Jan Jansen' }],
      name: 0,
    })
    expect(await personOf(row)).toBe(person)
  })

  it('links a name without a middle name to a person who has it', async () => {
    const person = await addPerson('Jan Píeter Jansen')
    const row = await addAppearance('jan jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ middle: 1 })
    expect(await personOf(row)).toBe(person)
  })

  it('wants the prefix of the person in both names, and the words in order', async () => {
    await addPrefixed('Jan van den Berg', 'van den')
    await addPerson('Kees Piet Klaas Bakker')

    const without = await addAppearance('Jan Berg')
    const half = await addAppearance('Jan den Berg')
    const swapped = await addAppearance('Kees Klaas Piet Bakker')
    const single = await addAppearance('Bakker')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ middle: 0, nobody: 4 })
    expect([await personOf(without), await personOf(half), await personOf(swapped), await personOf(single)]).toEqual([
      null,
      null,
      null,
      null,
    ])

    const withPrefix = await addAppearance('Jan Willem van den Berg')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ middle: 1 })
    expect(await personOf(withPrefix)).not.toBeNull()
  })

  it('leaves a name that fits two persons, and counts it as more than one', async () => {
    await addPerson('Jan Pieter Jansen')
    await addPerson('Jan Klaas Jansen')

    const row = await addAppearance('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ middle: 0, nobody: 0, several: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('lets the full name go first, also when it fits two persons', async () => {
    await addPerson('Jan Jansen')
    await addPerson('Jan Jansen')
    await addPerson('Jan Pieter Jansen')

    const row = await addAppearance('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ middle: 0, several: 1 })
    expect(await personOf(row)).toBeNull()
  })

  it('does not use the squad for a name that differs in a middle name', async () => {
    const wanted = await addPerson('Jan Pieter Jansen')

    await addPerson('Jan Klaas Jansen')
    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: wanted, readAt: new Date('2026-11-20T10:00:00Z'), sourceName: 'Jan Pieter Jansen' })

    const row = await addAppearance('Jan Jansen')

    expect(await linkOpponentPersons(database.db)).toMatchObject({ several: 1, squad: 0 })
    expect(await personOf(row)).toBeNull()
  })

  it('does not link a pair on the list of namesakes', async () => {
    await addPerson('Jan Jansen')

    const row = await addAppearance('Jan Pieter Jansen')

    expect(
      await linkOpponentPersons(database.db, { exceptions: [{ club: 'N.E.C.', name: 'Jan Pieter Jansen' }] }),
    ).toMatchObject({ excepted: 1, middle: 0 })
    expect(await personOf(row)).toBeNull()
  })

  it('is not a name to search on Wikipedia', async () => {
    await addPerson('Jan Jansen')
    await addAppearance('Jan Pieter Jansen')
    await addAppearance('Klaas Onbekend')
    await database.db.update(clubs).set({ wikidataId: 'Q1' }).where(eq(clubs.id, clubId))

    const { names } = await opponentNamesToSearch(database.db, { limit: 10, searchedBefore: new Date() })

    expect(names.map((one) => one.name)).toEqual(['Klaas Onbekend'])
  })
})

describe('linkOpponentGoals (#918)', () => {
  const addGoal = async (values: Partial<typeof matchGoals.$inferInsert>) => {
    const [added] = await database.db
      .insert(matchGoals)
      .values({ matchId, ours: false, sourceName: 'Scorer', ...values })
      .$returningId()

    return added?.id ?? 0
  }
  const goalPerson = async (id: number) =>
    (await database.db.select().from(matchGoals).where(eq(matchGoals.id, id)))[0]?.personId

  it('gives a goal the person of its page, a goal with an unknown page nothing, and a goal with a person nothing new', async () => {
    const [known] = await database.db.insert(persons).values({ wikipediaPage: 'Jan de Vries' }).$returningId()
    const [other] = await database.db.insert(persons).values({ wikipediaPage: 'Piet Jansen' }).$returningId()
    const [viaTitle] = await database.db.insert(persons).values({ wikipediaPage: 'Kees Bakker' }).$returningId()

    await database.db.insert(personPages).values({ page: 'Cees Bakker', personId: viaTitle?.id ?? 0 })

    const withPage = await addGoal({ wikipediaPage: 'Jan de Vries' })
    const withTitle = await addGoal({ wikipediaPage: 'Cees Bakker' })
    const unknown = await addGoal({ wikipediaPage: 'Niemand Bekend' })
    const withoutPage = await addGoal({ sourceName: 'Jansen' })
    const linked = await addGoal({ personId: other?.id, wikipediaPage: 'Jan de Vries' })

    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 2, missedLinked: 0, missedUnknown: 0, unknown: 1 })
    expect(await goalPerson(withPage)).toBe(known?.id)
    expect(await goalPerson(withTitle)).toBe(viaTitle?.id)
    expect(await goalPerson(unknown)).toBeNull()
    expect(await goalPerson(withoutPage)).toBeNull()
    expect(await goalPerson(linked)).toBe(other?.id)

    // A second run has nothing left to link.
    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 1 })
  })

  it('leaves a goal of ours, an own goal, a match with goals the editors changed and a title of the English Wikipedia', async () => {
    await database.db.insert(persons).values({ wikipediaPage: 'Jan de Vries' })

    const [english] = await database.db
      .insert(persons)
      .values({ englishTitle: true, wikipediaPage: 'John Smith' })
      .$returningId()

    await database.db.insert(personPages).values({ page: 'John Smith', personId: english?.id ?? 0 })

    const ours = await addGoal({ ours: true, wikipediaPage: 'Jan de Vries' })
    const own = await addGoal({ ownGoal: true, wikipediaPage: 'Jan de Vries' })
    const englishGoal = await addGoal({ wikipediaPage: 'John Smith' })

    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 1 })
    expect([await goalPerson(ours), await goalPerson(own), await goalPerson(englishGoal)]).toEqual([null, null, null])

    const [admin] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.test', role: 'editor' })
      .$returningId()

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-12-17T10:00:00Z'),
      editedBy: admin?.id ?? 0,
      goalsEdited: true,
      matchId,
    })

    const edited = await addGoal({ wikipediaPage: 'Jan de Vries' })

    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 0 })
    expect(await goalPerson(edited)).toBeNull()
  })
})

describe('linkOpponentGoals for the missed penalties of Wikipedia (#408)', () => {
  const addMiss = async (values: Partial<typeof matchPenaltyMisses.$inferInsert>) => {
    const [added] = await database.db
      .insert(matchPenaltyMisses)
      .values({ createdAt: new Date('2026-12-18T10:00:00Z'), matchId, name: 'Nemer', ours: false, ...values })
      .$returningId()

    return added?.id ?? 0
  }
  const missPerson = async (id: number) =>
    (await database.db.select().from(matchPenaltyMisses).where(eq(matchPenaltyMisses.id, id)))[0]?.personId

  it('gives a miss of either club the person of its page, and one with an unknown page nothing', async () => {
    const [known] = await database.db.insert(persons).values({ wikipediaPage: 'Jan de Vries' }).$returningId()
    const [other] = await database.db.insert(persons).values({ wikipediaPage: 'Piet Jansen' }).$returningId()

    const theirs = await addMiss({ wikipediaPage: 'Jan de Vries' })
    const ours = await addMiss({ ours: true, wikipediaPage: 'Jan de Vries' })
    const unknown = await addMiss({ wikipediaPage: 'Niemand Bekend' })
    const withoutPage = await addMiss({ name: 'Jansen' })
    const linked = await addMiss({ personId: other?.id, wikipediaPage: 'Jan de Vries' })

    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 2, missedUnknown: 1, unknown: 0 })
    expect(await missPerson(theirs)).toBe(known?.id)
    expect(await missPerson(ours)).toBe(known?.id)
    expect(await missPerson(unknown)).toBeNull()
    expect(await missPerson(withoutPage)).toBeNull()
    expect(await missPerson(linked)).toBe(other?.id)

    // A second run has nothing left to link.
    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 0, missedUnknown: 1, unknown: 0 })
  })

  it('leaves a miss of a match with goals the editors changed and a title of the English Wikipedia', async () => {
    const [english] = await database.db
      .insert(persons)
      .values({ englishTitle: true, wikipediaPage: 'John Smith' })
      .$returningId()

    await database.db.insert(personPages).values({ page: 'John Smith', personId: english?.id ?? 0 })
    await database.db.insert(persons).values({ wikipediaPage: 'Jan de Vries' })

    const englishMiss = await addMiss({ wikipediaPage: 'John Smith' })
    const [admin] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.test', role: 'editor' })
      .$returningId()

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-12-17T10:00:00Z'),
      editedBy: admin?.id ?? 0,
      goalsEdited: true,
      matchId,
    })

    const edited = await addMiss({ wikipediaPage: 'Jan de Vries' })

    expect(await linkOpponentGoals(database.db)).toEqual({ linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 0 })
    expect([await missPerson(englishMiss), await missPerson(edited)]).toEqual([null, null])
  })
})

describe('linkOpponentPersons beyond the whole name (#2355)', () => {
  /** A match against a club in a season, with a report, and its id. */
  const addMatch = async (club: number, season: string, day: string) => {
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        home: true,
        kickoffAt: new Date(`${day}T18:45:00Z`),
        matchDate: day,
        opponent: 'Testdorp',
        round: 'Speelronde 1',
        season,
        status: 'played',
      })
      .$returningId()

    await database.db.insert(matchReports).values({ matchId: match?.id ?? 0, status: 'klaar' })

    return match?.id ?? 0
  }
  const addClub = async (name: string) => {
    const [added] = await database.db
      .insert(clubs)
      .values({ name, slug: name.toLowerCase().replaceAll(' ', '-') })
      .$returningId()

    return added?.id ?? 0
  }
  const knowBySquad = async (personId: number, club = clubId) => {
    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId: club, personId, readAt: new Date('2026-11-20T10:00:00Z'), sourceName: `Squad ${personId}` })
  }

  describe('the folded name', () => {
    it('links a name that only writes its dash, full stop or Þ differently', async () => {
      const dashed = await addPerson('Jan Piet Test')
      const iceland = await addPerson('Þór Hekla')
      const first = await addAppearance('Jan-Piet Test')
      const second = await addAppearance('Thor Hekla')

      expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 2 })
      expect(await personOf(first)).toBe(dashed)
      expect(await personOf(second)).toBe(iceland)
    })

    it('leaves a name that fits two persons, and keeps a son with jr. apart from his father', async () => {
      const father = await addPerson('Jan Test')
      const son = await addPerson('Jan Test jr.')

      await addPerson('Els Dubbel')
      await addPerson('Els-Dubbel')

      const fathers = await addAppearance('Jan Test')
      const sons = await addAppearance('Jan Test jr')
      const twice = await addAppearance('els dubbel')

      expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 2, several: 1 })
      expect(await personOf(fathers)).toBe(father)
      expect(await personOf(sons)).toBe(son)
      expect(await personOf(twice)).toBeNull()
    })
  })

  describe('the same name at the same club', () => {
    it('gives a nickname the person that another row of the club has, in any season, and names the link', async () => {
      const person = await addPerson('Bram Willem Test')
      const other = await addMatch(clubId, '2024/25', '2025-02-01')

      await addAppearance('Bram', { matchId: other, personId: person })

      const row = await addAppearance('Bram')

      expect(await linkOpponentPersons(database.db)).toMatchObject({
        club: 1,
        fuzzyLinks: [{ club: 'N.E.C.', name: 'Bram', person: 'Bram Willem Test', rule: 'club' }],
      })
      expect(await personOf(row)).toBe(person)
    })

    it('reads the rows of all matches of the club when a save looks at one match', async () => {
      const person = await addPerson('Bram Willem Test')
      const other = await addMatch(clubId, '2024/25', '2025-02-01')

      await addAppearance('Bram', { matchId: other, personId: person })

      const row = await addAppearance('Bram')

      expect(await linkOpponentPersons(database.db, { matchId })).toMatchObject({ club: 1 })
      expect(await personOf(row)).toBe(person)
    })

    it('keeps a name at two clubs apart, one person each', async () => {
      const second = await addClub('Testdorp FC')
      const here = await addPerson('Bram Een')
      const there = await addPerson('Bram Twee')
      const otherMatch = await addMatch(second, '2026/27', '2026-09-01')

      await addAppearance('Bram', { matchId: otherMatch, personId: there })
      await addAppearance('Bram', { personId: here, place: 2 })

      const row = await addAppearance('Bram', { place: 3 })
      const away = await addAppearance('Bram', { matchId: otherMatch, place: 4 })

      expect(await linkOpponentPersons(database.db)).toMatchObject({ club: 2 })
      expect(await personOf(row)).toBe(here)
      expect(await personOf(away)).toBe(there)
    })

    it('leaves the row when the rows of the club carry two persons', async () => {
      const one = await addPerson('Bram Een')
      const two = await addPerson('Bram Twee')
      const other = await addMatch(clubId, '2024/25', '2025-02-01')

      await addAppearance('Bram', { matchId: other, personId: one })
      await addAppearance('Bram', { matchId: other, personId: two, place: 2 })

      const row = await addAppearance('Bram')

      expect(await linkOpponentPersons(database.db)).toMatchObject({ club: 0, several: 1 })
      expect(await personOf(row)).toBeNull()
    })
  })

  describe('the start of a name', () => {
    it('links a short name to the longer name of a person the club knows', async () => {
      const person = await addPerson('Jan Pieter Test')

      await knowBySquad(person)

      const row = await addAppearance('Jan Pieter')

      expect(await linkOpponentPersons(database.db)).toMatchObject({
        fuzzyLinks: [{ club: 'N.E.C.', name: 'Jan Pieter', person: 'Jan Pieter Test', rule: 'start' }],
        start: 1,
      })
      expect(await personOf(row)).toBe(person)
    })

    it('refuses a person the club does not know, one word, and a start that two persons share', async () => {
      await addPerson('Kees Lodewijk Test')
      const one = await addPerson('Jan Pieter Test')
      const two = await addPerson('Jan Pieter Toet')

      await knowBySquad(one)
      await knowBySquad(two)
      await addPerson('Zoet Lodewijk Naam')

      const refused = await addAppearance('Kees Lodewijk')
      const single = await addAppearance('Kees', { place: 2 })
      const shared = await addAppearance('Jan Pieter', { place: 3 })

      expect(await linkOpponentPersons(database.db)).toMatchObject({ nobody: 2, several: 1, start: 0 })
      expect(await personOf(refused)).toBeNull()
      expect(await personOf(single)).toBeNull()
      expect(await personOf(shared)).toBeNull()
    })
  })

  describe('one letter of difference', () => {
    it('links a letter more, a letter less and another letter, for a person the club knows', async () => {
      const names = ['Aron Zeist', 'Bert Hoorn', 'Cees Vlot']

      for (const name of names) {
        await knowBySquad(await addPerson(name))
      }

      const more = await addAppearance('Aron Zeisst')
      const less = await addAppearance('Bert Horn', { place: 2 })
      const other = await addAppearance('Cees Vlop', { place: 3 })

      expect(await linkOpponentPersons(database.db)).toMatchObject({
        fuzzyLinks: expect.arrayContaining([
          { club: 'N.E.C.', name: 'Aron Zeisst', person: 'Aron Zeist', rule: 'letter' },
        ]),
        letter: 3,
      })
      expect([await personOf(more), await personOf(less), await personOf(other)].every((id) => id !== null)).toBe(true)
    })

    it('refuses a person of another club, two letters, two letters swapped and two persons one letter away', async () => {
      const second = await addClub('Testdorp FC')
      const away = await addPerson('Dirk Mulder')
      const known = await addPerson('Evert Brand')

      await knowBySquad(away, second)
      await knowBySquad(known)
      await knowBySquad(await addPerson('Fred Smit'))
      await knowBySquad(await addPerson('Gert Kuipers'))
      await addPerson('Gert Kuiper')
      await addPerson('Gert Kuipert')

      const otherClub = await addAppearance('Dirk Muldor')
      const twoLetters = await addAppearance('Evert Branzz', { place: 2 })
      const swapped = await addAppearance('Fred Smti', { place: 3 })
      const crowded = await addAppearance('Gert Kuipera', { place: 4 })

      expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 0, nobody: 3, several: 1 })

      for (const row of [otherClub, twoLetters, swapped, crowded]) {
        expect(await personOf(row)).toBeNull()
      }
    })

    it('refuses two names that are two players unless the club knows one of them', async () => {
      const kool = await addPerson('Piet Kool')
      await addPerson('Piet Knol')
      const refused = await addAppearance('Piet Kook', { place: 2 })
      const between = await addAppearance('Piet Knoo', { place: 3 })

      // Kook is one letter from Kool only, Knoo one letter from Knol only; nobody knows them.
      expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 0, nobody: 2 })
      expect(await personOf(refused)).toBeNull()

      await knowBySquad(kool)
      expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 1, nobody: 1 })
      expect(await personOf(refused)).toBe(kool)
      expect(await personOf(between)).toBeNull()
    })
  })

  describe('where a person is known', () => {
    it('knows him by a squad, a row, a goal, an own goal against the club and a missed penalty', async () => {
      const other = await addMatch(clubId, '2024/25', '2025-02-01')
      const bySquad = await addPerson('Aron Zeist')
      const byRow = await addPerson('Bert Hoorn')
      const byGoal = await addPerson('Cees Vlot')
      const byOwnGoal = await addPerson('Dirk Mulder')
      const byMiss = await addPerson('Evert Brand')

      await knowBySquad(bySquad)
      await addAppearance('Bert H.', { matchId: other, personId: byRow, place: 9 })
      await database.db.insert(matchGoals).values({ matchId: other, ours: false, personId: byGoal, sourceName: 'Vlot' })
      await database.db
        .insert(matchGoals)
        .values({ matchId: other, ours: true, ownGoal: true, personId: byOwnGoal, sourceName: 'Mulder' })
      await database.db.insert(matchPenaltyMisses).values({
        createdAt: new Date('2026-12-18T10:00:00Z'),
        matchId: other,
        name: 'Brand',
        ours: false,
        personId: byMiss,
      })

      const rows = []

      for (const [place, name] of ['Aron Zeisd', 'Bert Hoorm', 'Cees Vloo', 'Dirk Muldor', 'Evert Brans'].entries()) {
        rows.push(await addAppearance(name, { place: place + 1 }))
      }

      expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 5 })
      expect(await Promise.all(rows.map(personOf))).toEqual([bySquad, byRow, byGoal, byOwnGoal, byMiss])
    })

    it('does not know a person by a goal of ours, an own goal of ours or a missed penalty of ours', async () => {
      const ours = await addPerson('Aron Zeist')
      const own = await addPerson('Bert Hoorn')
      const miss = await addPerson('Cees Vlot')

      await database.db.insert(matchGoals).values({ matchId, ours: true, personId: ours, sourceName: 'Zeist' })
      await database.db
        .insert(matchGoals)
        .values({ matchId, ours: false, ownGoal: true, personId: own, sourceName: 'Hoorn' })
      await database.db.insert(matchPenaltyMisses).values({
        createdAt: new Date('2026-12-18T10:00:00Z'),
        matchId,
        name: 'Vlot',
        ours: true,
        personId: miss,
      })

      await addAppearance('Aron Zeisd')
      await addAppearance('Bert Hoorm', { place: 2 })
      await addAppearance('Cees Vloo', { place: 3 })

      expect(await linkOpponentPersons(database.db)).toMatchObject({ letter: 0, nobody: 3 })
    })
  })

  it('never changes a row that has a person already, by any of the new rules', async () => {
    const kept = await addPerson('Piet Jansen')
    const wanted = await addPerson('Jan Pieter Test')

    await knowBySquad(wanted)

    const start = await addAppearance('Jan Pieter', { personId: kept })
    const folded = await addAppearance('Jan-Pieter Test', { personId: kept, place: 2 })

    expect(await linkOpponentPersons(database.db)).toMatchObject({ club: 0, letter: 0, name: 0, start: 0 })
    expect(await personOf(start)).toBe(kept)
    expect(await personOf(folded)).toBe(kept)
  })

  it('finds nothing to do the second time', async () => {
    const person = await addPerson('Jan Pieter Test')

    await knowBySquad(person)
    await addAppearance('Jan Pieter')
    await linkOpponentPersons(database.db)

    expect(await linkOpponentPersons(database.db)).toMatchObject({ club: 0, letter: 0, name: 0, start: 0 })
  })
})
