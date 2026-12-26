import { existsSync, readdirSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import NoSubnav from '../[...rest]/page'
import Home from '../page'
import ClubSubnav from '../tegenstanders/[club]/page'
import OpponentsSubnav from '../tegenstanders/page'
import MatchSubnav from './[seizoen]/[wedstrijd]/page'
import SeasonMatchesSubnav from './[seizoen]/page'
import CupSubnav from './beker/page'
import SeasonGoalsSubnav from './doelpunten/[seizoen]/page'
import AllGoalsSubnav from './doelpunten/alle/page'
import GoalsSubnav from './doelpunten/page'
import EuropeSubnav from './europa/page'
import AllTimeSubnav from './historie/eredivisie/page'
import HistorySubnav from './historie/page'
import MatchesSubnav from './page'
import RecordsSubnav from './records/page'
import SeasonResultsSubnav from './resultaten/[seizoen]/page'
import AllResultsSubnav from './resultaten/alle/page'
import ResultsSubnav from './resultaten/page'
import SeasonAroundSubnav from './rondom/[seizoen]/page'
import AllAroundSubnav from './rondom/alle/page'
import AroundSubnav from './rondom/page'
import EuropeanRefereesSubnav from './rondom/scheidsrechters/europa/page'
import DutchRefereesSubnav from './rondom/scheidsrechters/nederland/page'
import StadiumsSubnav from './rondom/stadions/page'
import OtherSeasonThemeSubnav from './verloop/[seizoen]/page'
import SeasonThemeSubnav from './verloop/page'
import SearchSubnav from './zoeken/page'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

type Query = Record<string, string | string[] | undefined>

const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href)

const linkTo = (html: string, label: string) =>
  new RegExp(`<a [^>]*href="([^"]*)"[^>]*>${label}</a>`, 'u').exec(html)?.[1]

const current = (html: string) => /aria-current="page"[^>]*>([^<]*)</.exec(html)?.[1]

const search = (query: Query = {}, seizoen = '2025-26') => ({
  params: Promise.resolve({ seizoen }),
  searchParams: Promise.resolve(query),
})

const draw = async (bar: Promise<React.ReactNode> | React.ReactNode) => renderToStaticMarkup(await bar)

/** Every theme page, as the route of its bar draws it for a visitor with a choice. */
const themePages: [string, string, (query: Query) => Promise<React.ReactNode> | React.ReactNode][] = [
  ['Verloop', 'of the current season', () => SeasonThemeSubnav()],
  ['Verloop', 'of another season', (query) => OtherSeasonThemeSubnav(search(query))],
  ['Resultaten', 'of the current season', (query) => ResultsSubnav(search(query))],
  ['Resultaten', 'of another season', (query) => SeasonResultsSubnav(search(query))],
  ['Resultaten', 'of all seasons', (query) => AllResultsSubnav(search(query))],
  ['Doelpunten', 'of the current season', (query) => GoalsSubnav(search(query))],
  ['Doelpunten', 'of another season', (query) => SeasonGoalsSubnav(search(query))],
  ['Doelpunten', 'of all seasons', (query) => AllGoalsSubnav(search(query))],
  ['Rondom', 'of the current season', (query) => AroundSubnav(search(query))],
  ['Rondom', 'of another season', (query) => SeasonAroundSubnav(search(query))],
  ['Rondom', 'of all seasons', (query) => AllAroundSubnav(search(query))],
  ['Records', 'of all seasons', (query) => RecordsSubnav(search(query))],
  ['Historie', 'of all seasons', (query) => HistorySubnav(search(query))],
  ['Beker', 'of all seasons', () => CupSubnav()],
  ['Europa', 'of all seasons', () => EuropeSubnav()],
]

