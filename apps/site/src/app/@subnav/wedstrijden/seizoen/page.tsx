import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of /wedstrijden/seizoen, which has no link of its own in it yet. Without this route
 * the address would get the bar of a season.
 */
export default function SeasonThemeSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: undefined, searchParams })
}
