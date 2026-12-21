import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'

import { awayStadiumsOf } from '#src/away-stadiums'
import { DataLine, missingData } from '#src/DataLine'
import { ListPage } from '#src/ListPage'
import { sourceOf } from '#src/match-sources'
import { stadiumsCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
import { aroundPath, stadiumsPath } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { StadiumsListTable } from '#src/StadiumsCard'
import { loadAllSeasons, readAwayStadiumMatches, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. The reads cache the data
// themselves.
export const dynamic = 'force-dynamic'

const title = 'Stadions sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(stadiumsPath, title)

/**
 * Stadions sinds 1990/91, `/wedstrijden/rondom/stadions` (#2245): every stadium where we played
 * without being at home, in one table, the one with the most matches first, as the card on
 * Rondom shows the top of. It has no choice of competition and does not read `?competitie=`.
 * It works without JavaScript; sorting needs it.
 */
export default async function StadiumsPage() {
  const loaded = await loadAllSeasons(stadiumsPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={stadiumsPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const { known, played, rows, stadiums } = awayStadiumsOf(await readAwayStadiumMatches(stadiumsPath), 'all')

  return (
    <ListPage
      address={stadiumsPath}
      back={{ anchor: stadiumsCard.id, label: 'Rondom', path: allSeasonsAddress(aroundPath) }}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      title={title}
      wide
    >
      {stadiums === 0 ? (
        <Text>We kennen nog geen stadion van een wedstrijd die niet thuis was.</Text>
      ) : (
        <>
          <StadiumsListTable rows={rows} />
          <DataLine missing={[missingData(known, played, 'het stadion')]} />
        </>
      )}
    </ListPage>
  )
}
