import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the list of the referees, a page below Rondom of all seasons, which stays current
 * and links where it links there.
 */
export default function AllRefereesSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return MatchesBar({ current: 'around', searchParams, seasonSlug: allSeasonsSlug })
}
