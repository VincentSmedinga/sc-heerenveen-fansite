import { seasonOf } from '@fansite/db/season'

import { playersShortcuts } from '#src/app/spelers/players-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Spelers of the current season (see `cardShortcuts`). */
export default function Shortcuts() {
  return playersShortcuts(seasonOf(new Date()))
}
