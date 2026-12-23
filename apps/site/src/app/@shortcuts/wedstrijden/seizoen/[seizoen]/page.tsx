import { seasonThemeShortcuts } from '#src/app/wedstrijden/seizoen/season-theme-page'
import { seasonFromSlug } from '#src/seasons'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/**
 * The bar of Seizoen of another season (see `cardShortcuts`). An address that isn't a season
 * has no bar, and the current season is sent to the address without one by the page.
 */
export default async function Shortcuts({ params }: { params: Promise<{ seizoen: string }> }) {
  const season = seasonFromSlug((await params).seizoen)

  return season === undefined ? null : seasonThemeShortcuts(season)
}
