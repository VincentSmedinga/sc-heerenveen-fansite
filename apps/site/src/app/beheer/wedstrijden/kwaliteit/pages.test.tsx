import type { TestDatabase } from '@fansite/db/test-database'

import { matches, matchRecords, persons, statsApiRecordSource } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq, like } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { addQualitySeason } from '#src/beheer/quality-fixtures'
import { legendsOf } from '#src/test-legend'

import SeasonPage, { metadata as seasonMetadata } from './[seizoen]/page'
import QualityPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
}))

let database: TestDatabase
let ids: Awaited<ReturnType<typeof addQualitySeason>>

beforeAll(async () => {
  database = await createTestDatabase()
  ids = await addQualitySeason(database.db)
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId: 1 })
  await database.db.delete(persons)
})

const seasonPage = async (seizoen: string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await SeasonPage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) }),
  )

/** The row of a season or a match in a table, from its row header to the end of the row. */
const rowOf = (html: string, header: string) =>
  new RegExp(`<tr><th scope="row">(?:<a [^>]*>)?(?:<span [^>]*>)?${header}.*?</tr>`).exec(html)?.[0] ?? ''

/** The signs of a row, in the order of the columns, with an empty string for a full cell. */
const signsOf = (row: string) =>
  [...row.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(
    ([, cell]) => /class="hf-data-table-mark">([^<]*?) ?</.exec(cell ?? '')?.[1] ?? '',
  )

describe('the page Kwaliteit van wedstrijden', () => {
  it('is for an editor only, and stays out of search engines', async () => {
    renderToStaticMarkup(await QualityPage())

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(metadata.title).toBe('Kwaliteit van wedstrijden')
  })

  it('shows nothing to somebody without a session or with another role', async () => {
    requireRole.mockRejectedValue(new Error('redirect to /beheer/inloggen'))

    await expect(QualityPage()).rejects.toThrow('redirect to /beheer/inloggen')
  })

  it('has no switch to the persons, and a link back to Gegevens', async () => {
    const html = renderToStaticMarkup(await QualityPage())

    expect(html).not.toContain('Welke gegevens')
    expect(html).not.toContain('href="/beheer/spelers/kwaliteit/personen"')
    expect(html).toContain('href="/beheer/gegevens"')
    expect(html).toContain('href="/beheer/wedstrijden/kwaliteit/formaties"')
  })

  it('is a table with a caption, a header for each part of a match and a row for each season, the newest first', async () => {
    const html = renderToStaticMarkup(await QualityPage())
    const seasons = [...html.matchAll(/<tr><th scope="row"><a [^>]*><span [^>]*>(\d{4}\/\d{2})/g)].map(
      ([, season]) => season,
    )

    expect(html).toContain('<caption class="hf-visually-hidden">Wedstrijden met ontbrekende gegevens per seizoen')
    expect([...html.matchAll(/<abbr title="([^"]+)">/g)].map(([, name]) => name)).toEqual([
      'Uitslag',
      'Aftrap',
      'Doelpunten',
      'Opstelling',
      'Plaatsen',
      'Gegevens',
      'Details',
      'Stadion',
      'Wacht',
    ])
    expect(legendsOf(html)).toEqual([
      'U Uitslag, A Aftrap, D Doelpunten, O Opstelling, P Plaatsen, G Gegevens, T Details, S Stadion, W Wacht, Een getal: zoveel ontbreekt, ?: ontbreekt, …: niet af, !: nakijken, Leeg: compleet',
    ])
    expect(seasons.at(-1)).toBe('1990/91')
    expect(seasons).toEqual(seasons.toSorted().reverse())
  })

  it('writes the numbers of gaps and matches from 1.000 with a point (#1760)', async () => {
    const [existing] = await database.db.select({ clubId: matches.clubId }).from(matches).limit(1)

    await database.db.insert(matches).values(
      Array.from({ length: 1000 }, (_, index) => ({
        clubId: existing?.clubId ?? 0,
        competition: 'Eredivisie' as const,
        dateText: '1 januari 2001',
        goalsAgainst: 0,
        goalsFor: 0,
        home: true,
        matchDate: '2001-01-01',
        opponent: 'Testdorp FC',
        round: `Proefronde ${index}`,
        season: '2000/01',
        status: 'played' as const,
      })),
    )

    try {
      expect(renderToStaticMarkup(await QualityPage())).toMatch(
        /Nog \d\.\d{3} ontbrekende gegevens in 1\.007 wedstrijden van de 1\.007\./,
      )
    } finally {
      await database.db.delete(matches).where(like(matches.round, 'Proefronde %'))
    }
  })

  it('counts the matches of a season with a gap in each part, each a link to the season with that column', async () => {
    const html = renderToStaticMarkup(await QualityPage())
    const row = rowOf(html, '2005/06')

    expect(row).toContain('<span class="hf-meta hf-data-table-secondary">6 wedstrijden</span>')
    expect(signsOf(row)).toEqual(['', '6', '2', '6', '', '5', '6', '6', '1'])
    expect(row).toContain(
      '<a href="/beheer/wedstrijden/kwaliteit/2005-06?kolom=doelpunten" class="hf-data-table-mark">2 <span class="hf-visually-hidden">wedstrijden missen gegevens in de kolom Doelpunten in 2005/06</span></a>',
    )
    expect(html).toMatch(/Nog \d+ ontbrekende gegevens in 7 wedstrijden van de 7\./)
  })

  it('has the way back above the heading, and the unusual formations above the table (#2425)', async () => {
    const html = renderToStaticMarkup(await QualityPage())

    expect(html.indexOf('href="/beheer/gegevens"')).toBeLessThan(html.indexOf('<h1'))
    expect(html).toMatch(/<a href="\/beheer\/wedstrijden\/kwaliteit\/formaties">Afwijkende formaties<\/a><\/p>/u)
    expect(html.indexOf('Afwijkende formaties')).toBeLessThan(html.indexOf('<table'))
    expect(html).not.toContain('4-2-3-1')
  })

  it('says a season without gaps is complete, with no sign', async () => {
    const row = rowOf(renderToStaticMarkup(await QualityPage()), '1990/91')

    expect(row).toContain('0 wedstrijden, alles compleet')
    expect(signsOf(row)).toEqual(['', '', '', '', '', '', '', '', ''])
  })
})

