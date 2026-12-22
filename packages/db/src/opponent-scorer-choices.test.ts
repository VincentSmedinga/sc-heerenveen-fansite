import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import { storeGoals } from './match-changes.ts'
import { insertGoals } from './match-edits.ts'
import { findChosenScorerGoals, saveOpponentChoice, saveScorerChoice } from './opponent-choices.ts'
import {
  linkOpponentGoals,
  linkOpponentPersons,
  opponentNamesToSearch,
  removeOpponentChoice,
  removeScorerChoice,
} from './opponent-persons.ts'
import { mergeChosenPersons } from './person-merge.ts'
import {
  adminUsers,
  clubs,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  opponentScorerChoices,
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
    'opponent_scorer_choices',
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

const chooseScorer = (personId: null | number, name = 'De Vries', match = matchId) =>
  saveScorerChoice(database.db, { matchId: match, name, personId, userId })
const scorers = async () =>
  (await database.db.select().from(matchGoals).orderBy(matchGoals.id)).map((goal) => goal.personId)

describe('a choice for a scorer of an opponent (#2392)', () => {
  it('counts for every goal of the opponent with that name in that match, and for no other', async () => {
    const person = await addPerson('Jan de Vries')
    const other = await addMatch('2026-10-31')

    await addGoal(null, { sourceName: 'DE VRIÉS' })
    await addGoal(null)
    // An own goal of theirs counts for us; one of ours does not.
    await addGoal(null, { ours: true, ownGoal: true })
    await addGoal(null, { ours: true })
    await addGoal(null, { ownGoal: true })
    await addGoal(null, { matchId: other })

    await chooseScorer(person)

    expect(await scorers()).toEqual([person, person, person, null, null, null])
  })

  it('goes before the page of the scorer, also for nobody, and survives new goals', async () => {
    const page = await addPerson('Jan de Vries', { wikipediaPage: 'Jan de Vries' })
    const chosen = await addPerson('Jan de Vries jr.')

    await addGoal(null, { personId: page, wikipediaPage: 'Jan de Vries' })
    await chooseScorer(null)
    expect(await linkOpponentGoals(database.db)).toMatchObject({ linked: 0, unknown: 0 })
    expect(await scorers()).toEqual([null])

    await chooseScorer(chosen)
    await database.db.delete(matchGoals)
    await storeGoals(database.db, matchId, [
      {
        minute: 12,
        ours: false,
        ownGoal: false,
        penalty: false,
        personId: page,
        player: 'De Vries',
        playerId: null,
        playerPage: 'Jan de Vries',
        stoppageMinutes: null,
      },
    ])
    expect(await scorers()).toEqual([chosen])

    await database.db.delete(matchGoals)
    await insertGoals(database.db, matchId, [
      {
        minute: 12,
        ours: false,
        ownGoal: false,
        penalty: false,
        personId: page,
        player: 'De Vries',
        stoppageMinutes: null,
      },
    ])
    expect(await scorers()).toEqual([chosen])
  })

  it('gives a row of a later line-up the same person, and no rule or search looks at it', async () => {
    await addPerson('De Vries')
    await addGoal(null)
    await chooseScorer(null)

    const row = await addRow('Sjoerd de Vries')

    await database.db.update(matchGoals).set({ appearanceId: row })

    expect(await linkOpponentPersons(database.db, { matchId })).toMatchObject({ name: 0, nobody: 0 })
    expect([await personOf(row), ...(await scorers())]).toEqual([null, null])
    expect((await opponentNamesToSearch(database.db, { limit: 10, searchedBefore: new Date() })).names).toEqual([])

    const person = await addPerson('Jan de Vries')

    await chooseScorer(person)
    expect([await personOf(row), ...(await scorers())]).toEqual([person, person])
  })

  it('gives way on a row to the choice for its club and name', async () => {
    const forScorer = await addPerson('Jan de Vries')
    const forClub = await addPerson('Piet de Vries')
    const row = await addRow('De Vries')

    await addGoal(row)
    await chooseScorer(forScorer)
    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId: forClub, userId })
    await linkOpponentPersons(database.db, { matchId })

    expect([await personOf(row), ...(await scorers())]).toEqual([forClub, forClub])

    await removeOpponentChoice(database.db, { clubId, name: 'De Vries' })
    expect([await personOf(row), ...(await scorers())]).toEqual([forScorer, forScorer])
  })

  it('gives the goals the person of their page back when it is taken away', async () => {
    const page = await addPerson('Jan de Vries', { wikipediaPage: 'Jan de Vries' })
    const chosen = await addPerson('Piet de Vries')

    await addGoal(null, { wikipediaPage: 'Jan de Vries' })
    await addGoal(null, { ours: true, ownGoal: true, wikipediaPage: 'Jan de Vries' })
    await chooseScorer(chosen)

    expect(await removeScorerChoice(database.db, { matchId, name: 'de vries' })).toBe(true)
    expect(await scorers()).toEqual([page, page])
    expect(await findChosenScorerGoals(database.db)).toEqual([])
    expect(await removeScorerChoice(database.db, { matchId, name: 'de vries' })).toBe(false)
  })

  it('moves to the person that stays when two are merged', async () => {
    const kept = await addPerson('Jan de Vries')
    const gone = await addPerson('J. de Vries')

    await addGoal(null)
    await chooseScorer(gone)
    await mergeChosenPersons(database.db, { describe: () => 'merged', keptId: kept, otherId: gone, userId })

    expect((await database.db.select().from(opponentScorerChoices)).map((choice) => choice.personId)).toEqual([kept])
    expect(await scorers()).toEqual([kept])
  })
})
