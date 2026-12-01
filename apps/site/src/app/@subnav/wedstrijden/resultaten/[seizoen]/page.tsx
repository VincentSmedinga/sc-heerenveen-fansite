import type { SearchParams } from '#src/season-page'

import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Resultaten of a season such as /wedstrijden/resultaten/2025-26, with Resultaten as
 * the current sub-page.
 */
export default async function SeasonResultsSubnav({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  return MatchesBar({ current: 'results', searchParams, seasonSlug: (await params).seizoen })
}
