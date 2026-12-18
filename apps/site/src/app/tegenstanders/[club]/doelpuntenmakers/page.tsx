import type { Metadata } from 'next'

import type { SearchParams } from '#src/season-page'

import { clubScorersMetadata, ClubScorersPage } from '../club-scorers-page'

// Render on each request, so the build never reads the database. The readings are cached by
// opponents.ts.
export const dynamic = 'force-dynamic'

type Params = { club: string }

/** Every player who scored against one club (#727). An unknown slug is "niet gevonden". */
export default async function ClubScorersRoute({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  return ClubScorersPage({ searchParams, slug: (await params).club })
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return clubScorersMetadata((await params).club)
}
