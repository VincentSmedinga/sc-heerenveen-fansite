import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page with every score of all seasons, with Resultaten as the current
 * sub-page, as on Resultaten of all seasons.
 */
export default function AllScoresSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'results', searchParams, seasonSlug: allSeasonsSlug })
}
