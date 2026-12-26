import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { competitionParam, competitionWords, parseCompetition } from '#src/competition'
import { ListPage } from '#src/ListPage'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, scoreCountsOf } from '#src/matches'
import { scoreCountsCard } from '#src/matchShortcuts'
import { ScoreCountsBody } from '#src/MatchViews'
import { OpponentsCredit } from '#src/OpponentViews'
import { allScoresPath, resultsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

const title = 'Alle uitslagen sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(allScoresPath, title)

/**
 * Alle uitslagen sinds 1990/91, `/wedstrijden/resultaten/alle/uitslagen` (#2615): every score
 * of all seasons, in the form of the card Uitslagen geteld of Resultaten of all seasons, which
 * shows the most frequent ones and leads here. It keeps the choice of competition of that card,
 * and a value of `?competitie=` that is not known, or given twice, is the page "niet
 * gevonden". It works without JavaScript.
 */
export default async function AllScoresPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const chosen = parseCompetition((await searchParams)[competitionParam])

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(allScoresPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allScoresPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const counts = scoreCountsOf(matches, competition)

  return (
    <ListPage
      address={allScoresPath}
      back={{
        anchor: scoreCountsCard.id,
        label: `Terug naar ${scoreCountsCard.name}`,
        path: allSeasonsAddress(resultsPath),
      }}
      competition={competition}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      title={title}
    >
      {counts.length === 0 ? (
        <Text>We hebben nog geen uitslagen.</Text>
      ) : (
        <ScoreCountsBody
          counts={counts}
          search={matchLinksOf(await readSearchableMatches(allScoresPath), { competition })}
          words={
            competition === 'all'
              ? undefined
              : competitionWords(
                  competition,
                  matches.map((match) => match.competition),
                )
          }
        />
      )}
    </ListPage>
  )
}
