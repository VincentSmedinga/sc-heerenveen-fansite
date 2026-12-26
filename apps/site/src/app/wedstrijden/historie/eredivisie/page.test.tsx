import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeClub } from '#src/alltime-eredivisie'

import { getAllTimeEredivisie } from '#src/alltime-eredivisie-data'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

vi.mock('#src/alltime-eredivisie-data', () => ({ getAllTimeEredivisie: vi.fn() }))

const club = (name: string, place: number, over: Partial<AllTimeClub> = {}): AllTimeClub => ({
  club: name,
  drawn: 291,
  goalsAgainst: 1771,
  goalsFor: 1842,
  lost: 410,
  ours: false,
  place,
  played: 1148,
  points: 1612,
  pointsDeducted: 0,
  seasons: 34,
  won: 447,
  ...over,
})

const read = {
  clubs: [
    club('Testclub Oost', 1, { goalsAgainst: 90, goalsFor: 70, points: 1700, pointsDeducted: 1 }),
    club('sc Heerenveen', 2, { ours: true }),
    club('Proefstad SV', 3, { points: 900, pointsDeducted: 18 }),
  ],
  pages: [
    {
      kind: 'standings' as const,
      language: 'nl',
      readAt: new Date('2026-12-01T10:00:00Z'),
      season: '2025/26',
      title: 'Eredivisie 2025/26 (voetbal)',
    },
    {
      kind: 'standings' as const,
      language: 'nl',
      readAt: new Date('2026-11-01T10:00:00Z'),
      season: '1994/95',
      title: 'Eredivisie 1994/95 (voetbal)',
    },
  ],
  seasons: ['1994/95', '2025/26'],
}

const render = async () => withoutIcons(renderToStaticMarkup(await Route()))

const text = (html: string) => html.replaceAll(/<[^>]*>/g, '')

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeEredivisie).mockResolvedValue(read)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/historie/eredivisie', () => {
  it('has the heading as its only heading, and the text up to the last counted season', async () => {
    const html = await render()

    expect([...html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/g)].map(([, level, words]) => `${level} ${words}`)).toEqual([
      '1 Eredivisie sinds 1990/91',
    ])
    expect(text(html)).toContain(
      'We telden de eindstanden van onze Eredivisieseizoenen op, tot en met 2025/26. ' +
        'Tot en met 1994/95 gaf een zege 2 punten, daarna 3. 2019/20 stopte in maart 2020 en telt mee met de stand van toen.',
    )
    expect(html).not.toMatch(/<select|hf-key-figure/)
  })

  it('has a link back to its card on Historie above the heading, also without standings', async () => {
    const linkBack = async () => {
      const html = await render()
      const [, address, words] = /<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>.*<h1/s.exec(html) ?? []

      return [address, text(words ?? '').trim()]
    }

    expect(await linkBack()).toEqual(['/wedstrijden/historie#eredivisie-sinds-1990-91', 'Historie'])

    vi.mocked(getAllTimeEredivisie).mockResolvedValue({ clubs: [], pages: [], seasons: [] })

    expect(await linkBack()).toEqual(['/wedstrijden/historie#eredivisie-sinds-1990-91', 'Historie'])
  })

  it('has one table with every club, the columns in their order and the places of the ranking', async () => {
    const html = await render()
    const table = html.match(/<table.*?<\/table>/s)![0]

    expect(html.match(/<table/g)).toHaveLength(1)
    expect(table).toContain('hf-data-table-sticky')
    expect(table).toMatch(/<caption[^>]*>Eredivisie sinds 1990\/91: .*tot en met 2025\/26<\/caption>/)
    expect([...table.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)].map(([, head]) => text(head!))).toEqual([
      '#plaats',
      'Club',
      'punten',
      'seizoenen',
      'gespeeld',
      'winst',
      'gelijk',
      'verlies',
      'doelpunten',
      'doelsaldo',
    ])
    expect(
      [...table.matchAll(/<tbody>.*?<\/tbody>/gs)][0]![0].match(/<tr[^>]*>.*?<\/tr>/gs)!.map((line) => text(line)),
    ).toEqual([
      '1Testclub Oost1.700341.14844729141070–90−20',
      '2sc Heerenveen, onze club1.612341.1484472914101.842–1.771+71',
      '3Proefstad SV900341.1484472914101.842–1.771+71',
    ])
    // Plain names, without a link.
    expect(table).not.toContain('<a ')
  })

  it('marks our row, and only ours', async () => {
    const html = await render()

    expect(html.match(/hf-data-table-highlight/g)).toHaveLength(1)
    expect(html).toMatch(/<tr class="hf-data-table-highlight">.*?sc Heerenveen/s)
  })

  it('has a legend and a line for every club that lost points', async () => {
    const words = text(await render())

    expect(words).toContain('doelpunten (voor–tegen)')
    expect(words).toContain('Testclub Oost: 1 punt aftrek.')
    expect(words).toContain('Proefstad SV: 18 punten aftrek.')
    expect(words).not.toContain('sc Heerenveen: ')
  })

  it('credits Wikipedia once, with the pages of the standings and when we last read them', async () => {
    const html = await render()

    expect(html.match(/<details[^>]*hf-sources-disclosure/g)).toHaveLength(1)
    expect(text(html)).toContain('Eredivisie 2025/26')
    expect(text(html)).toContain('Eredivisie 1994/95')
    expect(html).toContain('dateTime="2026-12-01T10:00:00.000Z"')
  })

  it('says there are no final standings yet, without a table or a credit', async () => {
    vi.mocked(getAllTimeEredivisie).mockResolvedValue({ clubs: [], pages: [], seasons: [] })

    const html = await render()

    expect(text(html)).toContain('We hebben nog geen eindstanden.')
    expect(html).not.toMatch(/<table|CC BY-SA|We telden/)
  })

  it('shows the server error and logs why when the standings cannot be read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(getAllTimeEredivisie).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('href="/wedstrijden/historie/eredivisie"')
    expect(html).not.toContain('<table')
    expect(log).toHaveBeenCalledWith(expect.stringContaining('/wedstrijden/historie/eredivisie: down'))
    expect(await generateMetadata()).toMatchObject({ robots: { index: false } })
  })

  it('has its own title, description and canonical address', async () => {
    expect(await generateMetadata()).toMatchObject({
      alternates: { canonical: expect.stringMatching(/\/wedstrijden\/historie\/eredivisie$/) },
      description: expect.stringContaining('Wikipedia'),
      title: 'Eredivisie sinds 1990/91',
    })
  })
})
