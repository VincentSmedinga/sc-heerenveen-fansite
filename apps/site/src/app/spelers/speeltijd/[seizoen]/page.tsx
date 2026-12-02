import type { Metadata } from 'next'

import { playerPlayingTimePath, type SearchParams, seasonOfAddress } from '#src/season-page'

import { playerPlayingTimeMetadata, PlayerPlayingTimePage } from '../playing-time-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return playerPlayingTimeMetadata(seasonOfAddress((await params).seizoen, playerPlayingTimePath))
}

/**
 * Speeltijd of the players of a season other than the current one, such as
 * `/spelers/speeltijd/2005-06`. A season that has no matches in the database is the page "niet
 * gevonden" (see PlayerPlayingTimePage). There is no `/spelers/speeltijd/alle`: `alle` is no
 * season, so it is "niet gevonden" too.
 */
export default async function SeasonPlayerPlayingTimePage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return PlayerPlayingTimePage({
    searchParams,
    season: seasonOfAddress((await params).seizoen, playerPlayingTimePath),
  })
}
