import { playerShortcuts } from '#src/app/spelers/player-page'
import { playersShortcuts } from '#src/app/spelers/players-page'
import { isSeasonAddress, type SearchParams } from '#src/season-page'
import { seasonFromSlug } from '#src/seasons'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page of a player (see `playerShortcutsOf`), or of the page Spelers of another
 * season, such as /spelers/2025-26 (see `cardShortcuts`). An address that looks like a season
 * and isn't one has no bar.
 */
export default async function PlayerShortcuts({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<SearchParams>
}) {
  const slug = (await params).seizoen

  if (!isSeasonAddress(slug)) {
    return playerShortcuts({ searchParams, slug })
  }

  const season = seasonFromSlug(slug)

  return season === undefined ? null : playersShortcuts(season)
}
