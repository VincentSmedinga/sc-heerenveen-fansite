import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { aroundShortcuts } from '#src/app/wedstrijden/rondom/around-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Rondom (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return aroundShortcuts(seasonOf(new Date()), searchParams)
}
