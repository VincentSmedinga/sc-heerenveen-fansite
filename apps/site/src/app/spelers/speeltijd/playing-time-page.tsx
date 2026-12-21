import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { lineupLine } from '#src/all-time-players'
import { competitionQuery, parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { isOldSeason, rankSeason, ratingFigures } from '#src/fans/season-ratings'
import { sourceOf } from '#src/match-sources'
import { choiceFor, getReportSeasons, homeAwayOf, topScorersOf } from '#src/matches'
import { SourceCredit } from '#src/MatchViews'
import { readSeasonReportHrefs } from '#src/player-goal-data'
import { hasGoalInvolvement, reportsCoverSeason } from '#src/report-figures'
import { AllPlayersCard, GoalkeepersCard, RankingCard } from '#src/ReportFiguresCards'
import { loadSeasonPage, playerGoalsPath, playerPlayingTimePath, type SearchParams } from '#src/season-page'
import { seasonPitchFigures } from '#src/season-pitch'
import { getSeasonLineUps } from '#src/season-pitch-data'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { SeasonPitchCard } from '#src/SeasonPitchCard'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { playerPlayingTimeKeyFigures } from '#src/statistics-key-figures'
import { SeasonRankingCard } from '#src/SupporterRatingsCards'
import { themeSeasonMetadata } from '#src/theme-data'
import { NoMatchesYet, ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The line about the data under the table of Cijfers van de fans: it ignores the switch. */
const ratingsNote = 'Telt alle wedstrijden, ook als je Eredivisie of Beker kiest.'

/** The title, description and canonical address of Speeltijd of Spelers of a season. */
export const playerPlayingTimeMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `De minuten, assists, wissels en kaarten van de spelers van sc Heerenveen 1 in ${season}, uit de wedstrijdverslagen, met de bron erbij: ${source}.`,
    path: playerPlayingTimePath,
    season,
    theme: 'Speeltijd',
  })

/**
 * The ways on from a season without a match report: its goals, and the latest season that has
 * line-ups. Each says where it goes, and both keep the choice of competition.
 */
export function noReportLinks(season: string, query: string, latest: string | undefined) {
  const now = seasonOf(new Date())

  return [
    { href: `${seasonAddress(playerGoalsPath, season, now)}${query}`, label: `Doelpunten van ${season}` },
    ...(latest === undefined
      ? []
      : [{ href: `${seasonAddress(playerPlayingTimePath, latest, now)}${query}`, label: `Speeltijd van ${latest}` }]),
  ]
}

/**
 * Speeltijd of the players of a season: `/spelers/speeltijd` for the current season and
 * `/spelers/speeltijd/2025-26` for another, which is what the two routes render. It is a theme
 * page (see ThemePage), the second of Spelers, for what only the seasons with match reports
 * have. The choices are the season, without "Alle seizoenen" because only some seasons have
 * line-ups, and the competition. The key figures count the players of the reports, the goals
 * with an assist, the cards and how many played matches have a report; the line under them says
 * which seasons have line-ups. The wide column has Wie stond waar?
 * for a season with at least five line-ups, Alle spelers and, for a season with ratings and for
 * the running one, Cijfers van de fans, which count all matches and say so. The side
 * column has Minuten, Minuten per doelpunt (#2292, only where the reports cover half of the
 * matches of the choice), Assists, Betrokken bij doelpunten (#2289, only for a season whose
 * reports have at least 10 goals of ours without penalties, 70% of them with an assist),
 * Invallers die scoorden, Kaarten, Doelmannen, Negentig minuten, Starters and Finishers. A
 * season that has some reports shows what they count, and every card says of how many matches
 * it misses the report. A season without a report has a sentence and two ways on in place of
 * the figures and the cards. A season without a played match has the sentence of the theme
 * pages. A season that we have no matches of, and a `?competitie=` that is not known or is
 * given twice, are the page "niet gevonden".
 */
