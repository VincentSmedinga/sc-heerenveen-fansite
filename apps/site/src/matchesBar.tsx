import type { NavigationSubitem } from '@fansite/design-system'

import { seasonOf } from '@fansite/db/season'
import { NavigationBar } from '@fansite/design-system'

import { type CompetitionChoice, competitionQuery, parseCompetition } from './competition'
import { cupSeasonsOf, europeSeasonsOf } from './cup-europe-seasons'
import { reasonOf } from './errors'
import { matchSearchPath } from './match-search'
import { getAllMatches } from './matches'
import { opponentsPath } from './opponents'
import {
  aroundPath,
  competitionSeasonAddress,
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

/** The pages that count every season, unless their address has a season. */
const alwaysAllSeasons: readonly MatchesSubpage[] = ['cup', 'europe', 'history', 'records']

/**
 * The bar of Wedstrijden for the page the visitor is on, built on the server from the address:
 * the choice in `?competitie=` and the season. A choice that the page does not know is the page
 * "niet gevonden", and then the links go to the default choice instead of repeating it. A page
 * without a choice gives no `searchParams`. It reads data only when the address has a
 * season: the matches, to know whether that season has a cup match or a European one (see
 * `competitionsOf`).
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
  const allSeasons = slug === allSeasonsSlug || (alwaysAllSeasons.includes(current) && season === undefined)
  const { cup, europe } = season === undefined ? { cup: false, europe: false } : await competitionsOf(season)
  const cupSeason = cup ? season : undefined
  const europeSeason = europe ? season : undefined
  const subitems = matchesBarItems({ allSeasons, competition, cupSeason, current, europeSeason, season })

  return <NavigationBar subitems={subitems} />
}

/**
 * The links in the bar under the main menu while the visitor is on Wedstrijden: the eight theme
 * pages, Tegenstanders and Zoeken. A link keeps the season and the choice of competition of the
 * page, where the page it goes to has them. Verloop, Resultaten, Doelpunten and Rondom keep the
 * season, as the main menu does for Wedstrijden and Spelers (see SiteNavigation). From a page
 * of all seasons, Resultaten, Doelpunten and Rondom go to all seasons too, and Verloop, which
 * has no such page, to the current season. Resultaten, Doelpunten, Rondom, Records,
 * Historie and Tegenstanders keep the choice of competition, which is in the address of the
 * page (`?competitie=eredivisie`). Beker keeps the season when it has a cup match
 * (`cupSeason`), and Europa when it has a European match (`europeSeason`). Zoeken has its own
 * filters and keeps nothing.
 */
export function matchesBarItems({
  allSeasons = false,
  competition,
  cupSeason,
  current,
  europeSeason,
  season,
}: {
  /** The visitor is on a page of all seasons. */
  allSeasons?: boolean
  competition: CompetitionChoice
  /** The season of the page, when it has a cup match: the tab Beker goes to its page. */
  cupSeason?: string | undefined
  current: MatchesSubpage
  /** The season of the page, when it has a European match: the tab Europa goes to its page. */
  europeSeason?: string | undefined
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
    {
      current: current === 'cup',
      href: cupSeason === undefined ? cupPath : competitionSeasonAddress(cupPath, cupSeason),
      label: 'Beker',
    },
    {
      current: current === 'europe',
      href: europeSeason === undefined ? europePath : competitionSeasonAddress(europePath, europeSeason),
      label: 'Europa',
    },
    { current: current === 'around', href: ofScope(aroundPath), label: 'Rondom' },
    { current: current === 'opponents', href: `${opponentsPath}${query}`, label: 'Tegenstanders' },
    // The search keeps no choice of competition: it has filters of its own.
    { current: current === 'search', href: matchSearchPath, label: 'Zoeken' },
  ]
}

/**
 * Whether the season has a cup match and a European one, so the tabs Beker and Europa can go to
 * its pages. When the matches can't be read both go to all seasons, and the error is logged.
 */
async function competitionsOf(season: string) {
  try {
    const matches = await getAllMatches()

    return {
      cup: cupSeasonsOf(matches, seasonOf(new Date())).some((cup) => cup.season === season),
      europe: europeSeasonsOf(matches).some((europe) => europe.season === season),
    }
  } catch (error) {
    console.error(`Could not read the cup and European matches for the bar of Wedstrijden: ${reasonOf(error)}`)

    return { cup: false, europe: false }
  }
}
