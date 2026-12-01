import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { allResultsMetadata, AllResultsPage } from '../all-results-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => allResultsMetadata()

/** Resultaten of all seasons since 1990/91, which is not a season. */
export default function AllSeasonsResultsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return AllResultsPage({ searchParams })
}
