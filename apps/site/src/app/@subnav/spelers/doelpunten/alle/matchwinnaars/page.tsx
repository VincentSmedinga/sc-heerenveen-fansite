import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the list of all match winners, a page below Doelpunten of all seasons, which stays
 * current and links where it links there.
 */
export default function AllMatchWinnersSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayersBar({ current: 'goals', searchParams, seasonSlug: allSeasonsSlug })
}
