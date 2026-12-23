import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { playerGoalsShortcuts } from '#src/app/spelers/doelpunten/goals-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Doelpunten of Spelers (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return playerGoalsShortcuts(seasonOf(new Date()), searchParams)
}
