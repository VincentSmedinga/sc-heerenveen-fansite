import { SeasonPicker } from '@fansite/design-system'

import { pickerPathOf } from './season-page'
import { allSeasonsChoice, allSeasonsSlug, seasonChoices, seasonSlug } from './seasons'

/**
 * The season picker of the pages of the cup and of Europa: "Alle seizoenen", which is `path`,
 * and each of `seasons`, the newest first. The page of a season without a match of its
 * competition has its own season in it too. It works without JavaScript (see the route `kies`).
 */
export function CompetitionSeasonPicker({
  path,
  season,
  seasons,
}: {
  /** The address of the page of all seasons. */
  path: string
  season?: string
  seasons: readonly string[]
}) {
  const listed = season === undefined ? seasons : [...new Set([...seasons, season])].toSorted().toReversed()

  return (
    <SeasonPicker
      action={pickerPathOf(path)}
      options={[allSeasonsChoice, ...seasonChoices(listed)]}
      size="small"
      value={season === undefined ? allSeasonsSlug : seasonSlug(season)}
    />
  )
}
