import type { SearchParams } from '#src/season-page'

import { historyShortcuts } from '#src/app/wedstrijden/historie/history-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Historie (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return historyShortcuts(searchParams)
}
