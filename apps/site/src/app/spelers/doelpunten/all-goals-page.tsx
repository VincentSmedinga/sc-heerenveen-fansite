import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { allTimeScorersOf, hattricksOf, penaltiesOf, playerRecordsOf } from '#src/all-time-players'
import { AllTimeScorersCard, HattricksCard, PlayerRecordsCard } from '#src/AllTimePlayersCards'
import { parseCompetition } from '#src/competition'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { goalsByCountryOf, goalsByLineOf } from '#src/goal-groups'
import { GoalsPerCountryCard, GoalsPerLineCard } from '#src/GoalGroupsCards'
import { matchWinnersOf } from '#src/match-winners'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonTraits,
} from '#src/matches'
import { MatchWinnersCard } from '#src/MatchWinnersCard'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { readBirthDates, readReportHrefs } from '#src/player-goal-data'
import { basedOnSentence, playerGoalsOf } from '#src/player-goals'
import { PlayerPenaltiesCard } from '#src/PlayerGoalsCards'
import { playerGoalsPath, type SearchParams } from '#src/season-page'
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
    : pageMetadata(allPlayerGoalsPath, 'Doelpunten sinds 1990/91')
}

/**
 * Doelpunten of the players over all seasons since 1990/91, `/spelers/doelpunten/alle`: the
 * theme page of a season (see PlayerGoalsPage) with every card counting every match. The card
 * Doelpuntenmakers is the list of all seasons, with the years each player was with the club;
 * Matchwinnaars and Records stand under it. The side column has Hattricks, Strafschoppen,
 * Doelpunten per linie and, only here, Doelpunten per land. A line under the key figures says
 * where they start and links to the season going on (see `latestSeasonLine`). A card without a
 * goal to show is left out. A value of `?competitie=` that is not known, or given twice, is the
 * page "niet gevonden".
 */
export async function AllPlayerGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons()

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allPlayerGoalsPath} />
  }

  const { edited, matches, pages, personSeasons, seasons, source, traits } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={playerGoalsPath} seasons={seasons} />

  if (playerGoalsOf(matches, 'all').played === 0) {
    return (
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Doelpunten"
      />
    )
  }

  const competitions = matches.map((match) => match.competition)
  const goals = playerGoalsOf(matches, competition)
  const basedOn = basedOnSentence(goals)
  const scorers = allTimeScorersOf(matches, competition, personSeasons)
  const records = playerRecordsOf(matches, competition, await readBirthDates(allPlayerGoalsPath))
  const hattricks = hattricksOf(matches, competition)
  const penalties = penaltiesOf(matches, competition)
  const winners = matchWinnersOf(matches, competition)
  const reportHrefs = await readReportHrefs(allPlayerGoalsPath, records, [...hattricks.list, ...winners.list])
  const coverage = { known: goals.known, played: goals.played }
  const goalsPerLine = goalsByLineOf(matches, competition, traits)
  const goalsPerCountry = goalsByCountryOf(matches, competition, traits)
  const side = [
    hattricks.total > 0 && (
      <HattricksCard
        competition={competition}
        coverage={coverage}
        hattricks={hattricks}
        key="hattricks"
        matches={matches}
        reportHrefs={reportHrefs}
      />
    ),
    goals.goals > 0 && (
      <PlayerPenaltiesCard
        competition={competition}
        competitions={competitions}
        goals={goals}
        key="strafschoppen"
        matches={matches}
        top={penalties.top}
      />
    ),
    goalsPerLine.groups.length > 0 && (
      <GoalsPerLineCard
        competition={competition}
        competitions={competitions}
        groups={goalsPerLine}
        key="doelpunten-per-linie"
      />
    ),
    goalsPerCountry.groups.length > 0 && (
      <GoalsPerCountryCard
        competition={competition}
        competitions={competitions}
        groups={goalsPerCountry}
        key="doelpunten-per-land"
      />
    ),
  ].filter((card) => card !== false)

  return (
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
            {scorers.total > 0 ? (
              <AllTimeScorersCard competition={competition} matches={matches} scorers={scorers} />
            ) : (
              <Text>We hebben nog geen doelpuntenmakers. Kijk straks nog eens.</Text>
            )}
            <MatchWinnersCard
              competition={competition}
              matches={matches}
              reportHrefs={reportHrefs}
              winners={winners}
              withSeason
            />
            {Object.keys(records).length > 0 && (
              <PlayerRecordsCard
                coverage={coverage}
                matches={matches}
                records={records}
                reportHrefs={reportHrefs}
                surface="default"
                withSeason
              />
            )}
          </>
        ),
        label: 'De doelpuntenmakers, de matchwinnaars en de records van alle seizoenen',
      }}
      side={
        side.length === 0
          ? undefined
          : { cards: side, label: 'De hattricks, de strafschoppen en de doelpunten per linie en per land' }
      }
      theme="Doelpunten"
    />
  )
}
