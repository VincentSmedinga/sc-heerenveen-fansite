import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  adminUsers,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  opponentPersonChoices,
  opponentScorerChoices,
  persons,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'
import { readAgainstMatches } from '#src/player-against'

import { submitChoice, submitLetImportChoose, submitLetImportChooseScorer, submitScorerChoice } from './actions'

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }))

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase
let matchId: number
let rowId: number
let personId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const logIn = async (role: 'author' | 'editor') => {
  await createAccount(database.db, `${role}@example.org`, role, '')
  const user = (await database.db.select().from(adminUsers)).find((one) => one.role === role)
  jar.set(sessionCookieName, await startSession(database.db, user!.id))
}

beforeEach(async () => {
  jar.clear()
  await database.pool.query('DELETE FROM opponent_person_choices')
  await database.pool.query('DELETE FROM opponent_scorer_choices')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'played',
    },
  ])
  const [match] = await database.db.insert(matches).values(values!).$returningId()

  matchId = match!.id
  await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
  const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries' }).$returningId()

  personId = person!.id
  const [row] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: false, place: 1, sourceName: 'De Vries', starter: true })
    .$returningId()

  rowId = row!.id
})

const form = (value?: string) => {
  const data = new FormData()

  if (value !== undefined) {
    data.set('persoon', value)
  }

  return data
}
const to = async (call: Promise<unknown>) => {
  try {
    await call
  } catch (error) {
    if (error instanceof Redirect) {
      return error.url
    }
    throw error
  }

  return 'no redirect'
}
const person = async () =>
  (await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, rowId)))[0]?.personId
const path = () => `/beheer/wedstrijden/${matchId}/tegenstander`

describe('the actions of the screen with the opponent’s players (#2356)', () => {
  it('keeps the choice, shows the match under Tegen ons, and takes it away for nobody', async () => {
    await logIn('editor')

    expect(await to(submitChoice(matchId, rowId, {}, form(String(personId))))).toBe(
      `${path()}?gedaan=bewaard#resultaat`,
    )
    expect(await person()).toBe(personId)
    expect((await readAgainstMatches(personId)).map((match) => match.id)).toEqual([matchId])

    expect(await to(submitChoice(matchId, rowId, {}, form('geen')))).toBe(`${path()}?gedaan=bewaard#resultaat`)
    expect(await person()).toBeNull()
    expect(await readAgainstMatches(personId)).toEqual([])
  })

  it('lets the import choose again', async () => {
    await logIn('editor')
    await to(submitChoice(matchId, rowId, {}, form('geen')))

    expect(await to(submitLetImportChoose(matchId, rowId))).toBe(`${path()}?gedaan=import#resultaat`)
    expect(await database.db.select().from(opponentPersonChoices)).toEqual([])
    expect(await person()).toBeNull()
  })

  it('gives the error of a form without a choice back, and writes nothing', async () => {
    await logIn('editor')

    expect(await submitChoice(matchId, rowId, {}, form())).toEqual({
      error: 'Kies een profiel, of "Heeft geen profiel".',
    })
    expect(await database.db.select().from(opponentPersonChoices)).toEqual([])
  })

  it('says so when the row or the person is gone', async () => {
    await logIn('editor')

    expect(await to(submitChoice(matchId, 999_999, {}, form('geen')))).toBe(`${path()}?gedaan=weg#resultaat`)
    expect(await to(submitChoice(matchId, rowId, {}, form('999999')))).toBe(`${path()}?gedaan=weg#resultaat`)
  })

  it('is only for who may edit the report', async () => {
    await logIn('author')

    await expect(submitChoice(matchId, rowId, {}, form(String(personId)))).rejects.toThrow('not found')
    await expect(submitLetImportChoose(matchId, rowId)).rejects.toThrow('not found')
    expect(await database.db.select().from(opponentPersonChoices)).toEqual([])
    expect(await person()).toBeNull()
  })
})

describe('the actions for a scorer without a line-up (#2392)', () => {
  const addScorer = async () => {
    await database.db.delete(matchReports)
    await database.db.delete(matchAppearances)
    const [goal] = await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: false, sourceName: 'De Vries' })
      .$returningId()

    return goal!.id
  }
  const scorer = async () => (await database.db.select().from(matchGoals))[0]?.personId

  it('keeps the choice without a report, shows the match under Tegen ons, and takes it away', async () => {
    await logIn('editor')
    const goalId = await addScorer()

    expect(await to(submitScorerChoice(matchId, goalId, {}, form(String(personId))))).toBe(
      `${path()}?gedaan=bewaard-doelpunt#resultaat`,
    )
    expect(await scorer()).toBe(personId)
    expect((await readAgainstMatches(personId)).map((match) => match.id)).toEqual([matchId])

    await to(submitScorerChoice(matchId, goalId, {}, form('geen')))
    expect(await scorer()).toBeNull()
    expect(await readAgainstMatches(personId)).toEqual([])

    expect(await to(submitLetImportChooseScorer(matchId, goalId))).toBe(`${path()}?gedaan=import#resultaat`)
    expect(await database.db.select().from(opponentScorerChoices)).toEqual([])
  })

  it('says so for a goal that is not of the card, such as one on a row of the line-up', async () => {
    await logIn('editor')
    const [goal] = await database.db
      .insert(matchGoals)
      .values({ appearanceId: rowId, matchId, ours: false, sourceName: 'De Vries' })
      .$returningId()

    expect(await to(submitScorerChoice(matchId, goal!.id, {}, form('geen')))).toBe(`${path()}?gedaan=weg#resultaat`)
  })

  it('is only for who may edit the match', async () => {
    await logIn('author')
    const goalId = await addScorer()

    await expect(submitScorerChoice(matchId, goalId, {}, form('geen'))).rejects.toThrow('not found')
    await expect(submitLetImportChooseScorer(matchId, goalId)).rejects.toThrow('not found')
    expect(await database.db.select().from(opponentScorerChoices)).toEqual([])
  })
})
