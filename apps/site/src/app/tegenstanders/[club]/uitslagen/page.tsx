import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { clubScoresMetadata, ClubScoresPage } from '../club-scores-page'

// Render on each request, so the build never reads the database. The readings are cached by
// opponents.ts.
export const dynamic = 'force-dynamic'

type Params = { club: string }

/** Every score against one club (#2615). An unknown slug is "niet gevonden". */
export default async function ClubScoresRoute({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return ClubScoresPage({ searchParams, slug: (await params).club })
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return clubScoresMetadata((await params).club)
}
