import type { Metadata } from 'next'

import { playerHistoryMetadata, PlayerHistoryPage } from './history-page'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => playerHistoryMetadata()

/** Historie of the players: what the squads and the scorers say over all seasons. */
export default function PlayersHistoryPage() {
  return PlayerHistoryPage()
}