describe('the slot @subnav, for the bar of Wedstrijden in the main menu', () => {
  // What the bar keeps on the way from one page to the next, one row for each case.
  it.each([
    {
      click: 'Doelpunten',
      from: 'Verloop 1999/00',
      page: () => OtherSeasonThemeSubnav(search({}, '1999-00')),
      to: '/wedstrijden/doelpunten/1999-00',
    },
    {
      click: 'Resultaten',
      from: 'Doelpunten 1999/00, Beker',
      page: () => SeasonGoalsSubnav(search({ competitie: 'beker' }, '1999-00')),
      to: '/wedstrijden/resultaten/1999-00?competitie=beker',
    },
    {
      click: 'Verloop',
      from: 'Doelpunten, alle seizoenen',
      page: () => AllGoalsSubnav(search()),
      to: '/wedstrijden/verloop',
    },
    {
      click: 'Rondom',
      from: 'Historie, Europa',
      page: () => HistorySubnav(search({ competitie: 'europa' })),
      to: '/wedstrijden/rondom/alle?competitie=europa',
    },
    {
      click: 'Resultaten',
      from: 'Beker',
      page: () => CupSubnav(),
      to: '/wedstrijden/resultaten/alle',
    },
    {
      click: 'Doelpunten',
      from: 'Europa',
      page: () => EuropeSubnav(),
      to: '/wedstrijden/doelpunten/alle',
    },
    {
      click: 'Rondom',
      from: 'Wedstrijden 2025/26',
      page: () => SeasonMatchesSubnav(search()),
      to: '/wedstrijden/rondom/2025-26',
    },
  ])('goes from $from by $click to $to', async ({ click, page, to }) => {
    expect(linkTo(await draw(page()), click)).toBe(to)
  })

  it.each([{}, { competitie: 'beker' }])(
    'has on the list of the referees the links of Rondom of all seasons, with %o',
    async (query) => {
      const html = await draw(DutchRefereesSubnav(search(query)))
      const choice = query.competitie === 'beker' ? '?competitie=beker' : ''

      expect(linkTo(html, 'Rondom')).toBe(`/wedstrijden/rondom/alle${choice}`)
      expect(linkTo(html, 'Resultaten')).toBe(`/wedstrijden/resultaten/alle${choice}`)
      expect(links(html)).toEqual(links(await draw(AllAroundSubnav(search(query)))))
    },
  )

  it.each([{}, { competitie: 'beker' }])(
    'has on the list of the referees in Europa the links of Rondom of all seasons, with %o',
    async (query) => {
      const html = await draw(EuropeanRefereesSubnav(search(query)))
      const choice = query.competitie === 'beker' ? '?competitie=beker' : ''

      expect(linkTo(html, 'Rondom')).toBe(`/wedstrijden/rondom/alle${choice}`)
      expect(linkTo(html, 'Resultaten')).toBe(`/wedstrijden/resultaten/alle${choice}`)
      expect(links(html)).toEqual(links(await draw(AllAroundSubnav(search(query)))))
    },
  )

  it.each([{}, { competitie: 'beker' }])(
    'has on the list of the stadiums the links of Rondom of all seasons, with %o',
    async (query) => {
      const html = await draw(StadiumsSubnav(search(query)))
      const choice = query.competitie === 'beker' ? '?competitie=beker' : ''

      expect(linkTo(html, 'Rondom')).toBe(`/wedstrijden/rondom/alle${choice}`)
      expect(links(html)).toEqual(links(await draw(AllAroundSubnav(search(query)))))
    },
  )

  it.each(themePages)('marks %s, the theme page %s, and has the ten links', async (theme, _, page) => {
    const html = await draw(page({}))

    expect(links(html)).toHaveLength(10)
    expect(current(html)).toBe(theme)
    expect(html.match(/aria-current/g)).toHaveLength(1)
  })

  it.each(themePages)(
    'goes from %s, the theme page %s, to Tegenstanders with the choice and to Zoeken without anything',
    async (theme, _, page) => {
      const html = await draw(page({ competitie: 'beker' }))
      // Verloop, Beker and Europa have no choice, so their bar reads none.
      const choice = ['Beker', 'Europa', 'Verloop'].includes(theme) ? '' : '?competitie=beker'

      expect(linkTo(html, 'Tegenstanders')).toBe(`/tegenstanders${choice}`)
      expect(linkTo(html, 'Zoeken')).toBe('/wedstrijden/zoeken')
    },
  )

  it('keeps the choice and the season on the page of a season, and marks no sub-page', async () => {
    const html = await draw(SeasonMatchesSubnav(search({ competitie: 'eredivisie' })))

    expect(links(html)).toEqual([
      '/wedstrijden/verloop/2025-26',
      '/wedstrijden/resultaten/2025-26?competitie=eredivisie',
      '/wedstrijden/doelpunten/2025-26?competitie=eredivisie',
      '/wedstrijden/records?competitie=eredivisie',
      '/wedstrijden/historie?competitie=eredivisie',
      '/wedstrijden/beker',
      '/wedstrijden/europa',
      '/wedstrijden/rondom/2025-26?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
    expect(current(html)).toBeUndefined()
  })

  it('has the plain links on /wedstrijden, and marks no sub-page', async () => {
    const html = await draw(MatchesSubnav(search()))

    expect(links(html)).toEqual([
      '/wedstrijden/verloop',
      '/wedstrijden/resultaten',
      '/wedstrijden/doelpunten',
      '/wedstrijden/records',
      '/wedstrijden/historie',
      '/wedstrijden/beker',
      '/wedstrijden/europa',
      '/wedstrijden/rondom',
      '/tegenstanders',
      '/wedstrijden/zoeken',
    ])
    expect(current(html)).toBeUndefined()
  })

  it('marks Historie on the page of all Eredivisie seasons added up (#2044)', async () => {
    const html = await draw(AllTimeSubnav())

    expect(current(html)).toBe('Historie')
    expect(linkTo(html, 'Historie')).toBe('/wedstrijden/historie')
  })

  it('does not repeat a choice that the page does not know', async () => {
    expect(await draw(SeasonMatchesSubnav(search({ competitie: 'alle' })))).not.toContain('competitie')
  })

  it('has the bar of its season on the page of a match, and marks no sub-page', async () => {
    const html = await draw(MatchSubnav(search({ competitie: 'eredivisie' }, '2023-24')))

    expect(linkTo(html, 'Verloop')).toBe('/wedstrijden/verloop/2023-24')
    expect(linkTo(html, 'Resultaten')).toBe('/wedstrijden/resultaten/2023-24?competitie=eredivisie')
    expect(current(html)).toBeUndefined()
  })

  it('has a route in the slot for every page of Wedstrijden and Tegenstanders', () => {
    // A page without a route here shows no bar: Next.js draws default.tsx instead.
    const app = new URL('../../', import.meta.url).pathname
    const pagesUnder = (dir: string): string[] =>
      readdirSync(`${app}${dir}`, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? pagesUnder(`${dir}/${entry.name}`) : entry.name === 'page.tsx' ? [dir] : [],
      )
    const missing = ['wedstrijden', 'tegenstanders']
      .flatMap(pagesUnder)
      .filter((route) => !existsSync(`${app}@subnav/${route}/page.tsx`))

    expect(missing).toEqual([])
  })

  it('marks Tegenstanders on its list and on the page of a club, and keeps the choice', async () => {
    const list = await draw(OpponentsSubnav(search({ competitie: 'eredivisie' })))
    const club = await draw(ClubSubnav(search({ competitie: 'eredivisie' })))

    for (const html of [list, club]) {
      expect(linkTo(html, 'Resultaten')).toBe('/wedstrijden/resultaten?competitie=eredivisie')
      expect(linkTo(html, 'Tegenstanders')).toBe('/tegenstanders?competitie=eredivisie')
      expect(current(html)).toBe('Tegenstanders')
    }
  })

  it('marks Zoeken on /wedstrijden/zoeken', async () => {
    const html = await draw(SearchSubnav(search({ competitie: 'eredivisie' })))

    expect(linkTo(html, 'Zoeken')).toBe('/wedstrijden/zoeken')
    expect(current(html)).toBe('Zoeken')
  })

  it('is empty for the home page and every other page', () => {
    expect(Home()).toBeNull()
    expect(NoSubnav()).toBeNull()
  })
})
