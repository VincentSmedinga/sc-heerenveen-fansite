import type { TestDatabase } from '@fansite/db/test-database'

import { persons, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import MissingShirtNumbersPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId: 1 })
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
})

const page = async () => renderToStaticMarkup(await MissingShirtNumbersPage()).replaceAll('<!-- -->', '')

const add = async (season: string, name: string, shirtNumber: null | number, values = {}) => {
  const [{ insertId }] = await database.db
    .insert(players)
    .values({ searchTerm: name, season, shirtNumber, sourceName: name, ...values })

  return insertId
}

const profile = async (name: string) => (await database.db.insert(persons).values({ name }))[0].insertId

describe('the page with the missing shirt numbers', () => {
  it('is for an editor only and tells search engines to stay away', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(page()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('counts a season with exactly half of the numbers, and not one with fewer', async () => {
    await add('2004/05', 'Jan Half', 1)
    await add('2004/05', 'Piet Half', null)
    await add('2003/04', 'Kees Weinig', 1)
    await add('2003/04', 'Wim Weinig', null)
    await add('2003/04', 'Arie Weinig', null)

    const html = await page()

    expect(html).toContain('Piet Half')
    expect(html).toContain('1 nummer ontbreekt')
    expect(html).not.toContain('Weinig')
    expect(html).not.toContain('2003/04')
  })

  it('counts a player out of the squad, in the half and in the list, newest season first', async () => {
    await add('2004/05', 'Jan Binnen', 1)
    await add('2004/05', 'Piet Vertrokken', null, { inSquad: false })
    await add('2005/06', 'Kees Vertrokken', 2, { inSquad: false })
    await add('2005/06', 'Wim Nieuw', null)

    const html = await page()

    expect([...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gu)].map(([, text]) => text)).toEqual(['2005/06', '2004/05'])
    expect(html).toContain('Piet Vertrokken')
    expect(html).toContain('Wim Nieuw')
  })

  it('orders the players of a season by surname, as the page Spelers does', async () => {
    await add('2004/05', 'Arie Zwart', null, { searchTerm: 'Zwart' })
    await add('2004/05', 'Wim Aalders', null, { searchTerm: 'Aalders' })
    await add('2004/05', 'Jan Een', 1)
    await add('2004/05', 'Piet Twee', 2)

    const html = await page()

    expect(html.indexOf('Wim Aalders')).toBeLessThan(html.indexOf('Arie Zwart'))
  })

  it('leads to the profile with the way back, or without one to the player of the season', async () => {
    const personId = await profile('Jan Profiel')

    await add('2004/05', 'Jan Profiel', null, { personId })
    const alone = await add('2004/05', 'Piet Alleen', null)

    await add('2004/05', 'Kees Nummer', 1)
    await add('2004/05', 'Wim Nummer', 2)

    const html = await page()

    expect(html).toContain('2 nummers ontbreken')
    expect(html).toContain(
      `aria-label="Jan Profiel, 2004/05" href="/beheer/personen/${personId}/rugnummers?terug=%2Fbeheer%2Fspelers%2Fkwaliteit%2Frugnummers"`,
    )
    expect(html).toContain(`aria-label="Piet Alleen, 2004/05" href="/beheer/spelers/${alone}"`)
  })

  it('says that nothing is missing, also after a number is filled in', async () => {
    const id = await add('2004/05', 'Jan Een', null)

    await add('2004/05', 'Piet Twee', 2)
    expect(await page()).toContain('Jan Een')

    await database.db.update(players).set({ shirtNumber: 3 }).where(eq(players.id, id))

    expect(await page()).toContain('In deze seizoenen ontbreekt geen rugnummer.')
  })
})
