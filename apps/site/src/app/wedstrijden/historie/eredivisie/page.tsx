import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { allTimeCardId, allTimeHeading, allTimePath } from '#src/alltime-eredivisie'
import { getAllTimeEredivisie } from '#src/alltime-eredivisie-data'
import { AllTimeEredivisieTable } from '#src/AllTimeEredivisieTable'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { pageMetadata } from '#src/metadata'
import { OpponentsCredit } from '#src/OpponentViews'
import { pageAreas } from '#src/page-areas'
import { historyPath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'
import { ThemeNotice } from '#src/ThemePage'

// Render on each request, so the build never reads the database. getAllTimeEredivisie caches
// the data itself.
export const dynamic = 'force-dynamic'

/**
 * The table, or undefined when it can't be read (the error is logged): a page that throws gets
 * an empty page with a 500 from Next.js, so the page shows the error page itself, in the HTML.
 * The page and its metadata share the reading per request.
 */
const loadTable = cache(async () => {
  try {
    return await getAllTimeEredivisie()
  } catch (error) {
    console.error(`Could not read the final standings for ${allTimePath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Eredivisie sinds 1990/91, `/wedstrijden/historie/eredivisie` (#2044): the final standings of
 * our Eredivisie seasons added up, one row per club, with no choice of season or competition.
 * A link above the heading goes back to Historie, whose card leads here. It works without
 * JavaScript.
 */
export default async function AllTimeEredivisiePage() {
  const table = await loadTable()

  if (table === undefined) {
    return <ServerError retryHref={allTimePath} />
  }

  const { clubs, pages, seasons } = table
  const last = seasons.at(-1)

  return (
    <Page.Main areas={pageAreas({ back: true, main: ['table', 'credit'] })}>
      <Page.Back>
        <Text>
          <Link href={`${historyPath}#${allTimeCardId}`} icon="arrow-left">
            Historie
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>{allTimeHeading}</Heading>
        {last === undefined ? null : (
          <Text appearance="meta">
            {`We telden de eindstanden van onze Eredivisieseizoenen op, tot en met ${last}. Tot en met 1994/95 gaf een zege 2 punten, daarna 3. 2019/20 stopte in maart 2020 en telt mee met de stand van toen.`}
          </Text>
        )}
        <FailedPartNotice />
      </Page.Cell>
      <Page.Cell area="table">
        {last === undefined ? (
          <ThemeNotice>We hebben nog geen eindstanden.</ThemeNotice>
        ) : (
          <AllTimeEredivisieTable clubs={clubs} last={last} />
        )}
      </Page.Cell>
      <Page.Cell area="credit">
        <OpponentsCredit edited={false} pages={pages} seasons={seasons} />
      </Page.Cell>
    </Page.Main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadTable()) === undefined ? errorMetadata() : pageMetadata(allTimePath, allTimeHeading)
}
