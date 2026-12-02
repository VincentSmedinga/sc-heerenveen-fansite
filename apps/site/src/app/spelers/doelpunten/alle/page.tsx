import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { allPlayerGoalsMetadata, AllPlayerGoalsPage } from '../all-goals-page'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => allPlayerGoalsMetadata()

/** Doelpunten of the players over all seasons since 1990/91, which is not a season. */
export default function AllSeasonsPlayerGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return AllPlayerGoalsPage({ searchParams })
}
