import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { cache } from 'react'

import { allTimeScorersOf, multipleGoalsOf, penaltiesOf, playerRecordsOf } from '#src/all-time-players'
import { AllTimeScorersCard, PlayerRecordsCard, playerRecordsCard } from '#src/AllTimePlayersCards'
import { type CompetitionChoice, competitionParam, parseCompetition } from '#src/competition'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { goalsByCountryOf } from '#src/goal-groups'
import { GoalsPerCountryCard } from '#src/GoalGroupsCards'
import { matchWinnersOf } from '#src/match-winners'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonTraits,
  scorersCoverage,
} from '#src/matches'
import { MatchWinnersCard } from '#src/MatchWinnersCard'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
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
import { readBirthDates, readReportHrefs } from '#src/player-goal-data'
import { basedOnSentence, playerGoalsOf } from '#src/player-goals'
import { MultipleGoalsCard, multipleGoalsCard, PenaltyTakersCard, penaltyTakersCard } from '#src/PlayerGoalsCards'
import { playerGoalsPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { playerGoalsKeyFigures } from '#src/statistics-key-figures'
import { latestSeasonLine } from '#src/ThemeLinks'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'
import { withBranch } from '#src/title'

/** The address of Doelpunten of the players of all seasons, `/spelers/doelpunten/alle`. */
export const allPlayerGoalsPath = '/spelers/doelpunten/alle'

/**
 * What the page reads, or that it went wrong. A page that throws gets an empty page with a 500
 * from Next.js, so the page catches the error and shows the error page itself, in the HTML.
 * Every match of every season with its goals is one reading, kept for an hour
 * (`getAllTimeMatches`), and `cache` makes the page and its metadata share it per request.
 */
const loadAllSeasons = cache(async () => {
  try {
    const [matches, personSeasons, traits, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getPersonSeasons(),
      getPersonTraits(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, kind: 'found', matches, pages, personSeasons, seasons, source, traits } as const
  } catch (error) {
    console.error(`Could not read the matches for ${allPlayerGoalsPath}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

/** The title, description and canonical address of Doelpunten of the players of all seasons. */
export async function allPlayerGoalsMetadata(): Promise<Metadata> {
  const loaded = await loadAllSeasons()

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  return loaded.kind === 'error'
    ? { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
    : pageMetadata(allPlayerGoalsPath, 'Doelpuntenmakers sinds 1990/91')
}

/**
 * Doelpunten of the players over all seasons since 1990/91, `/spelers/doelpunten/alle`: the
 * theme page of a season (see PlayerGoalsPage) with every card counting every match. The card
 * Doelpuntenmakers is the list of all seasons, with the years each player was with the club;
 * Matchwinnaars and Records van spelers stand under it. The side column has Meerdere
 * doelpunten, Strafschopnemers and, only here, Doelpunten per land. A line under the key
 * figures says where they start and links to the season going on (see `latestSeasonLine`). A
 * card without a goal to show is left out. A value of `?competitie=` that is not known, or
 * given twice, is the page "niet gevonden".
 */
export async function AllPlayerGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readAllPlayerGoalsPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Doelpunten of the players of all seasons (see `cardShortcuts`). */
export const allPlayerGoalsShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readAllPlayerGoalsPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `AllPlayerGoalsPage`, read once per request. */
const readAllPlayerGoalsPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadAllSeasons()

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={allPlayerGoalsPath} />)
  }

  const { edited, matches, pages, personSeasons, seasons, source, traits } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={playerGoalsPath} seasons={seasons} />

  if (playerGoalsOf(matches, 'all').played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Doelpunten"
      />,
    )
  }

  const competitions = matches.map((match) => match.competition)
  const goals = playerGoalsOf(matches, competition)
  const basedOn = basedOnSentence(goals)
  const scorers = allTimeScorersOf(matches, competition, personSeasons)
  const records = playerRecordsOf(matches, competition, await readBirthDates(allPlayerGoalsPath))
  const multipleGoals = multipleGoalsOf(matches, competition)
  const penalties = penaltiesOf(matches, competition)
  const winners = matchWinnersOf(matches, competition)
  const reportHrefs = await readReportHrefs(allPlayerGoalsPath, records, multipleGoals.list)
  const coverage = { known: goals.known, played: goals.played }
  const goalsPerCountry = goalsByCountryOf(matches, competition, traits)
  const main = pageCards(
    scorers.total > 0
      ? pageCard('doelpuntenmakers', 'Doelpuntenmakers', AllTimeScorersCard({ competition, matches, scorers }))
      : undefined,
    pageCard(
      'matchwinnaars',
      'Matchwinnaars',
      MatchWinnersCard({ allSeasons: true, competition, matches, reportHrefs, winners }),
    ),
    pageCard(
      playerRecordsCard.id,
      'Records',
      Object.keys(records).length > 0
        ? PlayerRecordsCard({
            competition,
            coverage,
            matches,
            records,
            reportHrefs,
            seasonHref: subjectSeasonHref({
              competition,
              current: seasonOf(new Date()),
              path: playerGoalsPath,
              seasons,
            }),
            surface: 'default',
          })
        : null,
    ),
  )
  const side = pageCards(
    pageCard(
      multipleGoalsCard.id,
      multipleGoalsCard.name,
      MultipleGoalsCard({
        allSeasons: true,
        competition,
        coverage: goals,
        list: multipleGoals.list,
        matches,
        reportHrefs,
      }),
    ),
    pageCard(
      penaltyTakersCard.id,
      penaltyTakersCard.name,
      PenaltyTakersCard({
        allSeasons: true,
        competition,
        competitions,
        goals,
        matches,
        places: penalties.all,
      }),
    ),
    pageCard(
      'doelpunten-per-land',
      'Per land',
      goalsPerCountry.groups.length > 0
        ? GoalsPerCountryCard({
            competition,
            competitions,
            coverage: scorersCoverage(matches, competition),
            groups: goalsPerCountry,
          })
        : null,
    ),
  )
  const page = (
    <ThemePage
      choices={choices}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      figures={playerGoalsKeyFigures(goals, competition, competitions, scorers.since ?? '1990/91')}
      line={
        <>
          {basedOn === undefined ? null : <Text appearance="meta">{basedOn}</Text>}
          {latestSeasonLine({ competition, current: seasonOf(new Date()), since: seasons.at(-1) ?? '1990/91' })}
        </>
      }
      main={{
        cards: (
          <>
            {scorers.total > 0 ? null : <Text>We hebben nog geen doelpuntenmakers. Kijk straks nog eens.</Text>}
            {cardNodes(main)}
          </>
        ),
        label: 'De doelpuntenmakers, de matchwinnaars en de records van alle seizoenen',
      }}
      side={
        side.length === 0
          ? undefined
          : { cards: cardNodes(side), label: 'Meerdere doelpunten, de strafschopnemers en de doelpunten per land' }
      }
      theme="Doelpunten"
    />
  )

  return { cards: [...main, ...side], page }
})
