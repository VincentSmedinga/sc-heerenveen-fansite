import type { Metadata } from 'next'

import { europeMetadata, EuropePage } from './europe-page'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => europeMetadata()

/** Europa: our European seasons since 1990/91, and the countries of our opponents there. */
export default function AllSeasonsEuropePage() {
  return EuropePage()
}
