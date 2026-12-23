import type { TestDatabase } from '@fansite/db/test-database'

import { persons, personSlugs, players } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PlayerIntroduction } from '#src/player-introductions'

import IntroductionsPage, { metadata } from './page'

const { introductions, requireRole } = vi.hoisted(() => ({
  introductions: {} as Record<string, PlayerIntroduction>,
  requireRole: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('#src/player-introductions', () => ({ playerIntroductions: introductions }))

let database: TestDatabase

const current = seasonOf(new Date())

const addPlayer = async (
  givenName: string,
  familyName: string,
  slugs: string[],
  { inSquad = true, season = '2001/02' } = {},
) => {
  const name = `${givenName} ${familyName}`
  const [{ insertId: personId }] = await database.db
    .insert(persons)
    .values({ familyName, givenName, name, slug: slugs[0] })

  await database.db.insert(personSlugs).values(slugs.map((slug) => ({ personId, slug })))
  await database.db.insert(players).values({ inSquad, personId, searchTerm: familyName, season, sourceName: name })

  return personId
}

const text = (round: number, words: string) => ({ factsHash: 'a'.repeat(64), round, text: words })
const show = async () => renderToStaticMarkup(await IntroductionsPage())

beforeAll(async () => {
  database = await createTestDatabase()
  await addPlayer('Piet', 'Zwaluw', ['piet-zwaluw'])
  await addPlayer('Klaas', 'Aalscholver', ['klaas-aalscholver'], { inSquad: true, season: current })
  const jan = await addPlayer('Jan', 'Meeuw', ['jan-meeuw-nu', 'jan-meeuw'])

  // He was in the squad of an earlier season and has left the one of now.
  await database.db
    .insert(players)
    .values({ inSquad: false, personId: jan, searchTerm: 'Meeuw', season: current, sourceName: 'Jan Meeuw' })
  // Out of the squad with nothing of his season, so he has no page (issue 2412).
  await addPlayer('henk', 'stern', ['henk-stern'], { inSquad: false })
})

afterAll(async () => {
  await database?.drop()
})

describe('the page with the introductions', () => {
  it('asks for an editor and keeps search engines away', async () => {
    requireRole.mockRejectedValueOnce(new Error('not found'))

    await expect(IntroductionsPage()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('shows the newest round first, its players by family name and each whole text', async () => {
    Object.assign(introductions, {
      'henk-stern': text(3, 'Verzonnen tekst over Henk.'),
      'jan-meeuw': text(7, 'Verzonnen tekst over Jan.'),
      'klaas-aalscholver': text(12, 'Verzonnen tekst over Klaas.'),
      'niemand-hier': text(7, 'Verzonnen tekst zonder speler.'),
      'piet-zwaluw': text(12, 'Verzonnen tekst over Piet.'),
    })

    const html = await show()
    const headings = [...html.matchAll(/<h([23])[^>]*>(.*?)<\/h\1>/gu)].map(
      ([, level, inner]) => `h${level} ${(inner ?? '').replaceAll(/<[^>]*>/gu, '')}`,
    )

    expect(headings).toEqual([
      'h2 Ronde 12: 2 teksten',
      'h3 Klaas Aalscholver',
      'h3 Piet Zwaluw',
      'h2 Ronde 7: 2 teksten',
      'h3 Jan Meeuw',
      'h3 niemand-hier',
      'h2 Ronde 3: 1 tekst',
      'h3 Henk stern',
    ])
    for (const { text: whole } of Object.values(introductions)) {
      expect(html).toContain(whole)
    }
    expect(html).toContain('href="#ronde-12"')
    expect(html).toContain('id="ronde-7"')
    // A text under an old address leads to the page of now.
    expect(html).toContain('href="/spelers/jan-meeuw-nu"')
    expect(html).not.toContain('href="/spelers/niemand-hier"')
    expect(html).not.toContain('href="/spelers/henk-stern"')
    // Only the player in the squad of now: Jan played this season and has left.
    expect(html.match(/In de huidige selectie/gu)).toHaveLength(1)
    expect(html.indexOf('In de huidige selectie')).toBeLessThan(html.indexOf('Piet Zwaluw'))
  })

  it('says so when there is no text', async () => {
    for (const key of Object.keys(introductions)) delete introductions[key]

    expect(await show()).toContain('Er zijn nog geen inleidingen.')
  })
})
