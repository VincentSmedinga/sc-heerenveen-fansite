import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { allGoalsMetadata, AllGoalsPage } from '../all-goals-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => allGoalsMetadata()

/** Doelpunten of all seasons since 1990/91, which is not a season. */
export default function AllSeasonsGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return AllGoalsPage({ searchParams })
}
