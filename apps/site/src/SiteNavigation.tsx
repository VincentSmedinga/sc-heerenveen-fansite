'use client'

import type { ReactNode } from 'react'

import { Navigation } from '@fansite/design-system'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'

import type { FansMenu } from './fans'

import { readAdminMarker, subscribeToAdminMarker } from './admin-marker'
import { fansGames, fansPath, isAccountPath } from './fans-paths'
import { allSeasonsAddress, seasonFromSlug, seasonSlug } from './seasons'

// The sub-pages of Nieuws, in the bar under the menu: the podcasts, the editors and the
// search. Nieuws itself is the news overview, so there is no separate archive.
const newsSubitems = [
  { href: '/nieuws/podcasts', label: 'Podcasts' },
  { href: '/redactie', label: 'Redactie' },
  { href: '/nieuws/zoeken', label: 'Zoeken' },
]

// The sub-pages of Wedstrijden. Seizoenen comes later.
const opponentsPath = '/tegenstanders'

const matchesPath = '/wedstrijden'

// The theme pages of Wedstrijden. The first four have a season below them, and all but the
// first also have a page with all seasons; Historie, Beker and Europa count every season.
const seasonThemePath = `${matchesPath}/seizoen`

const resultsPath = `${matchesPath}/resultaten`

const goalsPath = `${matchesPath}/doelpunten`

const aroundPath = `${matchesPath}/rondom`

const historyPath = `${matchesPath}/historie`

const cupPath = `${matchesPath}/beker`

const europePath = `${matchesPath}/europa`

const matchesSearchPath = `${matchesPath}/zoeken`

const themeSubitems = [
  { href: seasonThemePath, label: 'Seizoen' },
  { href: resultsPath, label: 'Resultaten' },
  { href: goalsPath, label: 'Doelpunten' },
  { href: aroundPath, label: 'Rondom' },
  { href: historyPath, label: 'Historie' },
  { href: cupPath, label: 'Beker' },
  { href: europePath, label: 'Europa' },
]

const matchesSubitems = [
  ...themeSubitems,
  { href: opponentsPath, label: 'Tegenstanders' },
  { href: matchesSearchPath, label: 'Zoeken' },
]

const playersPath = '/spelers'

// The sub-pages of Spelers: the three theme pages (the first two with the page of each season
// below them, Doelpunten also with a page of all seasons), the overview of all players (by
// name, and by country below it) and the search. The page of a season and the page of a player
// have none of them as their current page.
const playerGoalsPath = `${playersPath}/doelpunten`

const playerPlayingTimePath = `${playersPath}/speeltijd`

const playerHistoryPath = `${playersPath}/historie`

const playersOverviewPath = `${playersPath}/overzicht`

const playersSearchPath = `${playersPath}/zoeken`

const playerThemeSubitems = [
  { href: playerGoalsPath, label: 'Doelpunten' },
  { href: playerPlayingTimePath, label: 'Speeltijd' },
  { href: playerHistoryPath, label: 'Historie' },
]

const playersSubitems = [
  ...playerThemeSubitems,
  { href: playersOverviewPath, label: 'Overzicht' },
  { href: playersSearchPath, label: 'Zoeken' },
]

// The theme pages of the players come before Spelers: the first match decides (see
// seasonOfPath). Historie has no season below it.
const seasonPages = [
  playerGoalsPath,
  playerPlayingTimePath,
  playersPath,
  seasonThemePath,
  resultsPath,
  goalsPath,
  aroundPath,
  matchesPath,
]

const newsPath = '/nieuws'

type MenuItem = {
  external?: true
  href: string
  label: string
  subitems?: { href: string; label: string }[]
}

const adminPath = '/beheer'

const items: MenuItem[] = [
  { href: newsPath, label: 'Nieuws', subitems: newsSubitems },
  { href: matchesPath, label: 'Wedstrijden', subitems: matchesSubitems },
  { href: playersPath, label: 'Spelers', subitems: playersSubitems },
  { external: true, href: 'https://forum.heerenveen.org', label: 'Forum' },
]

// Before Forum, only in the browser of somebody who is logged in (see admin-marker.ts). From
// 30rem the last item of the menu is drawn on the right edge, so Forum stays there and does
// not move. Below 30rem the items are spread over the width, so they shift when it appears.
const adminItem: MenuItem = { href: adminPath, label: 'Beheer' }

const itemsWithAdmin = [...items.slice(0, -1), adminItem, ...items.slice(-1)]

