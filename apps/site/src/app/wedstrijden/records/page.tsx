import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { recordsMetadata, RecordsPage } from './records-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => recordsMetadata()

/** Records: the biggest, the longest and the milestones since 1990/91. */
export default function AllSeasonsRecordsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return RecordsPage({ searchParams })
}
