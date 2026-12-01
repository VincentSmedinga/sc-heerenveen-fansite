import { existsSync, readdirSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import NoSubnav from '../[...rest]/page'
import Home from '../page'
import ClubSubnav from '../tegenstanders/[club]/page'
import OpponentsSubnav from '../tegenstanders/page'
import MatchSubnav from './[seizoen]/[wedstrijd]/page'
import SeasonMatchesSubnav from './[seizoen]/page'
import SeasonFiguresSubnav from './cijfers/[seizoen]/page'
import AllSeasonsFiguresSubnav from './cijfers/alle/page'
import FiguresSubnav from './cijfers/page'
import SeasonGoalsSubnav from './doelpunten/[seizoen]/page'
import AllGoalsSubnav from './doelpunten/alle/page'
import GoalsSubnav from './doelpunten/page'
import HistorySubnav from './historie/page'
import MatchesSubnav from './page'
import SeasonResultsSubnav from './resultaten/[seizoen]/page'
import AllResultsSubnav from './resultaten/alle/page'
import ResultsSubnav from './resultaten/page'
import SeasonAroundSubnav from './rondom/[seizoen]/page'
import AllAroundSubnav from './rondom/alle/page'
import AroundSubnav from './rondom/page'
import OtherSeasonThemeSubnav from './seizoen/[seizoen]/page'
import SeasonThemeSubnav from './seizoen/page'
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

const current = (html: string) => /aria-current="page"[^>]*>([^<]*)</.exec(html)?.[1]

const search = (query: Query = {}, seizoen = '2025-26') => ({
  params: Promise.resolve({ seizoen }),
  searchParams: Promise.resolve(query),
})

describe('the slot @subnav, for the bar of Wedstrijden in the main menu', () => {
  it('keeps the choice and the season on the page of a season, and marks no sub-page', async () => {
    const html = renderToStaticMarkup(await SeasonMatchesSubnav(search({ competitie: 'eredivisie' })))

    expect(links(html)).toEqual([
      '/wedstrijden/cijfers/2025-26?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
    expect(current(html)).toBeUndefined()
  })

  it.each([
    ['Resultaten', SeasonResultsSubnav, ResultsSubnav, AllResultsSubnav],
    ['Doelpunten', SeasonGoalsSubnav, GoalsSubnav, AllGoalsSubnav],
    ['Rondom', SeasonAroundSubnav, AroundSubnav, AllAroundSubnav],
  ])('keeps the season and the choice on %s, which has no link of its own yet', async (_, ofSeason, ofNow, ofAll) => {
    const season = renderToStaticMarkup(await ofSeason(search({ competitie: 'beker' })))

    expect(links(season)).toEqual([
      '/wedstrijden/cijfers/2025-26?competitie=beker',
      '/tegenstanders?competitie=beker',
      '/wedstrijden/zoeken',
    ])
    expect(current(season)).toBeUndefined()

    for (const page of [ofNow, ofAll]) {
      const html = renderToStaticMarkup(await page(search()))

      expect(links(html)).toEqual(['/wedstrijden/cijfers', '/tegenstanders', '/wedstrijden/zoeken'])
      expect(current(html)).toBeUndefined()
    }
  })

  it('keeps the season on Seizoen and the choice on Historie, which have no link of their own yet', async () => {
    const season = renderToStaticMarkup(await OtherSeasonThemeSubnav(search()))
    const now = renderToStaticMarkup(await SeasonThemeSubnav(search()))
    const history = renderToStaticMarkup(await HistorySubnav(search({ competitie: 'europa' })))

    expect(links(season)).toEqual(['/wedstrijden/cijfers/2025-26', '/tegenstanders', '/wedstrijden/zoeken'])
    expect(links(now)).toEqual(['/wedstrijden/cijfers', '/tegenstanders', '/wedstrijden/zoeken'])
    expect(links(history)).toEqual([
      '/wedstrijden/cijfers?competitie=europa',
      '/tegenstanders?competitie=europa',
      '/wedstrijden/zoeken',
    ])

    for (const html of [season, now, history]) {
      expect(current(html)).toBeUndefined()
    }
  })

  it('has the links to Cijfers and Tegenstanders on /wedstrijden, with and without the choice', async () => {
    expect(links(renderToStaticMarkup(await MatchesSubnav(search())))).toEqual([
      '/wedstrijden/cijfers',
      '/tegenstanders',
      '/wedstrijden/zoeken',
    ])
    expect(links(renderToStaticMarkup(await MatchesSubnav(search({ competitie: 'eredivisie' }))))).toEqual([
      '/wedstrijden/cijfers?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
  })

  it('does not repeat a choice that the page does not know', async () => {
    expect(links(renderToStaticMarkup(await SeasonMatchesSubnav(search({ competitie: 'alle' }))))).toEqual([
      '/wedstrijden/cijfers/2025-26',
      '/tegenstanders',
      '/wedstrijden/zoeken',
    ])
  })

  it('marks Cijfers on /wedstrijden/cijfers and on the page of a season, and keeps the choice and the season', async () => {
    const figures = renderToStaticMarkup(await FiguresSubnav(search({ competitie: 'eredivisie' })))
    const season = renderToStaticMarkup(await SeasonFiguresSubnav(search({ competitie: 'eredivisie' }, '2023-24')))

    expect(links(figures)).toEqual([
      '/wedstrijden/cijfers?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
    expect(links(season)).toEqual([
      '/wedstrijden/cijfers/2023-24?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])

    for (const html of [figures, season]) {
      expect(current(html)).toBe('Cijfers')
    }
  })

  it('marks Cijfers on the page with all seasons, which keeps the choice and its own address', async () => {
    const html = renderToStaticMarkup(await AllSeasonsFiguresSubnav(search({ competitie: 'eredivisie' })))

    expect(links(html)).toEqual([
      '/wedstrijden/cijfers/alle?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
    expect(current(html)).toBe('Cijfers')
  })

  it('has the bar of its season on the page of a match, and marks no sub-page', async () => {
    const html = renderToStaticMarkup(await MatchSubnav(search({ competitie: 'eredivisie' }, '2023-24')))

    expect(links(html)).toEqual([
      '/wedstrijden/cijfers/2023-24?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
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

  it('has no bar for Spelers, which has no sub-pages', () => {
    expect(existsSync(new URL('../spelers', import.meta.url))).toBe(false)
  })

  it('marks Tegenstanders on its list and on the page of a club, and keeps the choice', async () => {
    const list = renderToStaticMarkup(await OpponentsSubnav(search({ competitie: 'eredivisie' })))
    const club = renderToStaticMarkup(await ClubSubnav(search({ competitie: 'eredivisie' })))

    for (const html of [list, club]) {
      expect(links(html)).toEqual([
        '/wedstrijden/cijfers?competitie=eredivisie',
        '/tegenstanders?competitie=eredivisie',
        '/wedstrijden/zoeken',
      ])
      expect(current(html)).toBe('Tegenstanders')
    }
  })

  it('marks Zoeken on /wedstrijden/zoeken, which keeps no choice', async () => {
    const html = renderToStaticMarkup(await SearchSubnav(search({ competitie: 'eredivisie' })))

    expect(links(html)).toEqual([
      '/wedstrijden/cijfers?competitie=eredivisie',
      '/tegenstanders?competitie=eredivisie',
      '/wedstrijden/zoeken',
    ])
    expect(current(html)).toBe('Zoeken')
  })

  it('is empty for the home page and every other page', () => {
    expect(Home()).toBeNull()
    expect(NoSubnav()).toBeNull()
  })
})
