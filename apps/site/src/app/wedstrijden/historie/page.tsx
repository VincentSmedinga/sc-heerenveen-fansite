import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { historyMetadata, HistoryPage } from './history-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => historyMetadata()

/** Historie: every season since 1990/91 side by side. */
export default function AllSeasonsHistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return HistoryPage({ searchParams })
}
