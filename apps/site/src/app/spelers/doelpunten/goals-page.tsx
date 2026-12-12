import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { playerRecordsOf } from '#src/all-time-players'
import { PlayerRecordsCard } from '#src/AllTimePlayersCards'
import { parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { goalsByLineOf, type PersonTraits } from '#src/goal-groups'
import { GoalsPerLineCard } from '#src/GoalGroupsCards'
import { sourceOf } from '#src/match-sources'
import { matchWinnersOf } from '#src/match-winners'
import { choiceFor, getPersonTraits, homeAwayOf, specialGoalsOf } from '#src/matches'
import { SourceCredit, TopScorersCard } from '#src/MatchViews'
import { MatchWinnersCard } from '#src/MatchWinnersCard'
import { keyedBySeason, readBirthDates, readSeasonReportHrefs } from '#src/player-goal-data'
import { basedOnSentence, playerGoalsOf } from '#src/player-goals'
import { PlayerPenaltiesCard, SeasonHattricksCard } from '#src/PlayerGoalsCards'
import { scorerMatchesOf } from '#src/scorer-matches'
import { loadSeasonPage, playerGoalsPath, type SearchParams } from '#src/season-page'
import { getSeasonPlayerStats } from '#src/season-player-stats'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { playerGoalsKeyFigures } from '#src/statistics-key-figures'
import { readAllTimeMatches, themeSeasonMetadata } from '#src/theme-data'
import { playerGoalsSince, sinceLine } from '#src/ThemeLinks'
import { NoMatchesYet, ThemeChoices, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Doelpunten of Spelers of a season. */
export const playerGoalsMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `De doelpuntenmakers van sc Heerenveen 1 in ${season} en de doelpunten per linie, met de bron erbij: ${source}.`,
    path: playerGoalsPath,
    season,
    theme: 'Doelpunten',
  })

/**
 * Doelpunten of the players of a season: `/spelers/doelpunten` for the current season and
 * `/spelers/doelpunten/2025-26` for another, which is what the two routes render. It is a theme
 * page (see ThemePage), the first of Spelers: the choices are the season and the competition,
 * the key figures count the goals of the players, the wide column has Doelpuntenmakers,
 * Matchwinnaars and Records and the side column Hattricks, Strafschoppen and Doelpunten per
 * linie. Doelpunten per land counts all seasons, so a season has no such card. Records has no
 * most goals in a season, and a season without a known goal has no Records, Hattricks or
 * Strafschoppen; one without a win has no Matchwinnaars. The key figures and the cards count
 * all the matches, or those of one choice of competition; a choice without a match in the
 * season counts them all. A season that is over has its cards put the season on the image.
 *
 * We know the scorers of some matches only, in some seasons: a line under the key figures says
 * from how many matches the numbers come. Under it stands the line "Sinds 1990/91: …", which
 * sets the season next to all seasons (see `sinceLine`). A season without a played match has a
 * sentence in place of the figures and the cards. A season that we have no matches of and a
 * value of `?competitie=` that is not known, or given twice, are the page "niet gevonden".
 */
