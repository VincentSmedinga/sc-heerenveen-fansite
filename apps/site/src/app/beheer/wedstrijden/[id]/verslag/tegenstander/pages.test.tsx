import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { saveOpponentChoice } from '@fansite/db/opponent-choices'
import { adminUsers, matchAppearances, matches, matchGoals, matchReports, persons } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'

import OpponentsPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let userId: number
let matchId: number
let clubId: number
let rowId: number
let personId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const addMatch = async (day: string) => {
  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: false,
      kickoffAt: new Date(`${day}T17:45:00Z`),
      matchDate: day,
      opponent: 'N.E.C.',
      round: `Speelronde ${day.slice(-2)}`,
      season: '2026/27',
      status: 'played',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  await database.db.insert(matchReports).values({ matchId: inserted!.id, status: 'klaar' })

  return { clubId: values!.clubId, id: inserted!.id }
}
const addRow = async (match: number, name: string, place = 1) => {
  const [row] = await database.db
    .insert(matchAppearances)
    .values({ matchId: match, ours: false, place, sourceName: name, starter: true })
    .$returningId()

  return row!.id
}

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM opponent_person_choices')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  ;({ clubId, id: matchId } = await addMatch('2026-10-31'))
  rowId = await addRow(matchId, 'De Vries')
  await addRow(matchId, 'Onbekende', 2)
  const [person] = await database.db
    .insert(persons)
    .values({ birthDate: '2000-03-04', birthDatePrecision: 'day', name: 'Jan de Vries' })
    .$returningId()

  personId = person!.id
})

const page = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await OpponentsPage({
      params: Promise.resolve({ id: String(matchId) }),
      searchParams: Promise.resolve(searchParams),
    }),
  )
const radios = (html: string) =>
  [...html.matchAll(/type="radio" name="persoon"(?: checked="")? value="([^"]*)"/g)].map(([, value]) => value)

describe('the screen with the opponent’s players (#2356)', () => {
  it('asks for an editor and keeps itself out of search engines', async () => {
    await page()

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('lists each player with the person or "geen persoon", and who chose', async () => {
    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId, userId })

    const html = await page()

    expect(html).toContain('De Vries: Jan de Vries')
    expect(html).toContain('Onbekende: geen persoon')
    expect(html.match(/Gekozen door de redactie/g)).toHaveLength(1)
    expect(html).toContain('Kies de persoon voor De Vries')
    expect(html).toContain('Kies de persoon voor Onbekende')
    expect(radios(html)).toEqual([])
  })

  it('finds a person by name with what tells namesakes apart, without accents', async () => {
    await database.db.insert(matchGoals).values({ matchId, ours: false, personId, sourceName: 'De Vries' })

    const html = await page({ rij: String(rowId), zoek: 'vríes' })

    expect(html).toContain('1 persoon gevonden met “vríes”.')
    expect(html).toContain('Geboren 4 maart 2000. Tegen ons voor N.E.C.')
    expect(html).not.toContain('N.E.C..')
    expect(radios(html)).toEqual([String(personId), 'geen'])
    expect(html).toContain('Bewaar de keuze voor De Vries')
    expect(html).not.toContain('Laat de import weer kiezen')
  })

  it('lists ten persons and asks for a longer name when more are found', async () => {
    await database.db.insert(persons).values(Array.from({ length: 10 }, (_, index) => ({ name: `Vries ${index}` })))

    const html = await page({ rij: String(rowId), zoek: 'vries' })

    expect(html).toContain('11 personen gevonden met “vries”. Je ziet de eerste 10: zoek op een langere naam.')
    expect(radios(html)).toHaveLength(11)
  })

  it('says when nothing is found, and still offers nobody', async () => {
    const html = await page({ rij: String(rowId), zoek: 'xyz' })

    expect(html).toContain('Niemand gevonden met “xyz”.')
    expect(radios(html)).toEqual(['geen'])
  })

  it('names the other matches of the club with the same name before saving', async () => {
    const other = await addMatch('2026-11-14')

    await addRow(other.id, 'de vries')

    const html = await page({ rij: String(rowId) })

    expect(html).toContain('De keuze geldt ook in deze wedstrijden met dezelfde naam bij N.E.C.:')
    expect(html).toContain('14 november 2026')
  })

  it('fills in an editor’s choice and offers to let the import choose again', async () => {
    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId: null, userId })

    const html = await page({ rij: String(rowId) })

    expect(html).toContain('name="persoon" checked="" value="geen"')
    expect(html).toContain('Laat de import weer kiezen voor De Vries')
  })

  it('says what the last action did', async () => {
    expect(await page({ gedaan: 'bewaard' })).toContain('De keuze is bewaard.')
  })
})
