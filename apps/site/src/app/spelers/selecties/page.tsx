import type { Metadata } from 'next'

import { playerSquadsMetadata, PlayerSquadsPage } from './squads-page'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => playerSquadsMetadata()

/** Selecties: what the squads and the scorers say over all seasons. */
export default function PlayersSquadsPage() {
  return PlayerSquadsPage()
}
