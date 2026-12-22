import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { mergeChosenClubs } from './club-merge.ts'
import { findRowsWithName, saveOpponentChoice } from './opponent-choices.ts'
import {
  linkOpponentGoals,
  linkOpponentPersons,
  opponentNamesToSearch,
  removeOpponentChoice,
} from './opponent-persons.ts'
import { mergeChosenPersons } from './person-merge.ts'
import {
  adminUsers,
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matchEdits,
  matches,
  matchGoals,
  matchReports,
  opponentNameSearches,
  opponentPersonChoices,
  persons,
} from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase
let clubId: number
let userId: number
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const addClub = async (name: string) => {
  const [added] = await database.db
    .insert(clubs)
    .values({
      name,
      slug: name
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/g, '-')
        .replace(/-$/, ''),
      wikidataId: `Q${name.length}${name.charCodeAt(0)}`,
    })
    .$returningId()

  return added?.id ?? 0
}

const addMatch = async (day: string, club = clubId) => {
  const [match] = await database.db
    .insert(matches)
    .values({
      clubId: club,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 0,
      home: true,
      kickoffAt: new Date(`${day}T18:45:00Z`),
      matchDate: day,
      opponent: 'N.E.C.',
      round: `Speelronde ${day}`,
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
    'opponent_name_searches',
    'club_squad_players',
    'match_goals',
    'match_appearances',
    'match_reports',
    'matches',
    'person_pages',
    'persons',
    'clubs',
    'audit_log',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  clubId = await addClub('N.E.C.')
  matchId = await addMatch('2026-10-24')
  const [user] = await database.db
    .insert(adminUsers)
    .values({ email: 'sanne@example.org', role: 'editor' })
    .$returningId()

  userId = user?.id ?? 0
})

const addPerson = async (name: string, values: Partial<typeof persons.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(persons)
    .values({ name, ...values })
    .$returningId()

  return added?.id ?? 0
}

const addRow = async (name: string, match = matchId, values: Partial<typeof matchAppearances.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(matchAppearances)
    .values({ matchId: match, ours: false, place: 1, sourceName: name, starter: true, ...values })
    .$returningId()

  return added?.id ?? 0
}

const addGoal = async (appearanceId: null | number, values: Partial<typeof matchGoals.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(matchGoals)
    .values({ appearanceId, matchId, ours: false, sourceName: 'De Vries', ...values })
    .$returningId()

  return added?.id ?? 0
}

const personOf = async (id: number) =>
  (await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, id)))[0]?.personId
const scorerOf = async (id: number) =>
  (await database.db.select().from(matchGoals).where(eq(matchGoals.id, id)))[0]?.personId
const choose = (personId: null | number, name = 'De Vries') =>
  saveOpponentChoice(database.db, { clubId, name, personId, userId })

