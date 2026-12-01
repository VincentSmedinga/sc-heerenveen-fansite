import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Rondom of all seasons, /wedstrijden/rondom/alle: no current sub-page.
 * The page has a fixed folder next to `[seizoen]`, so it needs a route of its own here.
 */
export default function AllAroundSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: undefined, searchParams })
}
