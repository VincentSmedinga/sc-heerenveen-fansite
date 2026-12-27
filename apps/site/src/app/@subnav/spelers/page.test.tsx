import { existsSync, readdirSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SeasonPlayersSubnav from './[seizoen]/page'
import SeasonPlayerGoalsSubnav from './doelpunten/[seizoen]/page'
import AllPlayerGoalsSubnav from './doelpunten/alle/page'
import AllScorersSubnav from './doelpunten/doelpuntenmakers/page'
import AllMatchWinnersSubnav from './doelpunten/matchwinnaars/page'
import AllMultipleGoalsSubnav from './doelpunten/meerdere-doelpunten/page'
import PlayerGoalsSubnav from './doelpunten/page'
import PlayersByCountrySubnav from './overzicht/land/page'
import PlayersOverviewSubnav from './overzicht/page'
import PlayersSubnav from './page'
import PlayerRecordsSubnav from './records/page'
import ClubTopScorersSubnav from './selecties/clubtopscorers/page'
import PlayersSquadsSubnav from './selecties/page'
import SeasonPlayingTimeSubnav from './speeltijd/[seizoen]/page'
import PlayingTimeSubnav from './speeltijd/page'
import PlayerSearchSubnav from './zoeken/page'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-02T13:40:00Z'))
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

/** Every page of Spelers that has a bar with a current link, as the route draws it. */
const themePages: [string, string, (query: Query) => Promise<React.ReactNode> | React.ReactNode][] = [
  ['Doelpunten', 'of the current season', (query) => PlayerGoalsSubnav(search(query))],
  ['Doelpunten', 'of another season', (query) => SeasonPlayerGoalsSubnav(search(query))],
  ['Doelpunten', 'of all seasons', (query) => AllPlayerGoalsSubnav(search(query))],
  ['Doelpunten', 'of the list of all scorers', (query) => AllScorersSubnav(search(query))],
  ['Speeltijd', 'of the current season', (query) => PlayingTimeSubnav(search(query))],
  ['Speeltijd', 'of another season', (query) => SeasonPlayingTimeSubnav(search(query))],
  ['Records', 'of the players', (query) => PlayerRecordsSubnav(search(query))],
  ['Selecties', 'of all seasons', () => PlayersSquadsSubnav()],
  ['Selecties', 'of the list of club top scorers', () => ClubTopScorersSubnav()],
  ['Overzicht', 'by name', () => PlayersOverviewSubnav()],
  ['Overzicht', 'by country', () => PlayersByCountrySubnav()],
  ['Zoeken', 'of the players', () => PlayerSearchSubnav()],
]

describe('the slot @subnav, for the bar of Spelers in the main menu', () => {
  describe.each([
    ['all scorers', AllScorersSubnav],
    ['the matches with more goals', AllMultipleGoalsSubnav],
    ['all match winners', AllMatchWinnersSubnav],
  ])('on the list of %s', (_, ListSubnav) => {
    it.each([{}, { competitie: 'beker' }, { competitie: 'onzin' }])(
      'has the links of the page of all seasons, with %o',
      async (query) => {
        const html = await draw(ListSubnav(search(query)))
        const choice = query.competitie === 'beker' ? '?competitie=beker' : ''

        expect(linkTo(html, 'Doelpunten')).toBe(`/spelers/doelpunten/alle${choice}`)
        expect(links(html)).toEqual(links(await draw(AllPlayerGoalsSubnav(search(query)))))
      },
    )
  })

  // What the bar keeps on the way from one page to the next, one row for each row of the table
  // in the issue.
  it.each([
    {
      click: 'Speeltijd',
      from: 'Doelpunten 1999/00, Beker',
      page: () => SeasonPlayerGoalsSubnav(search({ competitie: 'beker' }, '1999-00')),
      to: '/spelers/speeltijd/1999-00?competitie=beker',
    },
    {
      click: 'Doelpunten',
      from: 'Speeltijd 1999/00',
      page: () => SeasonPlayingTimeSubnav(search({}, '1999-00')),
      to: '/spelers/doelpunten/1999-00',
    },
    {
      click: 'Doelpunten',
      from: 'Speeltijd 1999/00, Eredivisie',
      page: () => SeasonPlayingTimeSubnav(search({ competitie: 'eredivisie' }, '1999-00')),
      to: '/spelers/doelpunten/1999-00?competitie=eredivisie',
    },
    {
      click: 'Speeltijd',
      from: 'Doelpunten, alle seizoenen',
      page: () => AllPlayerGoalsSubnav(search()),
      to: '/spelers/speeltijd',
    },
    {
      click: 'Speeltijd',
      from: 'Doelpunten, alle seizoenen, Beker',
      page: () => AllPlayerGoalsSubnav(search({ competitie: 'beker' })),
      to: '/spelers/speeltijd?competitie=beker',
    },
    {
      click: 'Doelpunten',
      from: 'Selecties',
      page: () => PlayersSquadsSubnav(),
      to: '/spelers/doelpunten/alle',
    },
    {
      click: 'Speeltijd',
      from: 'Selecties',
      page: () => PlayersSquadsSubnav(),
      to: '/spelers/speeltijd',
    },
    {
      click: 'Selecties',
      from: 'Doelpunten 2023/24, Beker',
      page: () => SeasonPlayerGoalsSubnav(search({ competitie: 'beker' }, '2023-24')),
      to: '/spelers/selecties',
    },
    {
      click: 'Selecties',
      from: 'Speeltijd 2023/24',
      page: () => SeasonPlayingTimeSubnav(search({}, '2023-24')),
      to: '/spelers/selecties',
    },
    {
      click: 'Selecties',
      from: 'Doelpunten, alle seizoenen',
      page: () => AllPlayerGoalsSubnav(search({ competitie: 'beker' })),
      to: '/spelers/selecties',
    },
    {
      click: 'Doelpunten',
      from: 'the selection of 2023/24',
      page: () => SeasonPlayersSubnav(search({}, '2023-24')),
      to: '/spelers/doelpunten/2023-24',
    },
    {
      click: 'Speeltijd',
      from: 'the selection of 2023/24',
      page: () => SeasonPlayersSubnav(search({}, '2023-24')),
      to: '/spelers/speeltijd/2023-24',
    },
    { click: 'Doelpunten', from: 'the selection of 2025/26', page: () => PlayersSubnav(), to: '/spelers/doelpunten' },
    {
      click: 'Speeltijd',
      from: 'the selection of the current season',
      page: () => PlayersSubnav(),
      to: '/spelers/speeltijd',
    },
  ])('goes from $from by $click to $to', async ({ click, page, to }) => {
    expect(linkTo(await draw(page()), click)).toBe(to)
  })

  it.each(themePages)('goes from %s, the page %s, to Overzicht and Zoeken without anything', async (_, __, page) => {
    const html = await draw(page({ competitie: 'beker' }))

    expect(linkTo(html, 'Overzicht')).toBe('/spelers/overzicht')
    expect(linkTo(html, 'Zoeken')).toBe('/spelers/zoeken')
  })

  it.each(themePages)('marks %s, the page %s, and has the six links', async (theme, _, page) => {
    const html = await draw(page({}))

    expect(links(html)).toHaveLength(6)
    expect(current(html)).toBe(theme)
    expect(html.match(/aria-current/g)).toHaveLength(1)
  })

  it('has the six links in this order, as one list in the bar', async () => {
    const html = await draw(PlayersSubnav())

    expect(html).toContain('class="hf-navigation-bar"')
    expect(
      [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [label, href]),
    ).toEqual([
      ['Doelpunten', '/spelers/doelpunten'],
      ['Speeltijd', '/spelers/speeltijd'],
      ['Records', '/spelers/records'],
      ['Selecties', '/spelers/selecties'],
      ['Overzicht', '/spelers/overzicht'],
      ['Zoeken', '/spelers/zoeken'],
    ])
  })

  it('marks no sub-page on the selection of a season', async () => {
    expect(current(await draw(PlayersSubnav()))).toBeUndefined()
    expect(current(await draw(SeasonPlayersSubnav(search({}, '2023-24'))))).toBeUndefined()
  })

  it('has the bar without a season and without a current link on the page of a player', async () => {
    const html = await draw(SeasonPlayersSubnav(search({}, 'jan-de-vries')))

    expect(links(html)).toEqual([
      '/spelers/doelpunten',
      '/spelers/speeltijd',
      '/spelers/records',
      '/spelers/selecties',
      '/spelers/overzicht',
      '/spelers/zoeken',
    ])
    expect(current(html)).toBeUndefined()
  })

  it('does not repeat a choice that the page does not know', async () => {
    expect(await draw(SeasonPlayerGoalsSubnav(search({ competitie: 'alle' })))).not.toContain('competitie')
  })

  it('has a route in the slot for every page of Spelers', () => {
    // A page without a route here shows no bar: Next.js draws default.tsx instead.
    const app = new URL('../../', import.meta.url).pathname
    const pagesUnder = (dir: string): string[] =>
      readdirSync(`${app}${dir}`, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? pagesUnder(`${dir}/${entry.name}`) : entry.name === 'page.tsx' ? [dir] : [],
      )
    const missing = pagesUnder('spelers').filter((route) => !existsSync(`${app}@subnav/${route}/page.tsx`))

    expect(missing).toEqual([])
  })
})