/**
 * The item of the menu and the sub-page that a path belongs to, each as an href, or undefined.
 * Nieuws has the news overview, its sub-pages and the articles of the editors
 * (`/redactie/<name>`), which are in the bar under Redactie; the home page has no item, because
 * it is the front page of the whole site and the logo links to it. Wedstrijden has the page and
 * every page below it, such as the season, and sub-pages of its own: the theme pages, each with
 * the pages below it (`/wedstrijden/resultaten/2025-26`), Zoeken, and Tegenstanders, with the
 * page of each club below it (`/tegenstanders/ado-den-haag`). Spelers has the page and the page
 * of each season below it (`/spelers/2025-26`) and of each player (`/spelers/jan-de-vries`),
 * and five sub-pages: the theme pages Doelpunten and Speeltijd (with the page of each season
 * below them) and Historie, the overview (with the page by country below it) and the search. A
 * path that belongs to no item, such as /bronnen, the home page or a page that does not exist,
 * has neither.
 */
export function currentOf(pathname: string): { item?: string; subitem?: string } {
  const subitem = newsSubitems.find((candidate) => candidate.href === pathname)

  if (subitem !== undefined) {
    return { item: newsPath, subitem: subitem.href }
  }

  if (pathname.startsWith('/redactie/')) {
    return { item: newsPath, subitem: '/redactie' }
  }

  if (pathname === newsPath) {
    return { item: newsPath }
  }

  if (pathname === adminPath || pathname.startsWith(`${adminPath}/`)) {
    return { item: adminPath }
  }

  if (pathname === matchesSearchPath) {
    return { item: matchesPath, subitem: matchesSearchPath }
  }

  const theme = themeSubitems.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))

  if (theme !== undefined) {
    return { item: matchesPath, subitem: theme.href }
  }

  if (pathname === '/wedstrijden' || pathname.startsWith('/wedstrijden/')) {
    return { item: '/wedstrijden' }
  }

  const playerTheme = playerThemeSubitems.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))

  if (playerTheme !== undefined) {
    return { item: playersPath, subitem: playerTheme.href }
  }

  if (pathname === playersOverviewPath || pathname.startsWith(`${playersOverviewPath}/`)) {
    return { item: playersPath, subitem: playersOverviewPath }
  }

  if (pathname === playersSearchPath) {
    return { item: playersPath, subitem: playersSearchPath }
  }

  if (pathname === playersPath || pathname.startsWith(`${playersPath}/`)) {
    return { item: playersPath }
  }

  if (pathname === fansPath) {
    return { item: fansPath }
  }

  if (pathname.startsWith(`${fansPath}/`)) {
    const game = fansGames.map((game) => game.href).find((path) => pathname === path || pathname.startsWith(`${path}/`))

    return game === undefined ? { item: fansPath } : { item: fansPath, subitem: game }
  }

  if (pathname === opponentsPath || pathname.startsWith(`${opponentsPath}/`)) {
    return { item: matchesPath, subitem: opponentsPath }
  }

  return {}
}

/**
 * The address a menu item gets on this path: the address of the season of the page for
 * Wedstrijden and Spelers, so a visitor in a past season stays in it, and the fixed address for
 * every other item and every other page. The current season has no season in its address, so
 * its pages keep the fixed addresses. A path with the current season (`/wedstrijden/2026-27`)
 * is redirected by the page itself to the base address.
 */
export function hrefOf(href: string, pathname: string): string {
  if (allSeasonsPages.includes(href) && countsAllSeasons(pathname)) {
    return allSeasonsAddress(href)
  }

  const season = seasonPages.includes(href) ? seasonOfPath(pathname) : undefined

  return season === undefined ? href : `${href}/${seasonSlug(season)}`
}

/**
 * The menu with Fans between Spelers and Forum, when accounts are on (`fans` is then given, see
 * layout.tsx). The bar of sub-pages has the games that are on, and none when no game is.
 */
function withFans(menu: MenuItem[], fans: FansMenu | undefined): MenuItem[] {
  if (fans === undefined) {
    return menu
  }

  const fansItem: MenuItem = {
    href: fansPath,
    label: 'Fans',
    ...(fans.subitems.length > 0 && { subitems: fans.subitems }),
  }
  const players = menu.findIndex((item) => item.href === playersPath)

  return [...menu.slice(0, players + 1), fansItem, ...menu.slice(players + 1)]
}

