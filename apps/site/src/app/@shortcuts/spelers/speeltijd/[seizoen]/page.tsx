import type { SearchParams } from '#src/season-page'

import { playingTimeShortcuts } from '#src/app/spelers/speeltijd/playing-time-page'
import { seasonFromSlug } from '#src/seasons'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/**
 * The bar of Speeltijd of another season (see `cardShortcuts`). An address that isn't a season
 * has no bar, and the current season is sent to the address without one by the page.
 */
export default async function Shortcuts({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  const season = seasonFromSlug((await params).seizoen)

  return season === undefined ? null : playingTimeShortcuts(season, searchParams)
}
