import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'

import { DataLine, missingData } from '#src/DataLine'
import { ListPage } from '#src/ListPage'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { refereesCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
import { dutchRefereesOf } from '#src/referees'
import { RefereesListTable } from '#src/RefereesCard'
import { aroundPath, dutchRefereesPath } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

const title = 'Scheidsrechters in Nederland sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(dutchRefereesPath, title)

/**
 * Scheidsrechters in Nederland sinds 1990/91, `/wedstrijden/rondom/scheidsrechters/nederland`
 * (#2244): every referee of our matches that were not European, in one table, the one with the
 * most matches first, as the card on Rondom shows the top of. It has no choice of competition
 * and does not read `?competitie=`. It works without JavaScript; sorting needs it.
 */
export default async function DutchRefereesPage() {
  const loaded = await loadAllSeasons(dutchRefereesPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={dutchRefereesPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const { known, played, referees, rows } = dutchRefereesOf(matches, 'all')
  const search = matchLinksOf(referees === 0 ? [] : await readSearchableMatches(dutchRefereesPath), {
    competition: 'all',
  })

  return (
    <ListPage
      address={dutchRefereesPath}
      back={{ anchor: refereesCard.id, label: 'Rondom', path: allSeasonsAddress(aroundPath) }}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      title={title}
      wide
    >
      {referees === 0 ? (
        <Text>We kennen nog geen scheidsrechter van een wedstrijd in Nederland.</Text>
      ) : (
        <>
          <RefereesListTable refereeLink={search.referee} rows={rows} />
          <DataLine missing={[missingData(known, played, 'de scheidsrechter')]} />
        </>
      )}
    </ListPage>
  )
}