describe('a choice of the editors (#2356)', () => {
  it('counts names as the same without capitals and accents, at one club only', async () => {
    const person = await addPerson('Jan de Vries')
    const other = await addClub('Ajax')
    const here = await addRow('DE VRIÉS')
    const there = await addRow('De Vries', await addMatch('2026-10-31', other))

    await choose(person)

    expect([await personOf(here), await personOf(there)]).toEqual([person, null])
    expect((await findRowsWithName(database.db, clubId, 'De Vries')).map((row) => row.id)).toEqual([here])
  })

  it('goes before the squad, the goal and the name, also on a row that has a person', async () => {
    const chosen = await addPerson('Jan de Vries')
    const squad = await addPerson('De Vries')
    const row = await addRow('De Vries', matchId, { personId: squad })

    await database.db
      .insert(clubSquadPlayers)
      .values({ clubId, personId: squad, readAt: new Date(), sourceName: 'De Vries' })
    const goal = await addGoal(row, { personId: squad })

    await choose(chosen)

    expect([await personOf(row), await scorerOf(goal)]).toEqual([chosen, chosen])
    expect(await linkOpponentPersons(database.db)).toMatchObject({ goal: 0, name: 0, squad: 0 })
    expect(await personOf(row)).toBe(chosen)
  })

  it('reaches a row of a later import, through the run for its match', async () => {
    const chosen = await addPerson('Jan de Vries')

    await choose(chosen)

    const later = await addMatch('2026-11-07')
    const row = await addRow('De Vries', later)

    await linkOpponentPersons(database.db, { matchId: later })

    expect(await personOf(row)).toBe(chosen)
  })

  it('for nobody keeps every rule, the goals and the search on Wikipedia away', async () => {
    const person = await addPerson('De Vries', { wikipediaPage: 'Jan de Vries' })
    const row = await addRow('De Vries', matchId, { personId: person })
    const goal = await addGoal(row, { personId: person, wikipediaPage: 'Jan de Vries' })

    await choose(null)

    expect([await personOf(row), await scorerOf(goal)]).toEqual([null, null])
    expect(await linkOpponentGoals(database.db)).toMatchObject({ linked: 0, unknown: 0 })
    expect(await linkOpponentPersons(database.db)).toMatchObject({ name: 0 })
    expect([await personOf(row), await scorerOf(goal)]).toEqual([null, null])
    expect((await opponentNamesToSearch(database.db, { limit: 10, searchedBefore: new Date() })).names).toEqual([])
  })

  it('that is taken away gives the rows what the rules say, and the search looks again', async () => {
    const chosen = await addPerson('Piet de Vries')
    const ruled = await addPerson('De Vries', { wikipediaPage: 'Jan de Vries' })
    const row = await addRow('De Vries')
    const goal = await addGoal(row, { wikipediaPage: 'Jan de Vries' })

    await database.db
      .insert(opponentNameSearches)
      .values({ clubId, name: 'De Vries', searchedAt: new Date(), season: '2026/27' })
    await choose(chosen)

    expect(await removeOpponentChoice(database.db, { clubId, name: 'de vries' })).toBe(true)
    expect([await personOf(row), await scorerOf(goal)]).toEqual([ruled, ruled])
    expect(await database.db.select().from(opponentPersonChoices)).toEqual([])
    expect(await database.db.select().from(opponentNameSearches)).toEqual([])
    expect(await removeOpponentChoice(database.db, { clubId, name: 'de vries' })).toBe(false)
  })

  it('that is taken away links the goals again in a match whose goals the editors changed', async () => {
    const chosen = await addPerson('Piet de Vries')
    const ruled = await addPerson('De Vries', { wikipediaPage: 'Jan de Vries' })
    const row = await addRow('De Vries')
    const goal = await addGoal(row, { wikipediaPage: 'Jan de Vries' })

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: userId,
      goalsEdited: true,
      matchId,
    })
    await choose(chosen)
    await removeOpponentChoice(database.db, { clubId, name: 'De Vries' })

    expect(await scorerOf(goal)).toBe(ruled)
  })

  it('keeps who made it and when, and the last choice wins', async () => {
    const first = await addPerson('Jan de Vries')
    const second = await addPerson('Piet de Vries')

    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId: first, userId }, new Date(0))
    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId: second, userId }, new Date(60_000))

    expect(await database.db.select().from(opponentPersonChoices)).toEqual([
      { chosenAt: new Date(60_000), chosenBy: userId, clubId, nameKey: 'de vries', personId: second },
    ])
  })

  it('moves with the person in a merge, and so do the rows of the line-ups', async () => {
    const gone = await addPerson('Jan de Vries')
    const kept = await addPerson('Johan de Vries')
    const row = await addRow('J. de Vries', matchId, { personId: gone })

    await choose(gone)
    const plan = await mergeChosenPersons(database.db, { describe: () => '', keptId: kept, otherId: gone, userId })

    expect(plan).toMatchObject({ opponentRows: 1 })
    expect(await personOf(row)).toBe(kept)
    expect(await database.db.select().from(opponentPersonChoices)).toMatchObject([{ personId: kept }])
  })

  it('moves with the club in a merge, and that of the club that stays wins', async () => {
    const mine = await addPerson('Jan de Vries')
    const theirs = await addPerson('Piet de Vries')
    const other = await addClub('Nijmegen')

    // Two clubs with a Wikidata number are two clubs and can't be merged.
    await database.db.update(clubs).set({ wikidataId: null }).where(eq(clubs.id, other))
    await choose(mine)
    await saveOpponentChoice(database.db, { clubId: other, name: 'De Vries', personId: theirs, userId })
    await saveOpponentChoice(database.db, { clubId: other, name: 'Jansen', personId: theirs, userId })
    await mergeChosenClubs(database.db, { describe: () => '', keptId: clubId, otherId: other, userId })

    expect(
      (await database.db.select().from(opponentPersonChoices)).map((one) => [one.clubId, one.nameKey, one.personId]),
    ).toEqual([
      [clubId, 'de vries', mine],
      [clubId, 'jansen', theirs],
    ])
  })
})
