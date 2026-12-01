import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { goalsMetadata, GoalsPage } from './goals-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => goalsMetadata(seasonOf(new Date()))

/** Doelpunten of the current season. Another season has an address of its own. */
export default function CurrentGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return GoalsPage({ searchParams, season: seasonOf(new Date()) })
}
