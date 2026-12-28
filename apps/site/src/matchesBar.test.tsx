import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAllMatches } from './matches'
import { MatchesBar, matchesBarItems, type MatchesSubpage } from './matchesBar'
import { earlierResults } from './test-results'

vi.mock('./matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn().mockResolvedValue([]),
}))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

const hrefs = (items: { href: string }[]) => items.map(({ href }) => href)

describe('matchesBarItems', () => {
  it('has the eight theme pages, Tegenstanders and Zoeken, in this order, with the plain addresses', () => {
    const items = matchesBarItems({ competition: 'all', current: undefined })

    expect(items.map(({ href, label }) => [label, href])).toEqual([
      ['Verloop', '/wedstrijden/verloop'],
      ['Resultaten', '/wedstrijden/resultaten'],
      ['Doelpunten', '/wedstrijden/doelpunten'],
      ['Records', '/wedstrijden/records'],
      ['Historie', '/wedstrijden/historie'],
      ['Beker', '/wedstrijden/beker'],
      ['Europa', '/wedstrijden/europa'],
      ['Rondom', '/wedstrijden/rondom'],
      ['Tegenstanders', '/tegenstanders'],
      ['Zoeken', '/wedstrijden/zoeken'],
    ])
  })

  it('keeps the choice of competition only in the links to the pages that have one', () => {
    expect(hrefs(matchesBarItems({ competition: 'league', current: undefined }))).toEqual([
      '/wedstrijden/verloop',
      '/wedstrijden/resultaten?competitie=eredivisie',
      '/wedstrijden/doelpunten?competitie=eredivisie',
      '/wedstrijden/records?competitie=eredivisie',
      '/wedstrijden/historie?competitie=eredivisie',
      '/wedstrijden/beker',
      '/wedstrijden/europa',
      '/wedstrijden/rondom?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
  })

  it('keeps the season only in the links to the pages that have one', () => {
    expect(hrefs(matchesBarItems({ competition: 'all', current: undefined, season: '2023/24' }))).toEqual([
      '/wedstrijden/verloop/2023-24',
      '/wedstrijden/resultaten/2023-24',
      '/wedstrijden/doelpunten/2023-24',
      '/wedstrijden/records',
      '/wedstrijden/historie',
      '/wedstrijden/beker',
      '/wedstrijden/europa',
      '/wedstrijden/rondom/2023-24',
      '/tegenstanders',
      '/wedstrijden/zoeken',
    ])
  })

  it('goes to the plain addresses for the current season, which has no season in its address', () => {
    expect(hrefs(matchesBarItems({ competition: 'all', current: undefined, season: '2026/27' })).slice(0, 4)).toEqual([
      '/wedstrijden/verloop',
      '/wedstrijden/resultaten',
      '/wedstrijden/doelpunten',
      '/wedstrijden/records',
    ])
  })

  it('goes to all seasons from a page of all seasons, and to the current season on Verloop', () => {
    expect(hrefs(matchesBarItems({ allSeasons: true, competition: 'europe', current: 'history' }))).toEqual([
      '/wedstrijden/verloop',
      '/wedstrijden/resultaten/alle?competitie=europa',
      '/wedstrijden/doelpunten/alle?competitie=europa',
      '/wedstrijden/records?competitie=europa',
      '/wedstrijden/historie?competitie=europa',
      '/wedstrijden/beker',
      '/wedstrijden/europa',
      '/wedstrijden/rondom/alle?competitie=europa',
      '/tegenstanders?competitie=europa',
      '/wedstrijden/zoeken',
    ])
  })

  it('has no link to Spelers, which is an item of the main menu, and none to Cijfers', () => {
    const links = hrefs(matchesBarItems({ competition: 'all', current: undefined })).join()

    expect(links).not.toContain('spelers')
    expect(links).not.toContain('cijfers')
  })

  it.each([
    ['season', 'Verloop'],
    ['results', 'Resultaten'],
    ['goals', 'Doelpunten'],
    ['around', 'Rondom'],
    ['records', 'Records'],
    ['history', 'Historie'],
    ['cup', 'Beker'],
    ['europe', 'Europa'],
    ['opponents', 'Tegenstanders'],
    ['search', 'Zoeken'],
    [undefined, undefined],
  ] satisfies [MatchesSubpage, string | undefined][])('marks only the sub-page %s', (subpage, label) => {
    const marked = matchesBarItems({ competition: 'all', current: subpage }).filter(({ current }) => current)

    expect(marked.map((item) => item.label)).toEqual(label === undefined ? [] : [label])
  })
})

describe('MatchesBar', () => {
  const render = async (props: Partial<Parameters<typeof MatchesBar>[0]> = {}) =>
    renderToStaticMarkup(await MatchesBar({ current: 'opponents', ...props }))

  const linkTo = (html: string, label: string) =>
    new RegExp(`<a [^>]*href="([^"]*)"[^>]*>${label}</a>`, 'u').exec(html)?.[1]

  const withQuery = (competitie: string | string[]) => ({ searchParams: Promise.resolve({ competitie }) })

  it('draws the links of the bar from the choice in the address', async () => {
    const html = await render(withQuery('eredivisie'))

    expect(linkTo(html, 'Resultaten')).toBe('/wedstrijden/resultaten?competitie=eredivisie')
    expect(linkTo(html, 'Tegenstanders')).toBe('/tegenstanders?competitie=eredivisie')
    expect(linkTo(html, 'Zoeken')).toBe('/wedstrijden/zoeken')
  })

  it('draws the plain addresses without a choice, also for a page that gives no query', async () => {
    for (const html of [await render({ searchParams: Promise.resolve({}) }), await render()]) {
      expect(linkTo(html, 'Resultaten')).toBe('/wedstrijden/resultaten')
      expect(html).not.toContain('competitie')
    }
  })

  it('takes the season of the page along, and ignores a season that is not one', async () => {
    expect(linkTo(await render({ seasonSlug: '2023-24' }), 'Doelpunten')).toBe('/wedstrijden/doelpunten/2023-24')
    expect(linkTo(await render({ seasonSlug: 'onzin' }), 'Doelpunten')).toBe('/wedstrijden/doelpunten')
  })

  it.each([
    ['a value that is not known', 'alle'],
    ['an empty value', ''],
    ['a different spelling', 'Eredivisie'],
    ['a value that is given twice', ['eredivisie', 'eredivisie']],
  ])('does not repeat %s: the page is "niet gevonden", so the links go to the default', async (_name, value) => {
    expect(await render(withQuery(value))).not.toContain('competitie')
  })

  it('keeps "Alle seizoenen" for the address `alle`, and for Records, Historie, Beker and Europa', async () => {
    for (const props of [
      { current: 'results', seasonSlug: 'alle' },
      { current: 'history' },
      { current: 'cup' },
      { current: 'europe' },
    ] as const) {
      const html = await render(props)

      expect(linkTo(html, 'Resultaten'), props.current).toBe('/wedstrijden/resultaten/alle')
      expect(linkTo(html, 'Verloop'), props.current).toBe('/wedstrijden/verloop')
    }
  })

  it('keeps the season on the tab Beker when it has a cup match, and no other', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(earlierResults)

    expect(linkTo(await render({ seasonSlug: '2025-26' }), 'Beker')).toBe('/wedstrijden/beker/2025-26')
    expect(linkTo(await render({ seasonSlug: '2023-24' }), 'Beker')).toBe('/wedstrijden/beker')
    expect(linkTo(await render(), 'Beker')).toBe('/wedstrijden/beker')
  })

  it('keeps the season on the other tabs from the page of a cup season', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(earlierResults)

    const html = await render({ current: 'cup', seasonSlug: '2025-26' })

    expect(linkTo(html, 'Beker')).toBe('/wedstrijden/beker/2025-26')
    expect(linkTo(html, 'Verloop')).toBe('/wedstrijden/verloop/2025-26')
    expect(linkTo(html, 'Resultaten')).toBe('/wedstrijden/resultaten/2025-26')
    expect(linkTo(html, 'Records')).toBe('/wedstrijden/records')
  })

  it('keeps the season on the tab Europa when it has a European match, from the cup too', async () => {
    const european = { ...earlierResults[0]!, competition: 'UEFA Cup' as const }

    vi.mocked(getAllMatches).mockResolvedValue([european, ...earlierResults])

    const season = `${european.season.slice(0, 4)}-${european.season.slice(5)}`

    expect(linkTo(await render({ current: 'europe', seasonSlug: season }), 'Europa')).toBe(
      `/wedstrijden/europa/${season}`,
    )
    expect(linkTo(await render({ current: 'cup', seasonSlug: season }), 'Europa')).toBe(`/wedstrijden/europa/${season}`)
    expect(linkTo(await render({ seasonSlug: '2023-24' }), 'Europa')).toBe('/wedstrijden/europa')
  })

  it('opens all cup seasons when the matches cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    expect(linkTo(await render({ seasonSlug: '2025-26' }), 'Beker')).toBe('/wedstrijden/beker')
    expect(error).toHaveBeenCalledWith('Could not read the cup and European matches for the bar of Wedstrijden: down')
  })

  it('is one list of ten links, with the current sub-page marked with aria-current="page"', async () => {
    const html = await render()

    expect(html).toContain('class="hf-navigation-bar"')
    expect(html.match(/<a /g)).toHaveLength(10)
    expect(html).toMatch(/aria-current="page"[^>]*href="\/tegenstanders"/)
    expect(html.match(/aria-current/g)).toHaveLength(1)
  })
})