export async function PlayerGoalsPage({
  searchParams,
  season,
}: {
  searchParams: Promise<SearchParams>
  season: string
}) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)
  const loaded = await loadSeasonPage(season, playerGoalsPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  if (loaded.kind === 'error') {
    return <ServerError retryHref={seasonAddress(playerGoalsPath, season, seasonOf(new Date()))} />
  }

  const { data, seasons } = loaded

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return (
      <ThemePage
        choices={
          <ThemeChoices
            competition={chosen}
            matches={data.matches}
            path={playerGoalsPath}
            season={season}
            seasons={seasons}
          />
        }
        notice={
          <NoMatchesYet
            competition={chosen}
            path={playerGoalsPath}
            season={season}
            seasons={seasons}
            theme="Doelpunten"
          />
        }
        theme="Doelpunten"
      />
    )
  }

  const competition = choiceFor(data.matches, chosen)
  const competitions = data.matches.map((match) => match.competition)
  const goals = playerGoalsOf(data.matches, competition)
  const basedOn = basedOnSentence(goals)
  // The cards of a season that is over say which one on their image.
  const imageSeason = season === seasonOf(new Date()) ? undefined : season
  const [stats, traits, birthDates, allMatches, matchHrefs] = await Promise.all([
    loadStats(season),
    loadTraits(),
    readBirthDates(playerGoalsPath),
    readAllTimeMatches(playerGoalsPath),
    readSeasonReportHrefs(playerGoalsPath, data.season),
  ])
  const { doubles, hattricks } = specialGoalsOf(data.matches, competition)
  // The most goals in a season is the first place of Doelpuntenmakers: not a record here.
  const seasonMatches = data.matches.map((match) => ({ ...match, season: data.season }))
  const records = playerRecordsOf(seasonMatches, competition, birthDates, 'season')
  const winners = matchWinnersOf(seasonMatches, competition)
  const reportHrefs = keyedBySeason(data.season, matchHrefs)
  const coverage = { known: goals.known, played: goals.played }

  return (
    <ThemePage
      choices={
        <ThemeChoices
          competition={competition}
          matches={data.matches}
          path={playerGoalsPath}
          season={season}
          seasons={seasons}
        />
      }
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={playerGoalsKeyFigures(goals, competition, competitions)}
      line={
        <>
          {basedOn === undefined ? null : <Text appearance="meta">{basedOn}</Text>}
          {sinceLine({
            competition,
            fact: playerGoalsSince(allMatches, competition),
            path: playerGoalsPath,
            since: seasons.at(-1) ?? season,
          })}
        </>
      }
      main={{
        cards: (
          <>
            <TopScorersCard
              competition={competition}
              matches={data.matches}
              scorerMatches={scorerMatchesOf(data.matches, competition, matchHrefs, new Date())}
              season={data.season}
              seasonOnImage={imageSeason}
              stats={stats}
              surface="default"
            />
            <MatchWinnersCard
              competition={competition}
              matches={data.matches}
              reportHrefs={reportHrefs}
              seasonOnImage={imageSeason}
              winners={winners}
            />
            {Object.keys(records).length > 0 && (
              <PlayerRecordsCard
                coverage={coverage}
                matches={seasonMatches}
                records={records}
                reportHrefs={reportHrefs}
                seasonOnImage={imageSeason}
                surface="default"
              />
            )}
          </>
        ),
        label: 'De doelpuntenmakers, de matchwinnaars en de records van het seizoen',
      }}
      side={{
        cards: (
          <>
            {goals.goals > 0 && (
              <SeasonHattricksCard
                coverage={coverage}
                doubles={doubles}
                hattricks={hattricks}
                matches={data.matches}
                seasonOnImage={imageSeason}
              />
            )}
            <PlayerPenaltiesCard
              competition={competition}
              competitions={competitions}
              goals={goals}
              matches={data.matches}
              seasonOnImage={imageSeason}
            />
            <GoalsPerLineCard
              competition={competition}
              competitions={competitions}
              groups={goalsByLineOf(data.matches, competition, traits)}
              over={imageSeason}
            />
          </>
        ),
        label: 'De hattricks, de strafschoppen en de doelpunten per linie',
      }}
      theme="Doelpunten"
    />
  )
}

/**
 * The figures of the players of the season for the column of the goals per match, or undefined
 * when they could not be read (the error is logged). The column is an extra: the card shows the
 * goals without it.
 */
async function loadStats(season: string) {
  try {
    return await getSeasonPlayerStats(season)
  } catch (error) {
    console.error(`Could not read the appearances of the players for ${playerGoalsPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The line of the people for the card Doelpunten per linie. When they could not be read (the
 * error is logged) nobody has a line, so the card says that we know no goals per line yet.
 */
async function loadTraits() {
  try {
    return await getPersonTraits()
  } catch (error) {
    console.error(`Could not read the lines of the players for ${playerGoalsPath}: ${reasonOf(error)}`)

    return new Map<number, PersonTraits>()
  }
}
