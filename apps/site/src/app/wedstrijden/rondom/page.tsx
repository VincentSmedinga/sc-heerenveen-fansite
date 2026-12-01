import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import type { SearchParams } from '#src/season-page'

import { aroundMetadata, AroundPage } from './around-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => aroundMetadata(seasonOf(new Date()))

/** Rondom of the current season. Another season has an address of its own. */
export default function CurrentAroundPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return AroundPage({ searchParams, season: seasonOf(new Date()) })
}
