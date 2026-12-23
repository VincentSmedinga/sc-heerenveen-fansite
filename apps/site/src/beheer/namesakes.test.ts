import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { matchAppearances, matches, matchGoals, matchReports, persons, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import NamesPage from '#src/app/beheer/spelers/kwaliteit/namen/page'

import { countNameGroups, findNamesakes, findSameNames } from './namesakes'
import { describeDetails, readPersonDetails } from './person-details'
import { findMerge, mergePersons } from './person-merge'

let database: TestDatabase

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole: vi.fn() }))

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
})

const addPerson = async (name: null | string, values: Partial<typeof persons.$inferInsert> = {}) => {
  const [added] = await database.db
    .insert(persons)
    .values({ name, ...values })
    .$returningId()

  return added!.id
}
const addMatch = async (season: string, opponent = 'Ajax') => {
  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 0,
      home: true,
      kickoffAt: new Date(`${season.slice(0, 4)}-09-01T12:00:00Z`),
      matchDate: `${season.slice(0, 4)}-09-01`,
      opponent,
      round: 'Speelronde 1',
      season,
      status: 'played',
    },
  ])
  const [added] = await database.db.insert(matches).values(values!).$returningId()

  await database.db.insert(matchReports).values({ matchId: added!.id, status: 'klaar' })

  return added!.id
}
const detailsOf = async (id: number) => describeDetails((await readPersonDetails(database.db, [id])).get(id)!)

describe('what tells a profile apart (#2397)', () => {
  it('names the birth date, the clubs against us with seasons and the seasons with us', async () => {
    const id = await addPerson('Piet Smit', { birthDate: '1970-01-01', birthDatePrecision: 'year' })

    await database.db.insert(matchAppearances).values({
      matchId: await addMatch('2001/02'),
      ours: false,
      personId: id,
      place: 1,
      sourceName: 'Smit',
      starter: true,
    })
    await database.db
      .insert(matchGoals)
      .values({ matchId: await addMatch('2002/03'), ours: false, personId: id, sourceName: 'Smit' })
    await database.db
      .insert(players)
      .values({ personId: id, searchTerm: 'Smit', season: '2004/05', sourceName: 'Piet Smit' })

    expect(await detailsOf(id)).toBe(
      'Geboren 1970. Tegen ons voor Ajax (2001/02, 2002/03). Bij sc Heerenveen in 2004/05.',
    )
  })

  it('names the matches of a profile of which nothing else is known', async () => {
    const id = await addPerson('Piet Smit')

    await database.db
      .insert(matchGoals)
      .values({ matchId: await addMatch('2001/02'), ours: true, personId: id, sourceName: 'Smit' })

    expect(await detailsOf(id)).toContain('In de wedstrijden sc Heerenveen - Ajax')
  })
})

describe('profiles with the same name (#2397)', () => {
  it('finds the profiles of a name, capitals and accents aside, also by the title', async () => {
    const one = await addPerson('Piet Smit')
    const two = await addPerson(null, { wikipediaPage: 'Piet Smít (1970)' })

    await addPerson('Klaas Smit')

    expect((await findNamesakes(database.db, 'piet smit')).map(({ id }) => id)).toEqual([one, two])
  })

  it('lists each group and leaves out two the owner said are different people', async () => {
    const one = await addPerson('Piet Smit', { wikipediaPage: 'Piet Smit (1970)' })
    const two = await addPerson('Piet Smit', { wikipediaPage: 'Piet Smit (1980)' })
    const differ = [['Piet Smit (1970)', 'Piet Smit (1980)']]

    await addPerson('Klaas Smit')

    expect((await findSameNames(database.db, [])).map((group) => group.map(({ id }) => id))).toEqual([[one, two]])
    expect(await findSameNames(database.db, differ)).toEqual([])

    await addPerson('Piet Smit')

    expect((await findSameNames(database.db, differ))[0]).toHaveLength(3)
  })

  it('merges two profiles without a season with us', async () => {
    const one = await addPerson('Piet Smit')
    const two = await addPerson('Piet Smit')

    await database.db.insert(matchAppearances).values({
      matchId: await addMatch('2001/02'),
      ours: false,
      personId: two,
      place: 1,
      sourceName: 'Smit',
      starter: true,
    })

    expect(await findMerge(database.db, two, one, one)).toMatchObject({ kept: { id: one }, other: { id: two } })

    await mergePersons(database.db, null as unknown as number, { keptId: one, otherId: two })

    expect((await database.db.select().from(persons)).map(({ id }) => id)).toEqual([one])
    expect((await database.db.select().from(matchAppearances))[0]?.personId).toBe(one)
  })
})

describe('the card "Profielen met dezelfde naam" (#2397)', () => {
  it('shows each profile with what tells it apart, and leads to the merge', async () => {
    const one = await addPerson('Piet Smit', { birthDate: '1970-01-01', birthDatePrecision: 'year' })
    const two = await addPerson('Piet Smit')

    const html = renderToStaticMarkup(await NamesPage())

    expect(html).toContain('Profielen met dezelfde naam')
    expect(html).toContain(`href="/beheer/personen/${one}"`)
    expect(html).toContain('Geboren 1970.')
    expect(html).toContain(`href="/beheer/spelers/samenvoegen?met=${two}&amp;persoon=${one}"`)
  })
})

describe('countNameGroups (#2415)', () => {
  it('counts nothing without groups', async () => {
    await addPerson('Jan Jansen', { wikipediaPage: 'Jan Jansen' })

    expect(await countNameGroups(database.db, [])).toBe(0)
  })

  it('counts a group of each list, and groups with a person in common once', async () => {
    // Alike on Wikipedia only: the names differ.
    await addPerson('Piet A', { wikipediaPage: 'Piet-Jan' })
    await addPerson('Piet B', { wikipediaPage: 'Piet Jan' })
    // The same name only: no titles.
    await addPerson('Klaas Vaak')
    await addPerson('Klaas Vaak')
    expect(await countNameGroups(database.db, [])).toBe(2)

    // In both lists, and a third profile with the name that is in one of them only.
    await addPerson('Henk Vos', { wikipediaPage: 'Henk Vos' })
    await addPerson('Henk Vos', { wikipediaPage: 'henk vos' })
    await addPerson('Henk Vos')

    expect(await countNameGroups(database.db, [])).toBe(3)
  })
})
