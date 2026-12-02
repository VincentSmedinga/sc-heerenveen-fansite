import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { playerGoalsMetadata, PlayerGoalsPage } from './goals-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => playerGoalsMetadata(seasonOf(new Date()))

/** Doelpunten of the players of the current season. Another season has its own address. */
export default function CurrentPlayerGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return PlayerGoalsPage({ searchParams, season: seasonOf(new Date()) })
}
