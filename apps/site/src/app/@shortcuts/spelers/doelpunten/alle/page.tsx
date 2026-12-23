import type { SearchParams } from '#src/season-page'

import { allPlayerGoalsShortcuts } from '#src/app/spelers/doelpunten/all-goals-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Doelpunten of Spelers of all seasons (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return allPlayerGoalsShortcuts(searchParams)
}
