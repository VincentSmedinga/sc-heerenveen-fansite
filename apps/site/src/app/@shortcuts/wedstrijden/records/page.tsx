import type { SearchParams } from '#src/season-page'

import { recordsShortcuts } from '#src/app/wedstrijden/records/records-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Records (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return recordsShortcuts(searchParams)
}
