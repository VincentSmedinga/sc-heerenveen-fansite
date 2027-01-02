import type { PageShortcutsItem } from '@fansite/design-system'

import type { PlayerPage } from './player-page'
import type { PlayerSeason } from './player-seasons'

import { goalQuartersOf, playerRecordOf, seasonBarsOf } from './player-charts'
import { playerAgainstCardId } from './PlayerAgainstCard'
import { playerCareerCardId } from './PlayerCareerCard'
import { goalQuartersTitle, playerChartIds } from './PlayerChartsCards'
import { playerMilestonesCardId } from './PlayerMilestonesCard'
import { playerPlacesCardId } from './PlayerPlacesCard'
import { playerRatingsCardId } from './PlayerRatingsCard'
import { playerSeasonsCardId, playerSeasonsTable } from './PlayerSeasonsCard'

/**
 * The links in the bar "Op deze pagina:" of the page of a player: one to each card his page
 * has, in the order of a narrow screen, with short labels that don't break on a phone. A card
 * he has no data for is not on the page, so it has no link (see `PlayerPageView`); with fewer
 * than two links there is no bar. The ids are those of the headings (a test checks it). The
 * card Cijfers van de fans (#1466) is there when the page has it (`ratings`), between Per
 * seizoen and Loopbaan, as on the page. The card Tegen ons (#1545) stands after Loopbaan
 * (`against`). The card Basis of bank (#1880) stands after it, last in the main
 * column, when the page has it (`how`): it follows the choice of competition, which this
 * function doesn't know. The cards of the side column come last, first Plek op het veld
 * (#3078, `places`) and then the results. The card
 * Mijlpalen (#2475) stands after Per seizoen, when the page has it (`milestones`). The label of
 * the goals per quarter follows the squad, as the card does (`inSquadNow`, #2807).
 */
export function playerShortcutsOf(
  seasons: readonly PlayerSeason[],
  line: PlayerPage['line'],
  ratings = false,
  against = false,
  how = false,
  milestones = false,
  inSquadNow = false,
  places = false,
): PageShortcutsItem[] {
  const goalkeeper = line === 'doelman'
  const bars = seasonBarsOf(seasons, line)
  const items: PageShortcutsItem[] = [
    ...(seasons.length > 0 && playerSeasonsTable(seasons, goalkeeper).columns.length > 0
      ? [{ href: `#${playerSeasonsCardId}`, label: 'Per seizoen' }]
      : []),
    ...(milestones ? [{ href: `#${playerMilestonesCardId}`, label: 'Mijlpalen' }] : []),
    ...(seasons.length > 0 && ratings ? [{ href: `#${playerRatingsCardId}`, label: 'Cijfers van de fans' }] : []),
    ...(seasons.length > 0 ? [{ href: `#${playerCareerCardId}`, label: 'Loopbaan' }] : []),
    ...(against ? [{ href: `#${playerAgainstCardId}`, label: 'Tegen ons' }] : []),
    ...(how ? [{ href: `#${playerChartIds.how}`, label: 'Basis of bank' }] : []),
    ...(places ? [{ href: `#${playerPlacesCardId}`, label: 'Plek op het veld' }] : []),
    ...(playerRecordOf(seasons, goalkeeper) === undefined
      ? []
      : [{ href: `#${playerChartIds.record}`, label: 'Uitslagen' }]),
    ...(bars === undefined ? [] : [{ href: `#${playerChartIds.seasons}`, label: bars.title }]),
    ...(goalQuartersOf(seasons) === undefined
      ? []
      : [{ href: `#${playerChartIds.quarters}`, label: goalQuartersTitle(inSquadNow) }]),
  ]

  return items.length < 2 ? [] : items
}
