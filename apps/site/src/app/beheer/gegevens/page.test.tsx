import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, auditLog, matches, squadCompleteness } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { recordAction } from '#src/beheer/audit-log'
import { addQualitySeason } from '#src/beheer/quality-fixtures'
import { legendsOf } from '#src/test-legend'

import SeasonPage from '../wedstrijden/kwaliteit/[seizoen]/page'
import DataPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
}))

let database: TestDatabase
let userId: number

beforeAll(async () => {
  vi.useFakeTimers({ now: new Date('2026-12-30T12:00:00Z'), toFake: ['Date'] })
  database = await createTestDatabase()
  await addQualitySeason(database.db)
  const [{ insertId }] = await database.db.insert(adminUsers).values({ email: 'redactie@example.org', role: 'editor' })
  userId = insertId
})

afterAll(async () => {
  vi.useRealTimers()
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId: 1 })
  await database.db.delete(auditLog)
  await database.db.delete(squadCompleteness)
})

const page = async () => renderToStaticMarkup(await DataPage())

const section = (html: string, id: string) =>
  new RegExp(`<section[^>]*aria-labelledby="${id}".*?</section>`, 's').exec(html)?.[0] ?? ''

const rowOf = (html: string, season: string) =>
  new RegExp(`<tr><th scope="row">(?:(?!</tr>).)*?>${season}<.*?</tr>`, 's').exec(html)?.[0] ?? ''

