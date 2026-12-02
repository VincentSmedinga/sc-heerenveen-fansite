import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Doelpunten of a season such as /spelers/doelpunten/2025-26, with Doelpunten as the
 * current sub-page.
 */
export default async function SeasonPlayerGoalsSubnav({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  return PlayersBar({ current: 'goals', searchParams, seasonSlug: (await params).seizoen })
}
