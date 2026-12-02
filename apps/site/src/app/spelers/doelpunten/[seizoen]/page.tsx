import type { Metadata } from 'next'

import { playerGoalsPath, type SearchParams, seasonOfAddress } from '#src/season-page'

import { playerGoalsMetadata, PlayerGoalsPage } from '../goals-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return playerGoalsMetadata(seasonOfAddress((await params).seizoen, playerGoalsPath))
}

/**
 * Doelpunten of the players of a season other than the current one, such as
 * `/spelers/doelpunten/2025-26`. A season that has no matches in the database is the page
 * "niet gevonden" (see PlayerGoalsPage).
 */
export default async function SeasonPlayerGoalsPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return PlayerGoalsPage({ searchParams, season: seasonOfAddress((await params).seizoen, playerGoalsPath) })
}
