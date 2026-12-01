import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Doelpunten of a season such as /wedstrijden/doelpunten/2025-26: no current
 * sub-page, and Cijfers of the same season.
 */
export default async function SeasonGoalsSubnav({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  return MatchesBar({ current: undefined, searchParams, seasonSlug: (await params).seizoen })
}
