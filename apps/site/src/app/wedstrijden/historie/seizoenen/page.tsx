import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { parseCompetition } from '#src/competition'
import { ListPage } from '#src/ListPage'
import { sourceOf } from '#src/match-sources'
import { choiceFor, homeAwayOf } from '#src/matches'
import { seasonsCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
import { historyPath, type SearchParams, seasonListPath } from '#src/season-page'
import { SeasonsList } from '#src/SeasonBySeasonCard'
import { seasonTalliesOf, unknownResultsOf } from '#src/seasonTally'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, readFinalPlaces, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

const title = 'Seizoenen in cijfers sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(seasonListPath, title)

/**
 * Seizoenen in cijfers sinds 1990/91, `/wedstrijden/historie/seizoenen` (#2057): every season
 * in one table with all its columns, which the visitor can sort. It shows what the card
 * Seizoenen in cijfers on Historie shows of its latest five, and that card leads here. A value
 * of `?competitie=` that is not known, or given twice, is the page "niet gevonden". It works
 * without JavaScript, without the sorting.
 */
export default async function AllSeasonsListPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(seasonListPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={seasonListPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: seasonListPath,
    back: { anchor: seasonsCard.id, label: 'Historie', path: historyPath },
    competition,
    matches,
    title,
  }

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return (
      <ListPage {...layout}>
        <Text>We hebben nog geen uitslagen.</Text>
      </ListPage>
    )
  }

  const count = seasons.length === 1 ? '1 seizoen' : `${seasons.length} seizoenen`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      line={`${count}, het nieuwste bovenaan. Een seizoen linkt naar zijn pagina Verloop.`}
    >
      <SeasonsList
        choice={competition}
        competitions={matches.map((match) => match.competition)}
        current={seasonOf(new Date())}
        leagueTallies={seasonTalliesOf(matches, 'league')}
        places={await readFinalPlaces(seasonListPath)}
        seasons={seasons}
        tallies={seasonTalliesOf(matches, competition)}
        unknownResults={unknownResultsOf(matches, competition)}
      />
    </ListPage>
  )
}
