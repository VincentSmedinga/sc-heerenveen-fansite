import type { SearchParams } from '#src/season-page'

import { allResultsShortcuts } from '#src/app/wedstrijden/resultaten/all-results-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Resultaten of all seasons (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return allResultsShortcuts(searchParams)
}