describe('the table of a season (#1163)', () => {
  it('is for an editor only, stays out of search engines, and is not there for a season it does not know', async () => {
    await seasonPage('2005-06')

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(seasonMetadata.robots).toEqual({ follow: false, index: false })
    await expect(seasonPage('1980-81')).rejects.toThrow('not found')
    await expect(seasonPage('iets')).rejects.toThrow('not found')
  })

  it('has a row for each match with a gap, with a sign that leads to the part of the match', async () => {
    const html = await seasonPage('2005-06')
    const row = rowOf(html, '17 sep')

    expect(html).toContain('<h2 class="hf-heading-2" id="competitie-eredivisie">Eredivisie</h2>')
    expect(row).toContain('<span class="hf-meta hf-data-table-secondary">Nepstad Rangers (t)</span>')
    expect(signsOf(row)).toEqual(['', '?', '2', '?', '', '?', '2', '?', ''])
    expect(row).toContain(
      `href="/beheer/wedstrijden/${ids.unlinked}/doelpunten?terug=%2Fbeheer%2Fwedstrijden%2Fkwaliteit%2F2005-06&amp;kolom=doelpunten" class="hf-data-table-mark">2 <span class="hf-visually-hidden">doelpunten zonder speler bij Nepstad Rangers (t), 17 september 2005</span>`,
    )
    expect(row).toContain(`href="/beheer/wedstrijden/${ids.unlinked}/gegevens"`)
    expect(row).toContain(
      `href="/beheer/wedstrijden/${ids.unlinked}/uitslag?terug=%2Fbeheer%2Fwedstrijden%2Fkwaliteit%2F2005-06&amp;kolom=aftrap#aftrap-kop"`,
    )
  })

  it('keeps only the matches with a gap in one column, and links to all columns', async () => {
    const html = await seasonPage('2005-06', { kolom: 'wacht' })

    expect([...html.matchAll(/<tr><th scope="row">/g)]).toHaveLength(1)
    expect(signsOf(rowOf(html, '24 sep')).at(-1)).toBe('2')
    expect(html).toContain('<a href="/beheer/wedstrijden/kwaliteit/2005-06">Alle kolommen</a>')
    expect(html).toContain('1 van de 6 wedstrijden mist gegevens in de kolom Wacht.')
  })

  it('has ! for places to check, with a link to the record and a count for the season (#2201)', async () => {
    const record = eq(matchRecords.matchId, ids.complete)

    await database.db.update(matchRecords).set({ source: statsApiRecordSource }).where(record)

    try {
      const html = await seasonPage('2005-06', { kolom: 'plaatsen' })

      expect([...html.matchAll(/<tr><th scope="row">/g)]).toHaveLength(1)
      expect(html).toContain('1 van de 6 wedstrijden mist gegevens in de kolom Plaatsen.')
      expect(legendsOf(html)[0]).toContain('!: nakijken, Leeg: compleet')
      expect(html).toContain(
        `href="/beheer/wedstrijden/${ids.complete}/gegevens" class="hf-data-table-mark">! <span class="hf-visually-hidden">plaatsen nakijken bij `,
      )
      expect(rowOf(renderToStaticMarkup(await QualityPage()), '2005/06')).toContain('?kolom=plaatsen')
    } finally {
      await database.db.update(matchRecords).set({ source: null }).where(record)
    }
  })

  it('says when a column is complete, and after the last save in it', async () => {
    const html = await seasonPage('2005-06', { gedaan: 'kolom-compleet', kolom: 'uitslag' })

    expect(html).toContain('Alles compleet in de kolom Uitslag.')
    expect(html).toContain('Er is geen andere wedstrijd van 2005/06 die dit gegeven mist.')
  })

  it('links to the seasons before and after', async () => {
    const html = await seasonPage('2005-06')

    expect(html).toContain('<a href="/beheer/wedstrijden/kwaliteit/2004-05">Vorig seizoen</a>')
    expect(html).toContain('<a href="/beheer/wedstrijden/kwaliteit/2006-07">Volgend seizoen</a>')
  })
})

describe('the page of a season, filtered on what a number of Gegevens counts (#3061)', () => {
  it.each([
    ['kaarten', 'de kaarten', 4],
    ['toeschouwers', 'de toeschouwers', 6],
    ['scheidsrechter', 'de scheidsrechter', 6],
  ])('shows the matches that lack %s', async (kolom, words, total) => {
    const html = await seasonPage('2005-06', { kolom })

    expect(html).toContain(`${total} van de 6 wedstrijden missen ${words}.`)
    expect([...html.matchAll(/<tr><th scope="row">/g)]).toHaveLength(total)
    expect(html).toContain(`href="/beheer/wedstrijden/kwaliteit/2006-07?kolom=${kolom}"`)
    expect(html).toContain('href="/beheer/wedstrijden/kwaliteit/2005-06">Alle kolommen')
  })
})
