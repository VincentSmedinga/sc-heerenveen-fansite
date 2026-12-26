import type { Metadata } from 'next'

import { cache } from 'react'

import { type CompetitionChoice, competitionParam, parseCompetition } from '#src/competition'
import { firstSeasonOfLines, goalsByLineOf } from '#src/goal-groups'
import { GoalsPerLineCard } from '#src/GoalGroupsCards'
import { GoalsInAMatchCard } from '#src/GoalsInAMatchCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, cleanSheetsOf, homeAwayOf } from '#src/matches'
import { penaltiesCard } from '#src/matchShortcuts'
import { CleanSheetsCard, GoalsPerQuarterCard } from '#src/MatchViews'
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
import { matchPenaltiesOf } from '#src/penalties'
import { PenaltiesCard } from '#src/PenaltiesCard'
import { goalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { goalsKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readPersonTraits, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ScorersLinkCard } from '#src/ThemeLinks'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The address of Doelpunten of all seasons, `/wedstrijden/doelpunten/alle`. */
export const allGoalsPath = '/wedstrijden/doelpunten/alle'

/** The title, description and canonical address of Doelpunten of all seasons. */
export const allGoalsMetadata = (): Promise<Metadata> =>
  themeAllSeasonsMetadata(allGoalsPath, 'Doelpunten sinds 1990/91')

/**
 * Doelpunten of all seasons since 1990/91, `/wedstrijden/doelpunten/alle`: the theme page of
 * a season (see GoalsPage) with every card counting every match, except Per linie, which counts
 * the matches since `firstSeasonOfLines` and is left out without a goal of a known line since
 * then. De nul gehouden has two sentences in place of its list. A value of `?competitie=` that
 * is not known, or given twice, is the page "niet gevonden".
 */
export async function AllGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readAllGoalsPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Doelpunten of all seasons (see `cardShortcuts`). */
export const allGoalsShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readAllGoalsPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `AllGoalsPage`, read once per request. */
const readAllGoalsPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadAllSeasons(allGoalsPath)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={allSeasonsAddress(goalsPath)} />)
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={goalsPath} seasons={seasons} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Doelpunten"
      />,
    )
  }

  const since = seasons.at(-1) ?? '1990/91'
  const [searchable, traits] = await Promise.all([readSearchableMatches(allGoalsPath), readPersonTraits(allGoalsPath)])
  const search = matchLinksOf(searchable, { competition })
  const goalsPerLine = goalsByLineOf(
    matches.filter((match) => match.season >= firstSeasonOfLines),
    competition,
    traits,
  )
  const hasLines = goalsPerLine.groups.length > 0
  const main = pageCards(
    pageCard('doelpunten-per-kwartier', 'Per kwartier', GoalsPerQuarterCard({ competition, matches, since })),
    pageCard('doelpunten-in-een-wedstrijd', 'Per wedstrijd', GoalsInAMatchCard({ competition, matches, since })),
    pageCard(
      'per-linie',
      'Per linie',
      hasLines
        ? GoalsPerLineCard({
            competition,
            competitions: matches.map((match) => match.competition),
            groups: goalsPerLine,
          })
        : null,
    ),
  )
  const side = pageCards(
    pageCard('de-nul-gehouden', 'De nul gehouden', CleanSheetsCard({ competition, matches, search, since })),
    pageCard(penaltiesCard.id, penaltiesCard.name, PenaltiesCard(matchPenaltiesOf(matches, competition))),
    pageCard('wie-scoorden', 'Wie scoorden?', ScorersLinkCard({ competition, since })),
  )
  const page = (
    <ThemePage
      choices={choices}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={goalsKeyFigures(
        homeAwayOf(matches, competition).total,
        cleanSheetsOf(matches, competition).matches.length,
        competition,
        matches.map((match) => match.competition),
        since,
      )}
      main={{
        cards: cardNodes(main),
        label: hasLines
          ? 'De doelpunten per kwartier, per wedstrijd en per linie'
          : 'De doelpunten per kwartier en per wedstrijd',
      }}
      side={{ cards: cardNodes(side), label: 'De nul, de strafschoppen en de doelpuntenmakers' }}
      theme="Doelpunten"
    />
  )

  return { cards: [...main, ...side], page }
})
