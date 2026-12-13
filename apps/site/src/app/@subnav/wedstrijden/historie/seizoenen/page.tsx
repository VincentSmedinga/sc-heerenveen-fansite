import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of /wedstrijden/historie/seizoenen, a page below Historie, which stays current and
 * keeps the choice of competition.
 */
export default function AllSeasonsListSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'history', searchParams })
}