/**
 * The pages that have an address for all seasons, `<page>/alle` (see `allSeasonsAddress`).
 * "Alle seizoenen" goes along to these and to no other page: a page without one has the current
 * season, which is its own address.
 */
const allSeasonsPages: readonly string[] = [playerGoalsPath, resultsPath, goalsPath, aroundPath]

/**
 * The list pages that count all seasons. Their address is the page with one word after it,
 * without `alle` (see season-page.ts), so each of them is named here.
 */
const allSeasonsLists: readonly string[] = [
  `${playerGoalsPath}/doelpuntenmakers`,
  `${playerGoalsPath}/hattricks`,
  `${playerGoalsPath}/matchwinnaars`,
  `${aroundPath}/scheidsrechters`,
]

/**
 * Whether a path counts all seasons: the page with all seasons of a page that has one, as
 * `…/rondom/alle`, or a list page over all seasons, such as the one with all goal scorers.
 */
const countsAllSeasons = (pathname: string) =>
  allSeasonsLists.includes(pathname) || allSeasonsPages.some((page) => pathname === allSeasonsAddress(page))

/**
 * The season in the address of a page that has one: `/wedstrijden/2023-24`,
 * `/wedstrijden/resultaten/2023-24` and `/spelers/2023-24`. A path without a season, such as
 * `/wedstrijden`, and one whose last part is not a season, such as `/wedstrijden/kies` or
 * `/wedstrijden/onzin`, has none. The check is the one the pages use (`seasonFromSlug`).
 */
export function seasonOfPath(pathname: string): string | undefined {
  const base = seasonPages.find((candidate) => pathname.startsWith(`${candidate}/`))

  return base === undefined ? undefined : seasonFromSlug(pathname.slice(base.length + 1))
}

/**
 * The main menu of the site, under the header: the news, the matches, the
 * players and the forum, and for somebody who is logged in to the admin Beheer before the
 * forum. The server never renders Beheer: the HTML is the same for every visitor, and the
 * browser adds the item after hydrating when it finds the mark of admin-marker.ts.
 *
 * The news and the matches have a bar with their sub-pages under the menu. The menu marks
 * the item the visitor is on, and the bar the sub-page. A layout gets no path, so this is a
 * client component: usePathname gives the path, also when the server renders the HTML.
 *
 * The addresses of the items are fixed, except Wedstrijden and Spelers on the page of a
 * season: they take the season of the page along (see `hrefOf`). The links of the bar of Nieuws
 * are fixed too. The bars of Wedstrijden and Spelers are different: their links keep the season
 * and the choice of competition of the page, and the choice is in the query string, which a
 * client component in a layout can only read with `useSearchParams` and a Suspense boundary,
 * and that would touch every page. So the pages of Wedstrijden and Spelers draw the bar on the
 * server (the slot `@subnav`, see layout.tsx) and hand it in as `subnav`. The sub-pages listed
 * here only tell which one is the current one, and give the bar when there is no slot.
 *
 * On a sub-page the item Nieuws, Wedstrijden or Spelers is not the current page itself (the
 * design system gives it `aria-current="true"` then); only on /nieuws and on an article of the
 * editors, on /wedstrijden and /spelers, and on the page of a season below them, is it.
 */
export function SiteNavigation({ fans, subnav }: { fans?: FansMenu | undefined; subnav?: ReactNode }) {
  const pathname = usePathname()
  const here = currentOf(pathname)
  // The server and the first render in the browser have no item: the HTML is the same for
  // everyone, and the mark is read right after hydrating.
  const loggedIn = useSyncExternalStore(subscribeToAdminMarker, readAdminMarker, () => false)

  return (
    <Navigation
      appearance="header"
      items={withFans(loggedIn ? itemsWithAdmin : items, fans && isAccountPath(pathname) ? { subitems: [] } : fans).map(
        (item) => ({
          ...item,
          href: hrefOf(item.href, pathname),
          ...((item.href === matchesPath || item.href === playersPath) && subnav !== undefined && { bar: subnav }),
          current: item.href === here.item && here.subitem === undefined,
          ...(item.subitems && {
            // The bars of Wedstrijden and Spelers come from the slot, so these links are the
            // fixed ones, for a page without a slot.
            subitems: item.subitems.map((subitem) => ({ ...subitem, current: subitem.href === here.subitem })),
          }),
        }),
      )}
      label="Hoofdmenu"
    />
  )
}
