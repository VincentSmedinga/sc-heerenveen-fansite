import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { parseCompetition } from '#src/competition'
import { DataLine, missingData } from '#src/DataLine'
import { ListPage } from '#src/ListPage'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor } from '#src/matches'
import { refereesCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
import { PointsLine } from '#src/PointsLine'
import { comparedRefereesOf } from '#src/referees'
import { noTopReferee, RefereesListTable, refereesSentence } from '#src/RefereesCard'
import { allRefereesPath, aroundPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

const title = 'Scheidsrechters sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(allRefereesPath, title)

/**
 * Scheidsrechters sinds 1990/91, `/wedstrijden/rondom/scheidsrechters` (#2058): every
 * referee with enough matches in one table, in the order of the card Scheidsrechters of all
 * seasons, which shows the top and leads here. The table also has the years of each referee
 * (#2075), so the page has the wider main column. A value of `?competitie=` that is not known,
 * or given twice, is the page "niet gevonden". It works without JavaScript; sorting needs it.
 */
export default async function AllRefereesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(allRefereesPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allRefereesPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const { known, played, points, referees, rows } = comparedRefereesOf(matches, competition)
  const search = matchLinksOf(referees === 0 ? [] : await readSearchableMatches(allRefereesPath), { competition })

  return (
    <ListPage
      address={allRefereesPath}
      back={{ anchor: refereesCard.id, label: 'Rondom', path: allSeasonsAddress(aroundPath) }}
      competition={competition}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      line={referees === 0 ? undefined : refereesSentence(referees)}
      matches={matches}
      title={title}
      wide
    >
      {referees === 0 ? (
        <Text>{noTopReferee}</Text>
      ) : (
        <>
          <RefereesListTable points={points} refereeLink={search.referee} rows={rows} />
          <PointsLine points={points} />
          <DataLine missing={[missingData(known, played, 'de scheidsrechter')]} />
        </>
      )}
    </ListPage>
  )
}
