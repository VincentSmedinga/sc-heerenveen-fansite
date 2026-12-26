import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Heading, Page, Text } from '@fansite/design-system'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { highestGradeRows } from '#src/fans/highest-grades'
import { HighestGradesCard } from '#src/fans/HighestGradesCard'
import { findFirstRatedMatch } from '#src/fans/rating'
import { ratingFigures, yearWinners } from '#src/fans/season-ratings'
import { pageAreas } from '#src/page-areas'
import { YearWinnerCards, yearWinnersSource } from '#src/SupporterRatingsCards'

const startDay = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', year: 'numeric' })

/** The day of the first match that counts, in a sentence: "9 januari 2027". */
const startDayText = (match: { matchDate: string }) => startDay.format(new Date(`${match.matchDate}T12:00:00Z`))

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
 * gave. The card of the best of all seasons stands out. Above them stands the card with the
 * highest grades of one match (issue 2683).
 */
export default async function YearWinnersPage() {
  const now = new Date()
  const winners = yearWinners(await ratingFigures(), now)
  const first = await findFirstRatedMatch(getDatabase().db)
  const highest = await highestGradeRows()
  // The seasons of which the page shows data, for the credit under it.
  const seasons = [seasonOf(now), ...winners.map((winner) => winner.season), ...highest.map((row) => row.season)]

  return (
    <Page.Main areas={areas}>
      <BackLink href={`${fansPath}/utblinker`}>Útblinker</BackLink>
      <Page.Cell area="head">
        <Heading level={1}>Útblinker van het jaar</Heading>
        <Text appearance="intro">Deze spelers kregen van jullie de hoogste gemiddelde cijfers:</Text>
        {first === undefined || first.season !== seasonOf(now) ? null : (
          <Text>{`Dit seizoen tellen de wedstrijden vanaf ${startDayText(first)}.`}</Text>
        )}
      </Page.Cell>
      <Page.Cell area="winners">
        <HighestGradesCard rows={highest} />
        <YearWinnerCards winners={winners} />
        {winners.length === 0 ? null : <Text appearance="meta">{yearWinnersSource}</Text>}
        {await seasonsCredit({
          seasons,
          squadSeasons: seasons,
        })}
      </Page.Cell>
    </Page.Main>
  )
}
