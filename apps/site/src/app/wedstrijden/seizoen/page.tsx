import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import { seasonThemeMetadata, SeasonThemePage } from './season-theme-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => seasonThemeMetadata(seasonOf(new Date()))

/** Seizoen of the current season. Another season has an address of its own. */
export default function CurrentSeasonThemePage() {
  return SeasonThemePage({ season: seasonOf(new Date()) })
}
