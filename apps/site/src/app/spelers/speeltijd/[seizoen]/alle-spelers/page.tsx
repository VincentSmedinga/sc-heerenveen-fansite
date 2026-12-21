import type { Metadata } from 'next'

import { allPlayersMetadata, AllPlayersPage } from '#src/app/spelers/speeltijd/all-players-page'
import { allPlayersPath, type SearchParams, seasonOfAddress } from '#src/season-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return allPlayersMetadata(seasonOfAddress((await params).seizoen, allPlayersPath))
}

/**
 * All players of a season other than the current one with all their figures, such as
 * `/spelers/speeltijd/2025-26/alle-spelers`. A season that has no matches in the database is
 * the page "niet gevonden" (see AllPlayersPage), and so is an address that is no season. The
 * current season goes to the address without a season.
 */
export default async function SeasonAllPlayersPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return AllPlayersPage({
    searchParams,
    season: seasonOfAddress((await params).seizoen, allPlayersPath),
  })
}
