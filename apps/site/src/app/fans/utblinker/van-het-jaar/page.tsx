import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'

import { fansPath } from '#src/fans-paths'
import { ratingFigures, yearWinners } from '#src/fans/season-ratings'
import { pageAreas } from '#src/page-areas'
import { YearWinnerCards, yearWinnersSource } from '#src/SupporterRatingsCards'

const areas = pageAreas({ back: true, main: ['winners'] })

// The list is read from the database when a request comes in, so the build never does. The data
// is kept for a minute (`ratingFigures`), and the page is the same for every visitor.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => ({
  robots: { follow: false, index: false },
  title: 'Útblinker van het jaar',
})

/**
 * The page "Uitblinker van het jaar" (issues 1474, 1613 and 1667): a card for each season with
 * its best player, the newest first, in two columns, from the season ratings that supporters
 * gave. The card of the best of all seasons stands out.
 */
export default async function YearWinnersPage() {
  const winners = yearWinners(await ratingFigures(), new Date())

  return (
    <Page.Main areas={areas}>
      <Page.Back>
        <Text>
          <Link href={`${fansPath}/utblinker`} icon="arrow-left">
            Útblinker
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>Útblinker van het jaar</Heading>
        <Text appearance="intro">Deze spelers kregen van jullie de hoogste gemiddelde cijfers:</Text>
      </Page.Cell>
      <Page.Cell area="winners">
        <YearWinnerCards winners={winners} />
        {winners.length === 0 ? null : <Text appearance="meta">{yearWinnersSource}</Text>}
      </Page.Cell>
    </Page.Main>
  )
}
