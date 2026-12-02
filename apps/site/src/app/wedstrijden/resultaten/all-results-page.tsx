import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { RecordsCard } from '#src/AllSeasonsCards'
import { parseCompetition } from '#src/competition'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, homeAwayOf, playedMatchesOf } from '#src/matches'
import { HomeAwayCard, ScoreCountsCard } from '#src/MatchViews'
import { OpponentsCredit } from '#src/OpponentViews'
import { pointsOverSeasons } from '#src/points'
import { resultsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { resultsKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { OpponentsLinkCard } from '#src/ThemeLinks'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'
import { WeekdaysCard } from '#src/WeekdaysCard'

/** The address of Resultaten of all seasons, `/wedstrijden/resultaten/alle`. */
export const allResultsPath = '/wedstrijden/resultaten/alle'

/** The title, description and canonical address of Resultaten of all seasons. */
export const allResultsMetadata = (): Promise<Metadata> =>
  themeAllSeasonsMetadata(allResultsPath, 'Resultaten sinds 1990/91')

/**
 * Resultaten of all seasons since 1990/91, `/wedstrijden/resultaten/alle`: the theme page of
 * a season (see ResultsPage) with every card counting every match, and the card Records of all
 * seasons. A value of `?competitie=` that is not known, or given twice, is the page "niet
 * gevonden".
 */
export async function AllResultsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(allResultsPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allSeasonsAddress(resultsPath)} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={resultsPath} seasons={seasons} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return (
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Resultaten"
      />
    )
  }

  const since = seasons.at(-1) ?? '1990/91'
  const search = matchLinksOf(await readSearchableMatches(allResultsPath), { competition })
  // Three points for a win in every season, and the cards say so when one gave two.
  const points = pointsOverSeasons(playedMatchesOf(matches, competition))

  return (
    <ThemePage
      choices={choices}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={resultsKeyFigures(
        homeAwayOf(matches, competition).total,
        competition,
        matches.map((match) => match.competition),
        { points, since },
      )}
      main={{
        cards: (
          <>
            <ScoreCountsCard
              beside
              competition={competition}
              matches={matches}
              search={search}
              since={since}
              surface="default"
            />
            <WeekdaysCard competition={competition} matches={matches} points={points} since={since} surface="default" />
          </>
        ),
        label: 'De uitslagen en de dagen van de week',
      }}
      side={{
        cards: (
          <>
            <HomeAwayCard
              competition={competition}
              matches={matches}
              points={points}
              search={search}
              since={since}
              surface="soft"
            />
            <RecordsCard competition={competition} matches={matches} now={new Date()} since={since} />
            <OpponentsLinkCard competition={competition} />
          </>
        ),
        label: 'Thuis en uit, de records en de tegenstanders',
      }}
      theme="Resultaten"
    />
  )
}
