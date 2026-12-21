import type { SearchParams } from '#src/season-page'

import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to: the bar reads `?competitie=`.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page of all players of a season such as
 * /spelers/speeltijd/2025-26/alle-spelers, with Speeltijd as the current sub-page.
 */
export default async function SeasonAllPlayersSubnav({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  return PlayersBar({ current: 'playing-time', searchParams, seasonSlug: (await params).seizoen })
}
