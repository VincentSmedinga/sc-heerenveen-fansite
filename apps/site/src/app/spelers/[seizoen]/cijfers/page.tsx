import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { playerRatingsMetadata, PlayerRatingsPageView } from '#src/app/spelers/player-ratings-page'
import { isSeasonAddress, type SearchParams } from '#src/season-page'

// Render on each request, so the build never reads the database.
export const dynamic = 'force-dynamic'

// The folder is named after the season, but here it is always a player: see ../page.tsx.
type Params = { seizoen: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const slug = (await params).seizoen

  return isSeasonAddress(slug) ? {} : playerRatingsMetadata(slug)
}

/**
 * The page with every rating the fans gave a player, such as
 * `/spelers/jan-de-vries/cijfers` (#2647). A season has no such page.
 */
export default async function PlayerRatingsListPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<SearchParams>
}) {
  const slug = (await params).seizoen

  if (isSeasonAddress(slug)) {
    notFound()
  }

  return PlayerRatingsPageView({ searchParams, slug })
}
