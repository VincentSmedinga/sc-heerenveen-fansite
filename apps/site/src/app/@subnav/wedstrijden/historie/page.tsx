import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of /wedstrijden/historie, with Historie as the current sub-page. Without this route
 * the address would get the bar of a season.
 */
export default function HistorySubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'history', searchParams })
}
