import { seasonOf } from '@fansite/db/season'

import { seasonThemeShortcuts } from '#src/app/wedstrijden/seizoen/season-theme-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Seizoen (see `cardShortcuts`). */
export default function Shortcuts() {
  return seasonThemeShortcuts(seasonOf(new Date()))
}
