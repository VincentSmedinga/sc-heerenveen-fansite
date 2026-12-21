import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/speeltijd/alle-spelers, with Speeltijd as the current sub-page: the page
 * is a child of Speeltijd and has no item of its own.
 */
export default function AllPlayersSubnav({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayersBar({ current: 'playing-time', searchParams })
}
