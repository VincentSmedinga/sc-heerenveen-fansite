import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, matchAppearances, matches, matchReports, opponentPersonChoices, persons } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'
import { readAgainstMatches } from '#src/player-against'

import { submitChoice, submitLetImportChoose } from './actions'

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
const path = () => `/beheer/wedstrijden/${matchId}/verslag/tegenstander`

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
      error: 'Kies een persoon, of niemand die we kennen.',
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
