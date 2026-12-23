import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { playingTimeShortcuts } from '#src/app/spelers/speeltijd/playing-time-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Speeltijd (see `cardShortcuts`). */
export default function Shortcuts({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return playingTimeShortcuts(seasonOf(new Date()), searchParams)
}
