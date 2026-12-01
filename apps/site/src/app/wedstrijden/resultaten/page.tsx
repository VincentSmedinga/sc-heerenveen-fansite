import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { resultsMetadata, ResultsPage } from './results-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => resultsMetadata(seasonOf(new Date()))

/** Resultaten of the current season. Another season has an address of its own. */
export default function CurrentResultsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return ResultsPage({ searchParams, season: seasonOf(new Date()) })
}
