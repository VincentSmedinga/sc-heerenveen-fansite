import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { playerPlayingTimeMetadata, PlayerPlayingTimePage } from './playing-time-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => playerPlayingTimeMetadata(seasonOf(new Date()))

/** Speeltijd of the players of the current season. Another season has its own address. */
export default function CurrentPlayerPlayingTimePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayerPlayingTimePage({ searchParams, season: seasonOf(new Date()) })
}
