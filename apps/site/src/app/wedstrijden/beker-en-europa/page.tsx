import type { Metadata } from 'next'

import { cupEuropeMetadata, CupEuropePage } from './cup-europe-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => cupEuropeMetadata()

/** Beker en Europa: our matches since 1990/91 per competition, and Europe per country. */
export default function AllSeasonsCupEuropePage() {
  return CupEuropePage()
}
