import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { addPersonSpelling, readPersonSpellings } from '@fansite/db/person-spellings'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  persons,
  personSpellings,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { submitKeepSpelling } from '#src/app/beheer/spelers/kwaliteit/actions'
import SpellingsPage from '#src/app/beheer/spelers/kwaliteit/schrijfwijzen/page'
import { createAccount } from '#src/beheer/accounts'

import { readSpellingCandidates, readSpellingOffers } from './spelling-candidates'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let matchId: number
let piet: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const addPerson = async (name: string) => {
  const [added] = await database.db.insert(persons).values({ name }).$returningId()

  return added!.id
}
const addRow = async (personId: null | number, sourceName: string, ours = false, place = 1) => {
  await database.db.insert(matchAppearances).values({ matchId, ours, personId, place, sourceName, starter: true })
}

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM persons')
  await database.pool.query('DELETE FROM audit_log')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  const userId = (await database.db.select().from(adminUsers))[0]!.id

  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 0,
      home: true,
      kickoffAt: new Date('2026-09-01T12:00:00Z'),
      matchDate: '2026-09-01',
      opponent: 'Ajax',
      round: 'Speelronde 1',
      season: '2026/27',
      status: 'played',
    },
  ])
  const [match] = await database.db.insert(matches).values(values!).$returningId()

  matchId = match!.id
  await database.db.insert(matchReports).values({ matchId, status: 'klaar' })
  piet = await addPerson('Piet de Smit')
})

describe('the names to keep as a spelling (#2399)', () => {
  it('has each other full name once, over line-ups and goals, with its clubs', async () => {
    await addRow(piet, 'Pieter de Smit')
    await addRow(piet, 'Pieter de Smit', true, 2)
    await database.db.insert(matchGoals).values({ matchId, ours: false, personId: piet, sourceName: 'PIETER DE SMIT' })
    // The same name, a surname alone, and a row without a profile are not in the list.
    await addRow(piet, 'Piét de Smit', false, 3)
    await addRow(piet, 'Smit', false, 4)
    await addRow(null, 'Jan Jansen', false, 5)

    const found = await readSpellingCandidates(database.db)

    expect(
      found.map(({ clubs, name, others, personId }) => ({ clubs, name: name.toLowerCase(), others, personId })),
    ).toEqual([{ clubs: ['Ajax', 'sc Heerenveen'], name: 'pieter de smit', others: false, personId: piet }])
  })

  it('leaves out a spelling the profile has, and says when another profile goes by the name', async () => {
    const other = await addPerson('Pieter de Smit')

    await addRow(piet, 'Pieter de Smit')
    await addRow(piet, 'P. de Smit', false, 2)
    await addPersonSpelling(database.db, { id: piet, name: 'Piet de Smit' }, 'P. de Smit')

    const found = await readSpellingCandidates(database.db)

    expect(found.map(({ name, others }) => [name, others])).toEqual([['Pieter de Smit', true]])
    expect(await readSpellingOffers(database.db, 'Pieter de Smit', [{ id: piet, name: 'Piet de Smit' }])).toEqual([
      { others: true, personId: piet },
    ])
    expect(await readSpellingOffers(database.db, 'Pieter de Smit', [{ id: other, name: 'Pieter de Smit' }])).toEqual([])
    expect(await readSpellingOffers(database.db, 'P. de Smit', [{ id: piet, name: 'Piet de Smit' }])).toEqual([])
    expect(await readSpellingOffers(database.db, 'Smit', [{ id: piet, name: 'Piet de Smit' }])).toEqual([])
  })

  it('shows a button that names the name and the profile, and keeps the spelling with it', async () => {
    await addRow(piet, 'Pieter de Smit')
    const page = async (searchParams: Record<string, string> = {}) =>
      renderToStaticMarkup(await SpellingsPage({ searchParams: Promise.resolve(searchParams) }))

    expect(await page()).toContain('Bewaar ‘Pieter de Smit’ als schrijfwijze van Piet de Smit</button>')

    const url = await submitKeepSpelling(piet, 'Pieter de Smit').catch((error: Error) => error.message)

    expect(url).toBe(
      `redirect to /beheer/spelers/kwaliteit/schrijfwijzen?profiel=${piet}&schrijfwijze=pieter+de+smit#resultaat`,
    )
    expect((await readPersonSpellings(database.db, piet)).map((one) => one.name)).toEqual(['Pieter de Smit'])
    expect((await database.db.select().from(auditLog)).map((row) => row.action)).toEqual(['person.edit'])

    const after = await page({ profiel: String(piet), schrijfwijze: 'pieter de smit' })

    expect(after).toContain('‘Pieter de Smit’ staat nu bij de schrijfwijzen van Piet de Smit.')
    expect(after).toContain('Er zijn geen schrijfwijzen om na te kijken.')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })

  it('changes nothing for a surname, or for who may not link', async () => {
    const url = await submitKeepSpelling(piet, 'Smit').catch((error: Error) => error.message)

    expect(url).toBe('redirect to /beheer/spelers/kwaliteit/schrijfwijzen?fout=niet-bewaard#resultaat')

    requireRole.mockRejectedValue(new Error('not found'))

    await expect(submitKeepSpelling(piet, 'Pieter de Smit')).rejects.toThrow('not found')
    expect(await database.db.select().from(personSpellings)).toEqual([])
  })
})
