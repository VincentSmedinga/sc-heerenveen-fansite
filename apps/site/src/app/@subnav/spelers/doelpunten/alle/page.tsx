import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'
import { allSeasonsSlug } from '#src/seasons'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of Doelpunten of all seasons, /spelers/doelpunten/alle. The page has a fixed folder
 * next to `[seizoen]`, so it needs a route of its own here.
 */
export default function AllPlayerGoalsSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayersBar({ current: 'goals', searchParams, seasonSlug: allSeasonsSlug })
}
