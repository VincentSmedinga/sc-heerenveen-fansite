import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the list of the matches with more goals, a list over all seasons under Doelpunten,
 * which stays current and links where Doelpunten of all seasons links.
 */
export default function AllMultipleGoalsSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayersBar({ current: 'goals', searchParams, seasonSlug: allSeasonsSlug })
}
