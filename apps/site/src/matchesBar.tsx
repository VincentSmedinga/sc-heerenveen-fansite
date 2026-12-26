import type { NavigationSubitem } from '@fansite/design-system'

import { seasonOf } from '@fansite/db/season'
import { NavigationBar } from '@fansite/design-system'

import { type CompetitionChoice, competitionQuery, parseCompetition } from './competition'
import { matchSearchPath } from './match-search'
import { opponentsPath } from './opponents'
import {
  aroundPath,
  cupPath,
  europePath,
  goalsPath,
  historyPath,
  recordsPath,
  resultsPath,
  type SearchParams,
  seasonThemePath,
} from './season-page'
import { allSeasonsAddress, allSeasonsSlug, seasonAddress, seasonFromSlug } from './seasons'

/** The sub-page of Wedstrijden that the visitor is on, or none (the page of a season). */
export type MatchesSubpage =
  | 'around'
  | 'cup'
  | 'europe'
  | 'goals'
  | 'history'
  | 'opponents'
  | 'records'
  | 'results'
  | 'search'
  | 'season'
  | undefined

/** The pages that count every season and have no season below them. */
const alwaysAllSeasons: readonly MatchesSubpage[] = ['cup', 'europe', 'history', 'records']

/**
 * The bar of Wedstrijden for the page the visitor is on, built on the server from the address:
 * the choice in `?competitie=` and the season. A choice that the page does not know is the page
 * "niet gevonden", and then the links go to the default choice instead of repeating it. A page
 * without a choice gives no `searchParams`. It reads no data, so it costs nothing next to the
 * page.
 */
export async function MatchesBar({
  current,
  searchParams,
  seasonSlug: slug,
}: {
  current: MatchesSubpage
  searchParams?: Promise<SearchParams>
  /** The season in the address of the page, when it has one, or `alle` for all seasons. */
  seasonSlug?: string
}) {
  const competition = parseCompetition((await searchParams)?.['competitie']) ?? 'all'
  const season = slug === undefined ? undefined : seasonFromSlug(slug)
  const allSeasons = slug === allSeasonsSlug || alwaysAllSeasons.includes(current)

  return <NavigationBar subitems={matchesBarItems({ allSeasons, competition, current, season })} />
}

/**
 * The links in the bar under the main menu while the visitor is on Wedstrijden: the eight theme
 * pages, Tegenstanders and Zoeken. A link keeps the season and the choice of competition of the
 * page, where the page it goes to has them. Verloop, Resultaten, Doelpunten and Rondom keep the
 * season, as the main menu does for Wedstrijden and Spelers (see SiteNavigation). From a page
 * of all seasons, Resultaten, Doelpunten and Rondom go to all seasons too, and Verloop, which
 * has no such page, to the current season. Resultaten, Doelpunten, Rondom, Records,
 * Historie and Tegenstanders keep the choice of competition, which is in the address of the
 * page (`?competitie=eredivisie`). Zoeken has its own filters and keeps nothing.
 */
export function matchesBarItems({
  allSeasons = false,
  competition,
  current,
  season,
}: {
  /** The visitor is on a page of all seasons. */
  allSeasons?: boolean
  competition: CompetitionChoice
  current: MatchesSubpage
  season?: string | undefined
}): NavigationSubitem[] {
  const query = competitionQuery(competition)
  const now = seasonOf(new Date())
  const ofSeason = (path: string) => (season === undefined ? path : seasonAddress(path, season, now))
  const ofScope = (path: string) => `${allSeasons ? allSeasonsAddress(path) : ofSeason(path)}${query}`

  return [
    { current: current === 'season', href: ofSeason(seasonThemePath), label: 'Verloop' },
    { current: current === 'results', href: ofScope(resultsPath), label: 'Resultaten' },
    { current: current === 'goals', href: ofScope(goalsPath), label: 'Doelpunten' },
    { current: current === 'records', href: `${recordsPath}${query}`, label: 'Records' },
    { current: current === 'history', href: `${historyPath}${query}`, label: 'Historie' },
    { current: current === 'cup', href: cupPath, label: 'Beker' },
    { current: current === 'europe', href: europePath, label: 'Europa' },
    { current: current === 'around', href: ofScope(aroundPath), label: 'Rondom' },
    { current: current === 'opponents', href: `${opponentsPath}${query}`, label: 'Tegenstanders' },
    // The search keeps no choice of competition: it has filters of its own.
    { current: current === 'search', href: matchSearchPath, label: 'Zoeken' },
  ]
}
