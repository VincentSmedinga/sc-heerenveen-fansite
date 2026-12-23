import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { saveOpponentChoice, saveScorerChoice } from '@fansite/db/opponent-choices'
import {
  adminUsers,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  persons,
  personSpellings,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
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
  await database.pool.query('DELETE FROM opponent_scorer_choices')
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
// The text as read out: what is hidden from a screen reader out, a heading marked with `##`.
const read = (html: string) =>
  html
    .replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')
    .replace(/<h3[^>]*>/g, ' ## ')
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('<!-- -->', '')
    .replace(/\s+/g, ' ')
const radios = (html: string) =>
  [...html.matchAll(/type="radio" name="persoon"(?: checked="")? value="([^"]*)"/g)].map(([, value]) => value)

describe('the screen with the opponent’s players (#2356)', () => {
  it('asks for an editor and keeps itself out of search engines', async () => {
    await page()

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('groups the players by what still has to be done, with the number', async () => {
    await addRow(matchId, 'Nobody Knows', 3)
    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId, userId })
    await saveOpponentChoice(database.db, { clubId, name: 'Nobody Knows', personId: null, userId })

    const text = read(await page())
    const headings = ['Nog niet gekoppeld (1)', 'Gekoppeld (1)', 'Geen profiel (1)']

    expect(headings.map((heading) => text.indexOf(`## ${heading}`))).toEqual(
      headings.map((heading) => text.indexOf(`## ${heading}`)).toSorted((a, b) => a - b),
    )
    expect(text).toContain('## Nog niet gekoppeld (1) Koppel Onbekende')
    expect(text).toContain('## Gekoppeld (1) Wijzig Jan de Vries door de redactie')
    expect(text).toContain('## Geen profiel (1) Wijzig Nobody Knows')
    expect(text).not.toContain('Nobody Knows door de redactie')
  })

  it('offers a box per profile to keep another full name, unchecked (#2399)', async () => {
    const row = await addRow(matchId, 'Johan de Vries', 3)
    const html = await page({ rij: String(row), zoek: 'vries' })

    expect(html).toContain('Bewaar ‘Johan de Vries’ als schrijfwijze van Jan de Vries. Dat geldt bij elke club.')
    expect(html).toContain(`type="checkbox" name="bewaar" value="${personId}"`)
    expect(html).not.toContain('checked=""')
    // One word is no full name.
    const single = await addRow(matchId, 'Vries', 4)

    expect(await page({ rij: String(single), zoek: 'vries' })).not.toContain('name="bewaar"')
  })

  it('leaves out an empty group', async () => {
    const html = await page()

    expect(html).toContain('Nog niet gekoppeld (2)')
    expect(html).not.toContain('Gekoppeld (')
    expect(html).not.toContain('Geen profiel')
    expect(radios(html)).toEqual([])
    expect(html).toContain('Koppel de spelers van N.E.C. aan hun profiel.')
    expect(html).not.toContain('Kies de persoon voor')
  })

  it('shows a linked player only under the name of the profile, which is the link', async () => {
    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.id, rowId))

    const html = await page()

    expect(read(html)).toContain('Wijzig Jan de Vries')
    expect(read(html)).not.toContain('Wijzig De Vries')
    expect(read(html)).not.toContain('door de redactie')
    expect(html).toContain(`?rij=${rowId}`)
  })

  it('keeps the name of the line-up for a profile without a name', async () => {
    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.id, rowId))
    await database.db.update(persons).set({ name: '' }).where(eq(persons.id, personId))

    expect(read(await page())).toContain('Wijzig De Vries')
  })

  it('names the spelling of the source only behind the link, when it differs', async () => {
    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.id, rowId))

    const differs = read(await page({ rij: String(rowId) }))

    expect(differs).toContain('Jan de Vries koppelen')
    expect(differs).toContain('De bron schrijft: De Vries.')
    expect(read(await page())).not.toContain('De bron schrijft')

    await database.db.update(persons).set({ name: 'De Vries' }).where(eq(persons.id, personId))

    expect(await page({ rij: String(rowId) })).not.toContain('De bron schrijft')
  })

  it('says before the search who is linked now', async () => {
    const before = (html: string) => {
      const text = read(html)

      return text.slice(text.indexOf(' koppelen '), text.indexOf('Zoek een profiel op naam'))
    }

    expect(before(await page({ rij: String(rowId) }))).toContain('Nog niet gekoppeld.')

    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.id, rowId))

    expect(before(await page({ rij: String(rowId) }))).toContain(
      'Nu gekoppeld aan het profiel van Jan de Vries. Geboren 4 maart 2000.',
    )

    await saveOpponentChoice(database.db, { clubId, name: 'De Vries', personId: null, userId })

    expect(before(await page({ rij: String(rowId) }))).toContain('De redactie koos: heeft geen profiel.')
  })

  it('finds a person by name with what tells namesakes apart, without accents', async () => {
    await database.db.insert(matchGoals).values({ matchId, ours: false, personId, sourceName: 'De Vries' })

    const html = await page({ rij: String(rowId), zoek: 'vríes' })

    expect(html).toContain('1 profiel gevonden met “vríes”.')
    expect(html).toContain('Geboren 4 maart 2000. Tegen ons voor N.E.C.')
    expect(html).not.toContain('N.E.C..')
    expect(radios(html)).toEqual([String(personId), 'geen'])
    expect(html).toContain('Bewaar de keuze voor De Vries')
    expect(html).not.toContain('Laat de import weer kiezen')
  })

  it('lists ten profiles and asks for a longer name when more are found', async () => {
    await database.db.insert(persons).values(Array.from({ length: 10 }, (_, index) => ({ name: `Vries ${index}` })))

    const html = await page({ rij: String(rowId), zoek: 'vries' })

    expect(html).toContain('11 profielen gevonden met “vries”. Je ziet de eerste 10: zoek op een langere naam.')
    expect(radios(html)).toHaveLength(11)
  })

  it('finds a profile by a spelling and says which (#2398)', async () => {
    const [{ insertId }] = await database.db.insert(persons).values({ name: 'Jan Verzonnen' })

    await database.db
      .insert(personSpellings)
      .values({ name: 'Johnny Verzonnen', nameKey: 'johnny verzonnen', personId: insertId })

    const html = await page({ rij: String(rowId), zoek: 'johnny' })

    expect(html).toContain('1 profiel gevonden met “johnny”.')
    expect(html).toContain('Ook gespeld als Johnny Verzonnen.')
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

describe('the card with the scorers who are in no line-up (#2392)', () => {
  const addGoal = async (sourceName: string, values: Partial<typeof matchGoals.$inferInsert> = {}) => {
    const [added] = await database.db
      .insert(matchGoals)
      .values({ matchId, ours: false, sourceName, ...values })
      .$returningId()

    return added!.id
  }

  it('names each scorer once with the minutes, and leaves out who is on the line-up', async () => {
    await addGoal('Sibbing', { minute: 80 })
    await addGoal('Sibbing', { minute: 12 })
    await addGoal('Eigen', { minute: 45, ours: true, ownGoal: true, stoppageMinutes: 2 })
    await addGoal('De Vries', { appearanceId: rowId, minute: 3 })
    await addGoal('Ons', { minute: 5, ours: true })

    const text = read(await page())

    expect(text).toContain('Doelpuntenmakers van N.E.C.')
    expect(text).toContain('Koppel Sibbing 12’, 80’')
    expect(text).toContain('Koppel Eigen 45+2’, eigen doelpunt')
    expect(text).not.toContain('3’')
    expect(text).not.toContain('Koppel Ons')
  })

  it('is the only card without a line-up, and is not there without such a goal', async () => {
    expect(await page()).not.toContain('Doelpuntenmakers van')

    await database.db.delete(matchAppearances)
    await addGoal('Sibbing')

    const html = await page()

    expect(html).toContain('Doelpuntenmakers van N.E.C.')
    expect(html).not.toContain('Opstelling van')
  })

  it('shows a linked scorer under the profile, and groups a choice', async () => {
    await addGoal('J. de Vries', { personId })
    await addGoal('Nobody')
    await saveScorerChoice(database.db, { matchId, name: 'Nobody', personId: null, userId })

    const text = read(await page())

    expect(text).toContain('## Gekoppeld (1) Wijzig Jan de Vries')
    expect(text).toContain('## Geen profiel (1) Wijzig Nobody')
  })

  it('opens the chooser of a scorer, which speaks of this match only', async () => {
    const goalId = await addGoal('J. de Vries', { personId })

    await addRow((await addMatch('2026-11-14')).id, 'J. de Vries')

    const html = await page({ doelpunt: String(goalId) })

    expect(read(html)).toContain('Nu gekoppeld aan het profiel van Jan de Vries.')
    expect(read(html)).toContain('De bron schrijft: J. de Vries.')
    expect(html).toContain('De keuze geldt voor de doelpunten met deze naam in deze wedstrijd.')
    expect(html).not.toContain('14 november')
    expect(html).toContain(`value="${goalId}" name="doelpunt"`)
    expect(html).not.toContain('Laat de import weer kiezen')
  })

  it('opens the chooser of a scorer with any of his goals (#2396)', async () => {
    await addGoal('J. de Vries', { minute: 12, personId })
    const later = await addGoal('J. de Vries', { minute: 80, personId })

    expect(read(await page({ doelpunt: String(later) }))).toContain('Nu gekoppeld aan het profiel van Jan de Vries.')
  })
})

describe('a new profile on the screen (#2397)', () => {
  it('offers a form with the name of the line-up, without a page of Wikipedia', async () => {
    const html = await page({ rij: String(rowId) })

    expect(html).toContain('Nieuw profiel maken')
    expect(html).toContain('name="achternaam"')
    expect(html).toMatch(/name="achternaam"[^>]*value="De Vries"|value="De Vries"[^>]*name="achternaam"/u)
    expect(html).toContain('name="geboren"')
    expect(html).not.toContain('name="wikipedia"')
    expect(html).toContain('Maak een profiel voor De Vries en koppel')
  })

  it('links to the profile that is linked', async () => {
    await database.db.update(matchAppearances).set({ personId }).where(eq(matchAppearances.id, rowId))

    const html = await page({ rij: String(rowId) })

    expect(html).toContain(`href="/beheer/personen/${personId}?terug=`)
    expect(html).toContain('Profiel van Jan de Vries')
  })

  it('tells namesakes apart by their number when nothing else differs', async () => {
    const [other] = await database.db.insert(persons).values({ name: 'Jan de Vries' }).$returningId()

    const html = await page({ rij: String(rowId), zoek: 'vries' })

    expect(html).toContain(`Jan de Vries (profiel ${personId})`)
    expect(html).toContain(`Jan de Vries (profiel ${other!.id})`)
    expect(html).toContain('Verder weten we niets van dit profiel.')
  })
})
