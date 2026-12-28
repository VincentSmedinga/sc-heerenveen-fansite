import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { seasonFromSlug } from '#src/seasons'

import { cupSeasonMetadata, CupSeasonPage } from './cup-season-page'

// Render on each request, so the build never reads the database.
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ seizoen: string }> }

/** The season in the address, or the page "niet gevonden" when it is no season. */
async function seasonOfParams(params: Props['params']) {
  const season = seasonFromSlug((await params).seizoen)

  if (season === undefined) {
    notFound()
  }

  return season
}

export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  cupSeasonMetadata(await seasonOfParams(params))

/** The KNVB Beker of one season, such as /wedstrijden/beker/2008-09. */
export default async function SeasonCupPage({ params }: Props) {
  return CupSeasonPage({ season: await seasonOfParams(params) })
}
