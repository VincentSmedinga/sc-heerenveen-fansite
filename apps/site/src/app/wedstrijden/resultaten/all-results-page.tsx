import type { Metadata } from 'next'

import { cache } from 'react'

import { RecordsCard } from '#src/AllSeasonsCards'
import { type CompetitionChoice, competitionParam, parseCompetition } from '#src/competition'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, extremesOf, homeAwayOf, playedMatchesOf } from '#src/matches'
import { scoreCountsCard } from '#src/matchShortcuts'
import { HomeAwayCard, MatchFlowCard, ScoreCountsCard } from '#src/MatchViews'
import { OpponentsCredit } from '#src/OpponentViews'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { pointsOverSeasons } from '#src/points'
import { getMatchPages } from '#src/report-data'
import { allScoresPath, resultsPath, type SearchParams } from '#src/season-page'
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
  return contentPage(await readAllResultsPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Resultaten of all seasons (see `cardShortcuts`). */
export const allResultsShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readAllResultsPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `AllResultsPage`, read once per request. */
const readAllResultsPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadAllSeasons(allResultsPath)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={allSeasonsAddress(resultsPath)} />)
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={resultsPath} seasons={seasons} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Resultaten"
      />,
    )
  }

  const since = seasons.at(-1) ?? '1990/91'
  const search = matchLinksOf(await readSearchableMatches(allResultsPath), { competition })
  // Three points for a win in every season, and the cards say so when one gave two.
  const points = pointsOverSeasons(playedMatchesOf(matches, competition))
  // The matches of the card Records link to their pages, where there are any.
  const { biggestLoss, biggestWin, mostGoals } = extremesOf(matches, competition)
  const recordPages = await getMatchPages([biggestWin, biggestLoss, mostGoals].filter((match) => match !== undefined))
  const main = pageCards(
    pageCard(
      scoreCountsCard.id,
      scoreCountsCard.name,
      ScoreCountsCard({
        competition,
        listPath: allScoresPath,
        matches,
        search,
        since,
        surface: 'default',
      }),
    ),
    pageCard(
      'hoe-de-wedstrijden-verlopen',
      'Wedstrijdverloop',
      MatchFlowCard({ competition, matches, points, since, surface: 'default' }),
    ),
    pageCard('speelmoment', 'Speelmoment', WeekdaysCard({ competition, matches, points, since, surface: 'default' })),
  )
  const side = pageCards(
    pageCard(
      'thuis-en-uit',
      'Thuis en uit',
      HomeAwayCard({ competition, matches, points, search, since, surface: 'soft' }),
    ),
    pageCard('records', 'Records', RecordsCard({ competition, matches, now: new Date(), pages: recordPages, since })),
    pageCard('tegen-wie', 'Tegen wie?', OpponentsLinkCard({ competition })),
  )
  const page = (
    <ThemePage
      choices={choices}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={resultsKeyFigures(
        homeAwayOf(matches, competition).total,
        competition,
        matches.map((match) => match.competition),
        { points, since },
      )}
      main={{ cards: cardNodes(main), label: 'De uitslagen, het wedstrijdverloop en het speelmoment' }}
      side={{ cards: cardNodes(side), label: 'Thuis en uit, de records en de tegenstanders' }}
      theme="Resultaten"
    />
  )

  return { cards: [...main, ...side], page }
})
