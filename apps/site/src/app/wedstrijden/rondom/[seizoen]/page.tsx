import type { Metadata } from 'next'

import { aroundPath, type SearchParams, seasonOfAddress } from '#src/season-page'

import { aroundMetadata, AroundPage } from '../around-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return aroundMetadata(seasonOfAddress((await params).seizoen, aroundPath))
}

/**
 * Rondom of a season other than the current one, such as
 * `/wedstrijden/rondom/2025-26`. A season that has no matches in the database is the page
 * "niet gevonden" (see AroundPage).
 */
export default async function SeasonAroundPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return AroundPage({ searchParams, season: seasonOfAddress((await params).seizoen, aroundPath) })
}
