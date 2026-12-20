import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the list of the referees in the Netherlands, a list over all seasons under
 * Rondom, which stays current and links where Rondom of all seasons links.
 */
export default function DutchRefereesSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'around', searchParams, seasonSlug: allSeasonsSlug })
}
