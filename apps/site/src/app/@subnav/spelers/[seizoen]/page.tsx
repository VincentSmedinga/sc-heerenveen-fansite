import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page of a season such as /spelers/2025-26: Doelpunten and Speeltijd go to the
 * same season. The same address is the page of a player (`/spelers/jan-de-vries`), which is not
 * a season, so the bar has no season and no current sub-page there.
 */
export default async function SeasonPlayersSubnav({ params }: { params: Promise<{ seizoen: string }> }) {
  return PlayersBar({ current: undefined, seasonSlug: (await params).seizoen })
}
