// @vitest-environment jsdom
import { cleanup, fireEvent, render as mount } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { textSortName } from '#src/player-name'
import { legendsOf } from '#src/test-legend'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

/** `count` wins in the league under one referee. */
const under = (referee: null | string, count: number, options: Partial<AllMatch> = {}): AllMatch[] =>
  Array.from({ length: count }, (_, index) => ({
    ...themeMatches[1]!,
    competition: 'Eredivisie',
    goalsAgainst: 0,
    goalsFor: 1,
    matchDate: `2001-09-${String(index + 1).padStart(2, '0')}`,
    referee,
    refereeCountry: null,
    refereeFamilyName: referee === null ? null : textSortName(referee),
    refereeGivenName: null,
    season: '2001/02',
    status: 'played',
    ...options,
  }))

// Seven referees with five matches or more, one with four and a match without a referee. A
// draw puts Wim van Anders under the six who won every match.
const names = ['Aad Zwart', 'Bea Bos', 'Cor Dam', 'Dia Els', 'Eef Faber', 'Fie Gras']
const matches: AllMatch[] = [
  ...names.flatMap((name) => under(name, 5)),
  ...under('Wim van Anders', 4),
  ...under('Wim van Anders', 1, { goalsFor: 0 }),
  ...under('Te Weinig', 4),
  ...under(null, 1),
  // In the cup only one referee has five matches.
  ...under('Aad Zwart', 5, { competition: 'KNVB Beker' }),
  ...under('Europa Fluit', 1, { competition: 'UEFA Cup' }),
]

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const namesOf = (html: string) =>
  [
    ...(/<tbody>(.*?)<\/tbody>/s.exec(html)?.[1] ?? '').matchAll(
      /<th scope="row">(.*?)(?:<span class="hf-meta[^"]*">.*?)?<\/th>/g,
    ),
  ].map(([, cell]) => text(cell!))

