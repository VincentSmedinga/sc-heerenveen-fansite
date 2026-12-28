import { SeasonPicker } from '@fansite/design-system'

import { cupPath, pickerPathOf } from './season-page'
import { allSeasonsChoice, allSeasonsSlug, seasonChoices, seasonSlug } from './seasons'

/**
 * The season picker of the pages of the cup: "Alle seizoenen", which is /wedstrijden/beker,
 * and each season with a cup match, the newest first. The page of a season without a cup match
 * has its own season in it too. It works without JavaScript (see the route `kies`).
 */
export function CupSeasonPicker({ season, seasons }: { season?: string; seasons: readonly string[] }) {
  const listed = season === undefined ? seasons : [...new Set([...seasons, season])].toSorted().toReversed()

  return (
    <SeasonPicker
      action={pickerPathOf(cupPath)}
      options={[allSeasonsChoice, ...seasonChoices(listed)]}
      size="small"
      value={season === undefined ? allSeasonsSlug : seasonSlug(season)}
    />
  )
}
