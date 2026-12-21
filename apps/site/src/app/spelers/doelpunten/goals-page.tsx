import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Link, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { playerRecordsOf } from '#src/all-time-players'
import { PlayerRecordsCard } from '#src/AllTimePlayersCards'
import { competitionQuery, parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { goalsByLineOf, type PersonTraits } from '#src/goal-groups'
import { GoalsPerLineCard } from '#src/GoalGroupsCards'
import { sourceOf } from '#src/match-sources'
import { matchWinnersOf } from '#src/match-winners'
import { choiceFor, getPersonTraits, homeAwayOf, specialGoalsOf, topScorersOf } from '#src/matches'
import { SourceCredit, TopScorersCard } from '#src/MatchViews'
import { MatchWinnersCard } from '#src/MatchWinnersCard'
import { keyedBySeason, readBirthDates, readSeasonReportHrefs } from '#src/player-goal-data'
import { basedOnSentence, playerGoalsOf } from '#src/player-goals'
import { PlayerPenaltiesCard, SeasonHattricksCard } from '#src/PlayerGoalsCards'
import { reportsCoverSeason } from '#src/report-figures'
import { loadReportFigures, loadReportSeasons, seasonHasGoalInvolvement } from '#src/report-page-data'
import { RankingCard } from '#src/ReportFiguresCards'
import { scorerMatchesOf } from '#src/scorer-matches'
import { loadSeasonPage, playerGoalsPath, playerPlayingTimePath, type SearchParams } from '#src/season-page'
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
      `De doelpuntenmakers, assists en invallers van sc Heerenveen 1 in ${season} en de doelpunten per linie, met de bron erbij: ${source}.`,
    path: playerGoalsPath,
    season,
    theme: 'Doelpunten',
  })

