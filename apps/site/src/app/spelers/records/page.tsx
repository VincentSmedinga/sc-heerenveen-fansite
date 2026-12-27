import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { playerRecordsMetadata, PlayerRecordsPage } from './records-page'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => playerRecordsMetadata()

/** Records of the players since 1990/91. */
export default function SpelersRecordsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayerRecordsPage({ searchParams })
}