export async function PlayerPlayingTimePage({
  searchParams,
  season,
}: {
  searchParams: Promise<SearchParams>
  season: string
}) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)
  const loaded = await loadSeasonPage(season, playerPlayingTimePath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  const retry = <ServerError retryHref={seasonAddress(playerPlayingTimePath, season, seasonOf(new Date()))} />

  if (loaded.kind === 'error') {
    return retry
  }

  const { data, seasons } = loaded
  const choices = (competition: typeof chosen) => (
    <ThemeChoices
      allSeasons={false}
      competition={competition}
      matches={data.matches}
      path={playerPlayingTimePath}
      season={season}
      seasons={seasons}
    />
  )

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return (
      <ThemePage
        choices={choices(chosen)}
        notice={
          <NoMatchesYet
            allSeasons={false}
            competition={chosen}
            path={playerPlayingTimePath}
            season={season}
            seasons={seasons}
            theme="Speeltijd"
          />
        }
        theme="Speeltijd"
      />
    )
  }

  const competition = choiceFor(data.matches, chosen)
  const competitions = data.matches.map((match) => match.competition)
  const figures = await loadFigures(season, competition)

  if (figures === undefined) {
    return retry
  }

  const reportSeasons = await loadReportSeasons()
  // Betrokken bij doelpunten (#2289) is there by the whole season, not by the competition the
  // reader chose, so the card does not come and go with the switch.
  const involvement = await seasonHasGoalInvolvement(season, competition, figures)

  if (!figures.seasonHasReports) {
    return (
      <ThemePage
        choices={choices(competition)}
        notice={
          <ThemeNotice links={noReportLinks(season, competitionQuery(competition), reportSeasons?.at(-1))}>
            {`Van ${season} hebben we geen opstellingen, minuten of assists.`}
          </ThemeNotice>
        }
        theme="Speeltijd"
      />
    )
  }

  // The cards of a season that is over say which one on their image.
  const imageSeason = season === seasonOf(new Date()) ? undefined : season
  const ratings = await loadRatings(season)
  const pitch = await loadPitch(season, competition)
  const reportHrefs = await readSeasonReportHrefs(playerPlayingTimePath, data.season)
  const allGoals = topScorersOf(data.matches, competition).reduce((total, scorer) => total + scorer.goals, 0)
  const ranking = (figure: Parameters<typeof RankingCard>[0]['figure']) => (
    <RankingCard
      allGoals={allGoals}
      competition={competition}
      competitions={competitions}
      figure={figure}
      figures={figures}
      season={season}
      seasonOnImage={imageSeason}
      substituteMatches={{ matches: data.matches, reportHrefs }}
    />
  )

  return (
    <ThemePage
      choices={choices(competition)}
      credit={
        <SourceCredit
          edited={data.edited}
          fromStatsApi={figures.fromStatsApi === true}
          pages={data.pages}
          season={data.season}
          source={sourceOf(data.matches)}
        />
      }
      figures={playerPlayingTimeKeyFigures(figures, competition, competitions)}
      line={
        reportSeasons === undefined ? undefined : (
          <Text appearance="meta">{lineupLine(reportSeasons, seasonOf(new Date()))}</Text>
        )
      }
      main={{
        cards: (
          <>
            {pitch === undefined ? null : <SeasonPitchCard {...pitch} seasonOnImage={imageSeason} />}
            <AllPlayersCard
              competition={competition}
              competitions={competitions}
              figures={figures}
              season={season}
              seasonOnImage={imageSeason}
            />
            {/* No ratings, no card; the running season says there are none yet. */}
            {ratings === undefined || !(ratings.current || ratings.rows.length > 0) ? null : (
              <SeasonRankingCard {...ratings} note={ratingsNote} />
            )}
          </>
        ),
        label: `${pitch === undefined ? 'Alle' : 'Wie waar stond, alle'} spelers in de verslagen en de cijfers van de fans`,
      }}
      side={{
        cards: (
          <>
            {ranking('minutes')}
            {/* Minuten per doelpunt (#2292): reports for half of the matches of the choice. */}
            {reportsCoverSeason(figures) ? ranking('minutesPerGoal') : null}
            {ranking('assists')}
            {involvement ? ranking('goalInvolvement') : null}
            {ranking('substituteGoals')}
            {ranking('cards')}
            <GoalkeepersCard
              competition={competition}
              competitions={competitions}
              figures={figures}
              season={season}
              seasonOnImage={imageSeason}
            />
            {ranking('wholeMatches')}
            {ranking('substitutedOff')}
            {ranking('substituted')}
          </>
        ),
        label: 'De minuten, assists, invallers, kaarten, doelmannen en wissels',
      }}
      theme="Speeltijd"
    />
  )
}

/**
 * The figures from the match reports of the season, or undefined when they could not be read
 * (the error is logged): without them the page can't say what it has, so it shows the error
 * page.
 */
async function loadFigures(season: string, competition: Parameters<typeof getSeasonReportFigures>[1]) {
  try {
    return await getSeasonReportFigures(season, competition)
  } catch (error) {
    console.error(`Could not read the match reports for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * What the card "Wie stond waar?" shows, or undefined when the season has too few line-ups for
 * a card or they could not be read (the error is logged). The card is an extra: the page is as
 * it was without it.
 */
async function loadPitch(season: string, competition: Parameters<typeof seasonPitchFigures>[2]) {
  try {
    return seasonPitchFigures(await getSeasonLineUps(season), season, competition)
  } catch (error) {
    console.error(`Could not read the line-ups for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The card "Cijfers van de fans" with the ratings of the season of the page, or undefined when
 * the ratings could not be read (the error is logged). The card is an extra: the page is as it
 * was without it.
 */
async function loadRatings(season: string) {
  try {
    const data = await ratingFigures()
    const rows = rankSeason(data, season)

    return {
      current: season === seasonOf(new Date()),
      oldSource: isOldSeason(data, season),
      rows,
      season,
      seasonOnly: rows.some((row) => row.matches === undefined),
    }
  } catch (error) {
    console.error(`Could not read the ratings of supporters for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The seasons that have a match report, the oldest first, or undefined when they could not be
 * read (the error is logged). The line under the key figures and the link to the latest season
 * with line-ups are an extra: the page is as it was without them.
 */
async function loadReportSeasons() {
  try {
    return await getReportSeasons()
  } catch (error) {
    console.error(`Could not read the seasons with reports for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Whether the season has the card Betrokken bij doelpunten (`hasGoalInvolvement`), judged on
 * all the matches of the season. With the competition of the reader at `all` those are the
 * figures at hand; otherwise the figures of the whole season are read. A season whose figures
 * can't be read has no card (the error is logged): the card is an extra.
 */
async function seasonHasGoalInvolvement(
  season: string,
  competition: Parameters<typeof getSeasonReportFigures>[1],
  figures: Awaited<ReturnType<typeof getSeasonReportFigures>>,
) {
  if (competition === 'all') {
    return hasGoalInvolvement(figures)
  }

  const whole = await loadFigures(season, 'all')

  return whole !== undefined && hasGoalInvolvement(whole)
}
