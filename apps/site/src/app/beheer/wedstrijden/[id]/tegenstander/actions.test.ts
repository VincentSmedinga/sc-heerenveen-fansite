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
  personSpellings,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'
import { readAgainstMatches } from '#src/player-against'

import {
  submitChoice,
  submitLetImportChoose,
  submitLetImportChooseScorer,
  submitNewProfile,
  submitNewScorerProfile,
  submitScorerChoice,
} from './actions'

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
  await database.pool.query('DELETE FROM audit_log')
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

  it('keeps the name as a spelling with the choice, only with the box of the chosen profile (#2399)', async () => {
    await logIn('editor')
    await database.db.update(matchAppearances).set({ sourceName: 'Johan de Vries' })
    const [other] = await database.db.insert(persons).values({ name: 'Klaas Bakker' }).$returningId()
    const data = form(String(personId))

    data.append('bewaar', String(other!.id))
    await to(submitChoice(matchId, rowId, {}, data))

    expect(await database.db.select().from(personSpellings)).toEqual([])

    data.append('bewaar', String(personId))

    expect(await to(submitChoice(matchId, rowId, {}, data))).toBe(`${path()}?gedaan=bewaard-schrijfwijze#resultaat`)
    expect((await database.db.select().from(personSpellings)).map((row) => [row.personId, row.name])).toEqual([
      [personId, 'Johan de Vries'],
    ])
    expect(await person()).toBe(personId)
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

  it('keeps the name of the scorer as a spelling with the choice (#2399)', async () => {
    await logIn('editor')
    const goalId = await addScorer()
    const data = form(String(personId))

    data.append('bewaar', String(personId))

    expect(await to(submitScorerChoice(matchId, goalId, {}, data))).toBe(
      `${path()}?gedaan=bewaard-doelpunt-schrijfwijze#resultaat`,
    )
    expect(await scorer()).toBe(personId)
    expect((await database.db.select().from(personSpellings)).map((row) => [row.personId, row.name])).toEqual([
      [personId, 'De Vries'],
    ])
  })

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

describe('a new profile made while linking (#2397)', () => {
  const start = { errors: {}, options: [], values: { achternaam: '', geboren: '', tussenvoegsel: '', voornaam: '' } }
  const fill = (values: Record<string, string>) => {
    const data = new FormData()

    for (const [name, value] of Object.entries(values)) {
      data.set(name, value)
    }

    return data
  }
  const profiles = () => database.db.select().from(persons)
  const linked = async () => (await profiles()).find(({ id }) => id !== personId)
  const saved = () => `${path()}?gedaan=bewaard#resultaat`

  it('makes a profile with only a family name and links the player', async () => {
    await logIn('editor')

    expect(await to(submitNewProfile(matchId, rowId, start, fill({ achternaam: 'Smit' })))).toBe(saved())

    const made = await linked()

    expect(made).toMatchObject({ birthDate: null, familyName: 'Smit', name: 'Smit', nameSource: 'redactie' })
    expect(await person()).toBe(made!.id)
  })

  it('keeps a birth year with its precision, as the editors’', async () => {
    await logIn('editor')

    await to(submitNewProfile(matchId, rowId, start, fill({ achternaam: 'Smit', geboren: '1970' })))

    expect(await linked()).toMatchObject({
      birthDate: '1970-01-01',
      birthDatePrecision: 'year',
      birthDateSource: 'manual',
    })
  })

  it('asks who it is when the name exists, and makes nothing until the editor says', async () => {
    await logIn('editor')
    const data = () => fill({ achternaam: 'Vries', tussenvoegsel: 'de', voornaam: 'Jan' })

    const state = await submitNewProfile(matchId, rowId, start, data())

    expect(state.errors.wie).toContain('Er is al een profiel met deze naam.')
    expect(state.options.map(({ value }) => value)).toEqual([String(personId), `nieuw:${personId}`])
    expect(await profiles()).toHaveLength(1)
    expect(await person()).toBeNull()

    const other = data()
    other.set('wie', `nieuw:${personId}`)

    expect(await to(submitNewProfile(matchId, rowId, state, other))).toBe(saved())
    expect(await profiles()).toHaveLength(2)
    expect(await person()).not.toBe(personId)

    // The same form again asks about the profile it made, and makes no third.
    const again = await submitNewProfile(matchId, rowId, state, other)

    expect(again.options).toHaveLength(3)
    expect(await profiles()).toHaveLength(2)
  })

  it('links the existing profile the editor chooses', async () => {
    await logIn('editor')

    expect(await to(submitNewProfile(matchId, rowId, start, fill({ wie: String(personId) })))).toBe(saved())
    expect(await person()).toBe(personId)
    expect(await profiles()).toHaveLength(1)
  })

  it('leaves the links of other names as they are', async () => {
    await logIn('editor')
    const [other] = await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: false, personId, place: 2, sourceName: 'Jansen', starter: true })
      .$returningId()

    await to(submitNewProfile(matchId, rowId, start, fill({ achternaam: 'Smit' })))

    const rows = await database.db.select().from(matchAppearances).where(eq(matchAppearances.id, other!.id))

    expect(rows[0]?.personId).toBe(personId)
  })

  it('links a scorer without a line-up', async () => {
    await logIn('editor')
    await database.db.delete(matchReports)
    await database.db.delete(matchAppearances)
    const [goal] = await database.db
      .insert(matchGoals)
      .values({ matchId, ours: false, sourceName: 'Smit' })
      .$returningId()

    expect(await to(submitNewScorerProfile(matchId, goal!.id, start, fill({ achternaam: 'Smit' })))).toBe(
      `${path()}?gedaan=bewaard-doelpunt#resultaat`,
    )
    expect((await database.db.select().from(matchGoals))[0]?.personId).toBe((await linked())!.id)
  })

  it('gives each field its own error and writes nothing', async () => {
    await logIn('editor')

    const state = await submitNewProfile(matchId, rowId, start, fill({ geboren: 'vroeger' }))

    expect(Object.keys(state.errors).sort()).toEqual(['achternaam', 'geboren'])
    expect(state.values.geboren).toBe('vroeger')
    expect(await profiles()).toHaveLength(1)
  })

  it('keeps the question about the name and its answer next to the error of a field', async () => {
    await logIn('editor')
    const data = () => fill({ achternaam: 'Vries', tussenvoegsel: 'de', voornaam: 'Jan' })
    const asked = await submitNewProfile(matchId, rowId, start, data())
    const wrong = data()
    wrong.set('wie', `nieuw:${personId}`)
    wrong.set('geboren', 'vroeger')

    const state = await submitNewProfile(matchId, rowId, asked, wrong)

    expect(state.options).toEqual(asked.options)
    expect(state.who).toBe(`nieuw:${personId}`)
    expect(await profiles()).toHaveLength(1)
  })

  it('says so when the row is gone, and is only for who may edit the report', async () => {
    await logIn('editor')

    expect(await to(submitNewProfile(matchId, 999_999, start, fill({ achternaam: 'Smit' })))).toBe(
      `${path()}?gedaan=weg#resultaat`,
    )

    jar.clear()
    await database.pool.query('DELETE FROM audit_log')
    await database.db.delete(adminUsers)
    await logIn('author')

    await expect(submitNewProfile(matchId, rowId, start, fill({ achternaam: 'Smit' }))).rejects.toThrow('not found')
    expect(await profiles()).toHaveLength(1)
  })
})
