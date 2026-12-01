import type { Metadata } from 'next'

import { goalsPath, type SearchParams, seasonOfAddress } from '#src/season-page'

import { goalsMetadata, GoalsPage } from '../goals-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return goalsMetadata(seasonOfAddress((await params).seizoen, goalsPath))
}

/**
 * Doelpunten of a season other than the current one, such as
 * `/wedstrijden/doelpunten/2025-26`. A season that has no matches in the database is the page
 * "niet gevonden" (see GoalsPage).
 */
export default async function SeasonGoalsPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return GoalsPage({ searchParams, season: seasonOfAddress((await params).seizoen, goalsPath) })
}
