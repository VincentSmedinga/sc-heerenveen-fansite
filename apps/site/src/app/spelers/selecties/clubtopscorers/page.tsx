import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { cache } from 'react'

import { clubTopScorersOf } from '#src/all-time-players'
import { ClubTopScorersTable } from '#src/AllTimePlayersCards'
import { DataLine } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import { getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource } from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { clubTopScorersPath, playerGoalsPath, playerSquadsPath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Clubtopscorers sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadClubTopScorers = cache(async () => {
  try {
    const [matches, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, matches, pages, seasons, source }
  } catch (error) {
    console.error(`Could not read the matches for ${clubTopScorersPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Clubtopscorers sinds 1990/91, `/spelers/selecties/clubtopscorers` (#2061): the club top
 * scorer of every season in one table, the newest first. It counts what the card Clubtopscorer
 * per seizoen on Selecties counts, which leads here: every competition. Like Selecties it has
 * no choice of competition and does not read `?competitie=`. It works without JavaScript.
 */
export default async function ClubTopScorersPage() {
  const loaded = await loadClubTopScorers()

  if (loaded === undefined) {
    return <ServerError retryHref={clubTopScorersPath} />
  }

  const { edited, matches, pages, seasons, source } = loaded
  const topScorers = clubTopScorersOf(matches, 'all')
  const line =
    topScorers.length === 1
      ? 'De clubtopscorer van 1 seizoen.'
      : `De clubtopscorer van elk van de ${formatNumber(topScorers.length)} seizoenen, het nieuwste bovenaan.`

  return (
    <ListPage
      address={clubTopScorersPath}
      back={{ anchor: 'clubtopscorer-per-seizoen', label: 'Selecties', path: playerSquadsPath }}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={topScorers.length === 0 ? undefined : line}
      title={title}
    >
      {topScorers.length === 0 ? (
        <Text>We kennen nog geen clubtopscorer.</Text>
      ) : (
        <>
          <ClubTopScorersTable
            competition="all"
            current={seasonOf(new Date())}
            matches={matches}
            path={playerGoalsPath}
            seasons={topScorers}
          />
          <DataLine limits={['in alle wedstrijden']} />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadClubTopScorers()) === undefined ? errorMetadata() : pageMetadata(clubTopScorersPath, title)
}
