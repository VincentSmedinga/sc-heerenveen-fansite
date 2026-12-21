import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { allPlayersMetadata, AllPlayersPage } from '../all-players-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => allPlayersMetadata(seasonOf(new Date()))

/**
 * All players of the current season with all their figures (#2309). Another season has its own
 * address, `/spelers/speeltijd/2025-26/alle-spelers`. This fixed address goes before the season
 * of `[seizoen]`, so `alle-spelers` is never read as one.
 */
export default function CurrentAllPlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return AllPlayersPage({ searchParams, season: seasonOf(new Date()) })
}
