import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Doelpunten of all seasons, /wedstrijden/doelpunten/alle, with Doelpunten as the
 * current sub-page. The page has a fixed folder next to `[seizoen]`, so it needs a route of its
 * own here.
 */
export default function AllGoalsSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'goals', searchParams, seasonSlug: allSeasonsSlug })
}
