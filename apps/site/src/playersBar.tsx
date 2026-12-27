import type { NavigationSubitem } from '@fansite/design-system'

import { seasonOf } from '@fansite/db/season'
import { NavigationBar } from '@fansite/design-system'

import { type CompetitionChoice, competitionQuery, parseCompetition } from './competition'
import {
  playerGoalsPath,
  playerPlayingTimePath,
  playerRecordsPath,
  playersOverviewPath,
  playerSquadsPath,
  playersSearchPath,
  type SearchParams,
} from './season-page'
import { allSeasonsAddress, allSeasonsSlug, seasonAddress, seasonFromSlug } from './seasons'

/**
 * The sub-page of Spelers that the visitor is on, or none (the page of a season and the page of
 * a player).
 */
export type PlayersSubpage = 'goals' | 'overview' | 'playing-time' | 'records' | 'search' | 'squads' | undefined

/**
 * The bar of Spelers for the page the visitor is on, built on the server from the address: the
 * choice in `?competitie=` and the season. A choice that the page does not know is the page
 * "niet gevonden", and then the links go to the default choice instead of repeating it. A page
 * without a choice gives no `searchParams`. It reads no data, so it costs nothing next to the
 * page. It is the bar of Wedstrijden (see `MatchesBar`) for the pages of the players.
 */
export async function PlayersBar({
  current,
  searchParams,
  seasonSlug: slug,
}: {
  current: PlayersSubpage
  searchParams?: Promise<SearchParams>
  /**
   * The season in the address of the page, when it has one, or `alle` for all seasons. On the
   * page of a player the part is the name of the player: it is not a season, so it is ignored.
   */
  seasonSlug?: string
}) {
  const competition = parseCompetition((await searchParams)?.['competitie']) ?? 'all'
  const season = slug === undefined ? undefined : seasonFromSlug(slug)
  // Selecties counts every season, so from there Doelpunten goes to all seasons too.
  const allSeasons = slug === allSeasonsSlug || current === 'squads'

  return <NavigationBar subitems={playersBarItems({ allSeasons, competition, current, season })} />
}

/**
 * The links in the bar under the main menu while the visitor is on Spelers: the three theme
 * pages, Records, Overzicht and Zoeken. Doelpunten and Speeltijd keep the season of the page,
 * as the main menu does for Spelers and Wedstrijden (see SiteNavigation), and the choice of
 * competition, which is in the address of the page (`?competitie=eredivisie`). From a page of
 * all seasons and from Selecties, Doelpunten goes to all seasons, and Speeltijd, which has no
 * such page, to the current season. Selecties gives no `searchParams`, since it has no choice,
 * so its links have none. Records has the choice but no season. Overzicht and Zoeken have no
 * season and no choice.
 */
export function playersBarItems({
  allSeasons = false,
  competition,
  current,
  season,
}: {
  /** The visitor is on a page of all seasons, or on one that counts every season. */
  allSeasons?: boolean
  competition: CompetitionChoice
  current: PlayersSubpage
  season?: string | undefined
}): NavigationSubitem[] {
  const query = competitionQuery(competition)
  const now = seasonOf(new Date())
  const ofSeason = (path: string) => (season === undefined ? path : seasonAddress(path, season, now))

  return [
    {
      current: current === 'goals',
      href: `${allSeasons ? allSeasonsAddress(playerGoalsPath) : ofSeason(playerGoalsPath)}${query}`,
      label: 'Doelpunten',
    },
    {
      current: current === 'playing-time',
      href: `${ofSeason(playerPlayingTimePath)}${query}`,
      label: 'Speeltijd',
    },
    { current: current === 'records', href: `${playerRecordsPath}${query}`, label: 'Records' },
    { current: current === 'squads', href: playerSquadsPath, label: 'Selecties' },
    { current: current === 'overview', href: playersOverviewPath, label: 'Overzicht' },
    { current: current === 'search', href: playersSearchPath, label: 'Zoeken' },
  ]
}