describe('Voetbal › Gegevens (issue 3061)', () => {
  it('is for an editor only, and stays out of search engines', async () => {
    await page()

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(metadata.title).toBe('Gegevens')
  })

  it('has a link with what is missing for each of the five lists', async () => {
    const lists = section(await page(), 'werklijsten-kop')
    const rows = [...lists.matchAll(/<a [^>]*href="([^"]+)">([^<]+)<\/a><p[^>]*>([^<]+)<\/p>/g)].map(
      ([, href, name, note]) => [href, name, note],
    )

    expect(rows.map(([href]) => href)).toEqual([
      '/beheer/wedstrijden/kwaliteit',
      '/beheer/spelers/kwaliteit/personen',
      '/beheer/spelers/kwaliteit/namen',
      '/beheer/stadions/kwaliteit',
      '/beheer/clubs/kwaliteit',
    ])
    expect(rows[0]![2]).toMatch(/^\d+ ontbrekende gegevens$/)
    expect(rows[1]![2]).toBe('niets ontbreekt')
    expect(rows[2]![2]).toBe('niets na te kijken')
    expect(rows[3]![2]).toBe('2 zonder Wikidata-nummer, 2 zonder coördinaten, 2 zonder adres, 1 zonder thuisveld')
    expect(rows[4]![2]).toBe('6 clubs')
  })

  it('counts what an account changed since Monday, each thing once, without the importer', async () => {
    const monday = new Date('2026-12-28T08:00:00Z')

    await recordAction(database.db, { action: 'item.hide', itemId: 1, userId }, monday)
    await recordAction(database.db, { action: 'item.hide', itemId: 2, userId }, monday)
    await recordAction(database.db, { action: 'match.edit', itemId: 7, userId }, monday)
    await recordAction(database.db, { action: 'match.edit', itemId: 7, userId }, monday)
    await recordAction(database.db, { action: 'item.hide', itemId: 3, userId: null }, monday)
    // Sunday 27 December 23:59 in the Netherlands is last week.
    await recordAction(database.db, { action: 'item.approve', itemId: 4, userId }, new Date('2026-12-27T22:59:00Z'))

    const week = section(await page(), 'deze-week-kop')

    expect([...week.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, row]) => row!.replaceAll(/<[^>]+>/g, ''))).toEqual([
      'Koppen verborgen 2',
      'Wedstrijden aangepast 1',
    ])
  })

  it('counts one thing once when its actions have different names', async () => {
    const monday = new Date('2026-12-28T08:00:00Z')

    for (const action of ['match.edit', 'quote.add', 'report.hide', 'club.edit', 'club-name.save'] as const) {
      await recordAction(database.db, { action, itemId: 7, userId }, monday)
    }
    for (const action of ['ground.edit', 'ground-name.save'] as const) {
      await recordAction(database.db, { action, itemId: 7, userId }, monday)
    }
    // Its number is of a club, so it is not the ground with number 7.
    await recordAction(database.db, { action: 'home-ground.save', itemId: 7, userId }, monday)

    const week = section(await page(), 'deze-week-kop')

    expect([...week.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, row]) => row!.replaceAll(/<[^>]+>/g, ''))).toEqual([
      'Wedstrijden aangepast 1',
      'Clubs aangepast 1',
      'Stadions aangepast 2',
    ])
  })

  it('says so when nothing was changed this week', async () => {
    expect(section(await page(), 'deze-week-kop')).toContain('Deze week is er nog niets aangepast.')
  })

  it('has a row for each season since 1990/91, the newest first, with a caption and a legend', async () => {
    const html = await page()
    const seasons = [...html.matchAll(/<span class="hf-data-table-long">(\d{4}\/\d{2})</g)].map(([, season]) => season)

    expect(seasons[0]).toBe('2026/27')
    expect(seasons.at(-1)).toBe('1990/91')
    expect(seasons).toHaveLength(37)
    expect(html).toContain('<caption class="hf-visually-hidden">Wat er per seizoen ontbreekt')
    expect(legendsOf(html)).toEqual([
      'Sel: selectie, C compleet, B bijna, D deels, U Uitslag, O Opstelling, D Doelpunten, K Kaarten, T Toeschouwers, S Scheidsrechter',
    ])
  })

  it('says how complete each squad is, with weinig and onbekend as Deels', async () => {
    await database.db.insert(squadCompleteness).values(
      (
        [
          ['2005/06', 'compleet'],
          ['2004/05', 'bijna'],
          ['2003/04', 'weinig'],
          ['2002/03', 'onbekend'],
        ] as const
      ).map(([season, level]) => ({
        bestSource: 'selectie' as const,
        calculatedAt: new Date(),
        checks: [],
        level,
        playerCount: 20,
        probability: 50,
        season,
      })),
    )

    const html = await page()
    const squadOf = (season: string) =>
      /<td[^>]*><span class="hf-data-table-short" aria-hidden="true">.<\/span><span class="hf-data-table-long">(\w+)</.exec(
        rowOf(html, season),
      )?.[1]

    expect(['2005/06', '2004/05', '2003/04', '2002/03', '2001/02'].map(squadOf)).toEqual([
      'Compleet',
      'Bijna',
      'Deels',
      'Deels',
      'Deels',
    ])
  })

  it('links each number to the matches of the season that miss it, as many as the number says', async () => {
    await database.db.update(matches).set({ attendance: 10_000 }).where(eq(matches.opponent, 'Proefstad SV'))
    const row = rowOf(await page(), '2005/06')
    const numbers = [...row.matchAll(/href="\/beheer\/wedstrijden\/kwaliteit\/2005-06\?kolom=([a-z]+)">(\d+)</g)]

    expect(numbers.map(([, column]) => column)).toEqual([
      'opstelling',
      'doelpunten',
      'kaarten',
      'toeschouwers',
      'scheidsrechter',
    ])

    for (const [, column, total] of numbers) {
      const season = renderToStaticMarkup(
        await SeasonPage({
          params: Promise.resolve({ seizoen: '2005-06' }),
          searchParams: Promise.resolve({ kolom: column! }),
        }),
      )

      expect([...season.matchAll(/<tr><th scope="row">/g)]).toHaveLength(Number(total))
    }

    expect(row).toContain('<span class="hf-visually-hidden"> wedstrijden van 2005/06 zonder toeschouwers</span>')
    expect(row).toContain(
      'href="/beheer/wedstrijden/kwaliteit/2005-06"><span class="hf-visually-hidden">Kwaliteit van ',
    )
    await database.db.update(matches).set({ attendance: null })
  })

  it('shows a ✓ with the hidden word "niets" for a season that misses nothing', async () => {
    const row = rowOf(await page(), '1995/96')

    expect([...row.matchAll(/✓<\/span><span class="hf-visually-hidden">niets</g)]).toHaveLength(6)
    expect(row).not.toContain('?kolom=')
  })
})
