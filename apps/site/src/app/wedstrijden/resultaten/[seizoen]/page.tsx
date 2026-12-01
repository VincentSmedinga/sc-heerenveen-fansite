import type { Metadata } from 'next'

import { resultsPath, type SearchParams, seasonOfAddress } from '#src/season-page'

import { resultsMetadata, ResultsPage } from '../results-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return resultsMetadata(seasonOfAddress((await params).seizoen, resultsPath))
}

/**
 * Resultaten of a season other than the current one, such as
 * `/wedstrijden/resultaten/2025-26`. A season that has no matches in the database is the page
 * "niet gevonden" (see ResultsPage).
 */
export default async function SeasonResultsPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return ResultsPage({ searchParams, season: seasonOfAddress((await params).seizoen, resultsPath) })
}
