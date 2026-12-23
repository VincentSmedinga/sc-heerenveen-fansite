import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { resultsShortcuts } from '#src/app/wedstrijden/resultaten/results-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Resultaten (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return resultsShortcuts(seasonOf(new Date()), searchParams)
}