/** What the row of a referee says about the years: in its column, and under the name. */
const yearsOf = (html: string, name: string) => {
  const rows = [...html.matchAll(/<tr><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)]
  const [, header, cells] = rows.find(([, cell]) => text(cell!).startsWith(name))!

  return {
    cell: text(/<td class="hf-data-table-fold-column">(.*?)<\/td>/.exec(cells!)![1]!),
    folded: text(/<span class="[^"]*hf-data-table-folded">(.*?)<\/span>\s*$/.exec(header!)![1]!),
  }
}

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2001/02'])
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/scheidsrechters', () => {
  it('has the heading as its only heading, the line with the number of referees, and a link back to the card', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Scheidsrechters sinds 1990/91</h1>')
    expect(text(html)).toContain('De 7 scheidsrechters met minstens 5 wedstrijden, op punten per wedstrijd.')
    expect(backLinkOf(html).map(text)).toEqual(['/wedstrijden/rondom/alle#scheidsrechters', 'Rondom'])
  })

  it('has every referee with at least 5 matches in one table, with every column and no button', async () => {
    const html = await render()

    // Every match of Aad Zwart counts, also those in the cup; with as many points and matches
    // the surname decides.
    expect(namesOf(html)).toEqual([
      'Aad Zwart',
      'Bea Bos',
      'Cor Dam',
      'Dia Els',
      'Eef Faber',
      'Fie Gras',
      'Wim van Anders',
    ])
    expect(html).toContain('<caption')
    expect(html).toContain('hf-data-table-sticky')
    expect(legendsOf(html)).toEqual(['gespeeld, winst, gelijk, verlies, punten per wedstrijd'])
    expect(html).not.toContain('hf-data-table-more')
    expect(html).not.toContain('<button')
    expect(text(html)).toMatch(/Van 1 van de \d+ wedstrijden kennen we de scheidsrechter niet\./)
  })

  it('says under the table how the points count only when a season gave two for a win', async () => {
    expect(text(await render())).not.toContain('Punten:')

    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches,
      ...under('Aad Zwart', 1, { matchDate: '1994-09-01', season: '1994/95' }),
    ])

    const html = await render()

    expect(text(html)).toContain('Punten: 3 voor winst en 1 voor gelijk, ook tot en met 1994/95.')
    expect(html.indexOf('Punten:')).toBeGreaterThan(html.indexOf('</table>'))
  })

  it('sorts every column in the browser, a name on the surname', async () => {
    const { container } = mount(await Route({ searchParams: Promise.resolve({}) }))
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('thead button')]
    const shown = () => [...container.querySelectorAll('tbody th')].map((cell) => cell.firstChild?.textContent)

    expect(buttons).toHaveLength(7)

    fireEvent.click(buttons[0]!)

    // Van Anders sorts on Anders, not on van.
    expect(shown()[0]).toBe('Wim van Anders')
    expect(shown().at(-1)).toBe('Aad Zwart')
  })

  it('counts the chosen competition, with the singular for one referee, and keeps the choice on the way back', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(namesOf(cup)).toEqual(['Aad Zwart'])
    expect(text(cup)).toContain('De enige scheidsrechter met minstens 5 wedstrijden.')
    expect(backLinkOf(cup)[0]).toBe('/wedstrijden/rondom/alle?competitie=beker#scheidsrechters')
    expect(cup).toContain('href="/wedstrijden/rondom/scheidsrechters?competitie=eredivisie"')
  })

  it('has the years of each referee between the name and the matches, and under the name too', async () => {
    const html = await render()

    expect(
      [...html.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].slice(0, 3).map(([, cell]) => text(cell!)),
    ).toEqual(['Scheidsrechter', 'Jaren', 'gespeeld'])
    // One season, 2001/02: from its first year to its last. The line under the name is the one
    // a phone shows, and the cell the one of a wide screen.
    expect(yearsOf(html, 'Aad Zwart')).toEqual({ cell: '2001–2002', folded: '2001–2002' })
  })

  it('counts the years from the first season to the last, over the seasons without a match', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches,
      ...under('Aad Zwart', 1, { matchDate: '2018-09-01', season: '2018/19' }),
      // A match that is not played yet counts for nothing.
      ...under('Bea Bos', 1, { matchDate: '2030-09-01', season: '2030/31', status: 'scheduled' }),
    ])

    const html = await render()

    expect(yearsOf(html, 'Aad Zwart').cell).toBe('2001–2019')
    expect(yearsOf(html, 'Bea Bos').cell).toBe('2001–2002')
  })

  it('counts the years of the chosen competition', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...matches,
      ...under('Aad Zwart', 1, { matchDate: '2018-09-01', season: '2018/19' }),
    ])

    // The cup matches of Aad Zwart are all of 2001/02.
    expect(yearsOf(await render({ competitie: 'beker' }), 'Aad Zwart').cell).toBe('2001–2002')
    expect(yearsOf(await render({ competitie: 'eredivisie' }), 'Aad Zwart').cell).toBe('2001–2019')
  })

  it('sorts the years on the last year, then on the first, the longest ago first', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      // Bea Bos stops as late as Cor Dam and starts later. Aad Zwart stops before them, and
      // starts after Cor Dam, so sorting on the first year would put Cor Dam on top.
      ...under('Aad Zwart', 5, { matchDate: '2005-09-01', season: '2005/06' }),
      ...under('Bea Bos', 5, { matchDate: '2010-09-01', season: '2010/11' }),
      ...under('Cor Dam', 1, { matchDate: '2003-09-01', season: '2003/04' }),
      ...under('Cor Dam', 4, { matchDate: '2010-10-01', season: '2010/11' }),
    ])

    const { container } = mount(await Route({ searchParams: Promise.resolve({}) }))
    const years = [...container.querySelectorAll<HTMLButtonElement>('thead button')].find(
      (button) => button.textContent === 'Jaren',
    )!

    fireEvent.click(years)

    expect([...container.querySelectorAll('tbody th')].map((cell) => cell.firstChild?.textContent)).toEqual([
      'Aad Zwart',
      'Cor Dam',
      'Bea Bos',
    ])
    // The column sorts as a date: without that the order is the same, and only a screen reader
    // hears the difference.
    expect(container.querySelector('[role="status"]')?.textContent).toContain('van oud naar nieuw')
  })

  it('has the wider main column, with the choice of competition under the line and nothing beside them', async () => {
    const html = await render()

    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-narrow-side)')
    expect(html).toContain(
      '--hf-page-areas-wide:&quot;back .&quot; &quot;head .&quot; &quot;toolbar .&quot; &quot;list .&quot; &quot;credit .&quot;',
    )
    // The order on a phone, which is the order of the source and of the keyboard.
    expect(html).toContain(
      '--hf-page-areas-narrow:&quot;back&quot; &quot;head&quot; &quot;toolbar&quot; &quot;list&quot; &quot;credit&quot;',
    )
  })

  it('keeps the link back and the switch and says so when nobody has 5 matches in the competition', async () => {
    const html = await render({ competitie: 'europa' })

    expect(html).toContain(
      '<div class="hf-card"><p>Geen scheidsrechter floot minstens 5 van deze wedstrijden.</p></div>',
    )
    expect(html).not.toContain('<table')
    expect(html).not.toContain('op punten per wedstrijd')
    expect(backLinkOf(html)[0]).toBe('/wedstrijden/rondom/alle?competitie=europa#scheidsrechters')
    expect(html).toContain('hf-page-toolbar')
  })

  it('is "niet gevonden" for a choice of competition that is not known, or given twice', async () => {
    expect(await digestOf(render({ competitie: 'onzin' }))).toContain('404')
    expect(await digestOf(render({ competitie: ['beker', 'beker'] }))).toContain('404')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom/scheidsrechters"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/wedstrijden/rondom/scheidsrechters'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Scheidsrechters sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom/scheidsrechters')
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
