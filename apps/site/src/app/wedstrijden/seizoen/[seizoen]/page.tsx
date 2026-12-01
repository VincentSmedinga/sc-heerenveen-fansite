import type { Metadata } from 'next'

import { seasonOfAddress, seasonThemePath } from '#src/season-page'

import { seasonThemeMetadata, SeasonThemePage } from '../season-theme-page'

// Render on each request, so the build never reads the database. getMatchData caches the data
// itself.
export const dynamic = 'force-dynamic'

type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return seasonThemeMetadata(seasonOfAddress((await params).seizoen, seasonThemePath))
}

/**
 * Seizoen of a season other than the current one, such as `/wedstrijden/seizoen/2025-26`. A
 * season that has no matches in the database is the page "niet gevonden" (see SeasonThemePage).
 */
export default async function OtherSeasonThemePage({ params }: { params: Promise<Params> }) {
  return SeasonThemePage({ season: seasonOfAddress((await params).seizoen, seasonThemePath) })
}
