import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { seasonFromSlug } from '#src/seasons'

import { europeSeasonMetadata, EuropeSeasonPage } from './europe-season-page'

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
  europeSeasonMetadata(await seasonOfParams(params))

/** Europa in one season, such as /wedstrijden/europa/2008-09. */
export default async function SeasonEuropePage({ params }: Props) {
  return EuropeSeasonPage({ season: await seasonOfParams(params) })
}
