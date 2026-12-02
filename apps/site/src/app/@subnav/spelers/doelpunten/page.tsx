import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/doelpunten, with Doelpunten as the current sub-page.
 */
export default function PlayerGoalsSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayersBar({ current: 'goals', searchParams })
}
