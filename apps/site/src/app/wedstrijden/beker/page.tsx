import type { Metadata } from 'next'

import { cupMetadata, CupPage } from './cup-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => cupMetadata()

/** Beker: how far we got in the KNVB Beker in each season since 1990/91. */
export default function AllSeasonsCupPage() {
  return CupPage()
}