/**
 * Doelpunten of the players of a season: `/spelers/doelpunten` for the current season and
 * `/spelers/doelpunten/2025-26` for another, which is what the two routes render. It is a theme
 * page (see ThemePage), the first of Spelers: the choices are the season and the competition,
 * the key figures count the goals of the players, and the two columns are as wide as each
 * other (#2311). The left column is the players: Doelpuntenmakers, Assists, Betrokken bij
 * doelpunten and Minuten per doelpunt, all white. The right one is the goals themselves, all
 * soft: Matchwinnaars, Records, Hattricks, Strafschoppen, Invallers die scoorden and Doelpunten
 * per linie. Doelpunten per land counts all seasons, so a season has no such card. Records has
 * no most goals in a season, and a season without a known goal has no Records, Hattricks or
 * Strafschoppen; one without a win has no Matchwinnaars. The key figures and the cards count
 * all the matches, or those of one choice of competition; a choice without a match in the
 * season counts them all. A season that is over has its cards put the season on the image.
 *
 * Assists, Betrokken bij doelpunten, Invallers die scoorden and Minuten per doelpunt come from
 * the match reports of the season, which the page reads once more. Assists and Invallers die
 * scoorden are there for a season with a report that is `klaar`; Betrokken bij doelpunten for
 * a season with enough assists (`hasGoalInvolvement`), judged on the whole season; Minuten per
 * doelpunt when the reports cover half of the matches of the choice. A season without a report
 * says so in a line under the key figures, with a link to the latest season with line-ups.
 * When the reports can't be read (the error is logged) the page has none of these cards, no
 * such line and the key figures of before: they are an extra.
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
  // The cards with the assists and the substitutes come from the match reports (#2311). They
  // are an extra: when the reports can't be read, the page has the cards it had without them.
  const figures = await loadReportFigures(playerGoalsPath, season, competition)
  const withReports = figures !== undefined && figures.seasonHasReports
  const involvement = withReports && (await seasonHasGoalInvolvement(playerGoalsPath, season, competition, figures))
  const reportSeasons =
    figures !== undefined && !figures.seasonHasReports ? await loadReportSeasons(playerGoalsPath) : undefined
  const { doubles, hattricks } = specialGoalsOf(data.matches, competition)
  // The most goals in a season is the first place of Doelpuntenmakers: not a record here.
  const seasonMatches = data.matches.map((match) => ({ ...match, season: data.season }))
  const records = playerRecordsOf(seasonMatches, competition, birthDates, 'season')
  const winners = matchWinnersOf(seasonMatches, competition)
  const reportHrefs = keyedBySeason(data.season, matchHrefs)
  const coverage = { known: goals.known, played: goals.played }
  const allGoals = topScorersOf(data.matches, competition).reduce((total, scorer) => total + scorer.goals, 0)
  const ranking = (figure: Parameters<typeof RankingCard>[0]['figure'], surface: 'default' | 'soft') =>
    figures === undefined ? null : (
      <RankingCard
        allGoals={allGoals}
        competition={competition}
        competitions={competitions}
        figure={figure}
        figures={figures}
        season={season}
        seasonOnImage={imageSeason}
        substituteMatches={{ matches: data.matches, reportHrefs: matchHrefs }}
        surface={surface}
      />
    )
  const hasRecords = Object.keys(records).length > 0
  const hasHattricks = goals.goals > 0
  const left = [
    'de doelpuntenmakers',
    ...(withReports ? ['de assists'] : []),
    ...(involvement ? ['wie bij doelpunten betrokken was'] : []),
    ...(withReports && reportsCoverSeason(figures) ? ['de minuten per doelpunt'] : []),
  ]
  const right = [
    'de matchwinnaars',
    ...(hasRecords ? ['de records'] : []),
    ...(hasHattricks ? ['de hattricks'] : []),
    'de strafschoppen',
    ...(withReports ? ['de invallers die scoorden'] : []),
    'de doelpunten per linie',
  ]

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
      columns="equal"
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={playerGoalsKeyFigures(goals, competition, competitions, undefined, figures)}
      line={
        <>
          {basedOn === undefined ? null : <Text appearance="meta">{basedOn}</Text>}
          {sinceLine({
            competition,
            fact: playerGoalsSince(allMatches, competition),
            path: playerGoalsPath,
            since: seasons.at(-1) ?? season,
          })}
          {figures === undefined || figures.seasonHasReports ? null : (
            <NoReportsLine competition={competition} latest={reportSeasons?.at(-1)} season={season} />
          )}
        </>
      }
      main={{
        cards: (
          <>
            <TopScorersCard
              competition={competition}
              matches={data.matches}
              scorerMatches={scorerMatchesOf(data.matches, competition, matchHrefs)}
              season={data.season}
              seasonOnImage={imageSeason}
              stats={stats}
              surface="default"
            />
            {withReports ? ranking('assists', 'default') : null}
            {involvement ? ranking('goalInvolvement', 'default') : null}
            {withReports && reportsCoverSeason(figures) ? ranking('minutesPerGoal', 'default') : null}
          </>
        ),
        label: `${capitalised(listOf(left))} van het seizoen`,
      }}
      side={{
        cards: (
          <>
            <MatchWinnersCard
              competition={competition}
              matches={data.matches}
              reportHrefs={reportHrefs}
              seasonOnImage={imageSeason}
              surface="soft"
              winners={winners}
            />
            {hasRecords && (
              <PlayerRecordsCard
                coverage={coverage}
                matches={seasonMatches}
                records={records}
                reportHrefs={reportHrefs}
                seasonOnImage={imageSeason}
                surface="soft"
              />
            )}
            {hasHattricks && (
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
            {withReports ? ranking('substituteGoals', 'soft') : null}
            <GoalsPerLineCard
              competition={competition}
              competitions={competitions}
              groups={goalsByLineOf(data.matches, competition, traits)}
              over={imageSeason}
            />
          </>
        ),
        label: capitalised(listOf(right)),
      }}
      theme="Doelpunten"
    />
  )
}

/** "a, b en c": the words of a label, as a sentence has them. */
const listOf = (words: readonly string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} en ${words.at(-1)}`

const capitalised = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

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

/**
 * The line of a season without a match report: we have no line-ups, so the page has no assists
 * and no substitutes. It links to Speeltijd of the latest season that has them, with the choice
 * of competition kept, or has no link when there is none or the seasons could not be read.
 */
function NoReportsLine({
  competition,
  latest,
  season,
}: {
  competition: Parameters<typeof competitionQuery>[0]
  latest: string | undefined
  season: string
}) {
  const sentence = `Van ${season} hebben we geen opstellingen, dus er staan geen assists en invallers.`

  return (
    <Text appearance="meta">
      {sentence}
      {latest === undefined ? null : (
        <>
          {' '}
          <Link
            href={`${seasonAddress(playerPlayingTimePath, latest, seasonOf(new Date()))}${competitionQuery(competition)}`}
          >
            {`Bekijk Speeltijd van ${latest}`}
          </Link>
          .
        </>
      )}
    </Text>
  )
}
