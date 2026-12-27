import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Link, Text } from '@fansite/design-system'
import { cache } from 'react'

import { multipleGoalsOf, penaltiesOf, playerRecordsOf } from '#src/all-time-players'
import { PlayerRecordsCard, playerRecordsCard } from '#src/AllTimePlayersCards'
import { type CompetitionChoice, competitionParam, competitionQuery, parseCompetition } from '#src/competition'
import { sourceOf } from '#src/match-sources'
import { matchWinnersOf } from '#src/match-winners'
import { choiceFor, homeAwayOf } from '#src/matches'
import { SourceCredit, TopScorersCard } from '#src/MatchViews'
import { MatchWinnersCard } from '#src/MatchWinnersCard'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { keyedBySeason, readBirthDates, readSeasonReportHrefs } from '#src/player-goal-data'
import { basedOnSentence, playerGoalsOf } from '#src/player-goals'
import { MultipleGoalsCard, multipleGoalsCard, PenaltyTakersCard, penaltyTakersCard } from '#src/PlayerGoalsCards'
import { hasGoalInvolvement, reportsCoverSeason } from '#src/report-figures'
import { loadReportFigures, loadReportSeasons } from '#src/report-page-data'
import { noAssistListSentence, RankingCard } from '#src/ReportFiguresCards'
import { scorerMatchesOf } from '#src/scorer-matches'
import { loadSeasonPage, playerGoalsPath, playerPlayingTimePath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { playerGoalsKeyFigures } from '#src/statistics-key-figures'
import { themeSeasonMetadata } from '#src/theme-data'
import { NoMatchesYet, ThemeChoices, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Doelpunten of Spelers of a season. */
export const playerGoalsMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `De doelpuntenmakers, assists en invallers van sc Heerenveen 1 in ${season}, met de bron erbij: ${source}.`,
    path: playerGoalsPath,
    season,
    theme: 'Doelpunten',
    titleName: 'Doelpuntenmakers',
  })

/**
 * Doelpunten of the players of a season: `/spelers/doelpunten` for the current season and
 * `/spelers/doelpunten/2025-26` for another, which is what the two routes render. It is a theme
 * page (see ThemePage), the first of Spelers: the choices are the season and the competition,
 * the key figures count the goals of the players, and the two columns are as wide as each
 * other (#2311). The left column is the players: Doelpuntenmakers, Assists and Betrokken bij
 * doelpunten, all white. The right one is the goals themselves, all soft: Matchwinnaars,
 * Records van spelers, Meerdere doelpunten, Strafschopnemers and Invallers die scoorden.
 * Doelpunten per land counts all seasons, so a season has no such card. Records has no most
 * goals in a season, and a season without a known goal has no Records and no
 * strafschoppen; one without a win has no Matchwinnaars. The key figures and the cards count
 * all the matches, or those of one choice of competition; a choice without a match in the
 * season counts them all. A season that is over has its cards put the season on the image.
 *
 * Assists, Betrokken bij doelpunten, Invallers die scoorden and the column minutes per goal of
 * Doelpuntenmakers come from the match reports of the season, which the page reads once more.
 * Assists is there for a season with a list: under the limit of the assists (#2609), or without
 * an assist in the choice, the page has no card and says why at the bottom (#2707). Invallers
 * die scoorden is there for a season with a report that counts;
 * Betrokken bij doelpunten for a season with enough assists (`hasGoalInvolvement`), judged on
 * the whole season; the minutes per goal when the reports cover half of the matches of the
 * choice. A season without a report says so in a line under the key figures, with a link to the
 * latest season with line-ups. When the reports can't be read (the error is logged) the page
 * has none of these, no such line and the key figures of before: they are an extra.
 *
 * We know the scorers of some matches only, in some seasons: a line under the key figures says
 * from how many matches the numbers come. A season without a played match has a sentence in
 * place of the figures and the cards. A season that we have no matches of and a
 * value of `?competitie=` that is not known, or given twice, are the page "niet gevonden".
 */
export async function PlayerGoalsPage({
  searchParams,
  season,
}: {
  searchParams: Promise<SearchParams>
  season: string
}) {
  return contentPage(await readPlayerGoalsPage(season, parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Doelpunten of the players of a season (see `cardShortcuts`). */
export const playerGoalsShortcuts = (season: string, searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readPlayerGoalsPage(season, parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `PlayerGoalsPage`, read once per request. */
const readPlayerGoalsPage = cache(
  async (season: string, chosen: CompetitionChoice | undefined): Promise<PageContent> => {
    const loaded = await loadSeasonPage(season, playerGoalsPath)

    if (chosen === undefined || loaded.kind === 'unknown') {
      return undefined
    }

    if (loaded.kind === 'error') {
      return withoutCards(<ServerError retryHref={seasonAddress(playerGoalsPath, season, seasonOf(new Date()))} />)
    }

    const { data, seasons } = loaded

    if (homeAwayOf(data.matches, 'all').total.played === 0) {
      return withoutCards(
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
        />,
      )
    }

    const competition = choiceFor(data.matches, chosen)
    const competitions = data.matches.map((match) => match.competition)
    const goals = playerGoalsOf(data.matches, competition)
    const basedOn = basedOnSentence(goals)
    // The cards of a season that is over say which one on their image.
    const imageSeason = season === seasonOf(new Date()) ? undefined : season
    const [birthDates, matchHrefs] = await Promise.all([
      readBirthDates(playerGoalsPath),
      readSeasonReportHrefs(playerGoalsPath, data.season),
    ])
    // The cards with the assists and the substitutes come from the match reports (#2311). They
    // are an extra: when the reports can't be read, the page has the cards it had without them.
    const figures = await loadReportFigures(playerGoalsPath, season, competition)
    const withReports = figures !== undefined && figures.seasonHasReports
    // The cards that judge the assists take the whole season, whatever the reader chose.
    const whole =
      !withReports || competition === 'all' ? figures : await loadReportFigures(playerGoalsPath, season, 'all')
    const involvement = withReports && whole !== undefined && hasGoalInvolvement(whole)
    const reportSeasons =
      figures !== undefined && !figures.seasonHasReports ? await loadReportSeasons(playerGoalsPath) : undefined
    // The most goals in a season is the first place of Doelpuntenmakers: not a record here.
    const seasonMatches = data.matches.map((match) => ({ ...match, season: data.season }))
    const records = playerRecordsOf(seasonMatches, competition, birthDates, 'season')
    const winners = matchWinnersOf(seasonMatches, competition)
    const reportHrefs = keyedBySeason(data.season, matchHrefs)
    const multipleGoals = multipleGoalsOf(seasonMatches, competition).list
    const coverage = { known: goals.known, played: goals.played }
    const ranking = (figure: Parameters<typeof RankingCard>[0]['figure'], surface: 'default' | 'soft') =>
      figures === undefined
        ? null
        : RankingCard({
            competition,
            competitions,
            figure,
            figures,
            rowMatches: { matches: data.matches, reportHrefs: matchHrefs },
            season,
            seasonOnImage: imageSeason,
            surface,
            ...(whole === undefined ? {} : { whole }),
          })
    // Without the figures of the whole season nobody can say whether there is a list.
    const assists =
      withReports && whole !== undefined
        ? {
            without: noAssistListSentence({ competition, figures, seasonOnImage: imageSeason, whole }),
          }
        : undefined
    const hasAssistList = assists !== undefined && assists.without === undefined
    const hasRecords = Object.keys(records).length > 0
    const withMinutes = withReports && reportsCoverSeason(figures)
    const left = [
      'de doelpuntenmakers',
      ...(hasAssistList ? ['de assists'] : []),
      ...(involvement ? ['wie bij doelpunten betrokken was'] : []),
    ]
    const right = [
      'de matchwinnaars',
      ...(hasRecords ? ['de records'] : []),
      ...(multipleGoals.length > 0 ? ['meerdere doelpunten'] : []),
      ...(goals.goals > 0 ? ['de strafschopnemers'] : []),
      ...(withReports ? ['de invallers die scoorden'] : []),
    ]

    const main = pageCards(
      pageCard(
        'doelpuntenmakers',
        'Doelpuntenmakers',
        TopScorersCard({
          competition,
          figures: withMinutes ? figures : undefined,
          matches: data.matches,
          scorerMatches: scorerMatchesOf(data.matches, competition, matchHrefs),
          season: data.season,
          seasonOnImage: imageSeason,
          surface: 'default',
        }),
      ),
      pageCard('assists', 'Assists', hasAssistList ? ranking('assists', 'default') : null),
      pageCard('betrokken', 'Betrokken', involvement ? ranking('goalInvolvement', 'default') : null),
    )
    const side = pageCards(
      pageCard(
        'matchwinnaars',
        'Matchwinnaars',
        MatchWinnersCard({
          competition,
          matches: data.matches,
          reportHrefs,
          seasonOnImage: imageSeason,
          surface: 'soft',
          winners,
        }),
      ),
      pageCard(
        playerRecordsCard.id,
        'Records',
        hasRecords
          ? PlayerRecordsCard({
              competition,
              coverage,
              matches: seasonMatches,
              records,
              reportHrefs,
              seasonHref: subjectSeasonHref({
                competition,
                current: seasonOf(new Date()),
                path: playerGoalsPath,
                seasons,
              }),
              seasonOnImage: imageSeason,
              surface: 'soft',
            })
          : null,
      ),
      pageCard(
        multipleGoalsCard.id,
        multipleGoalsCard.name,
        MultipleGoalsCard({
          competition,
          coverage: goals,
          list: multipleGoals,
          matches: data.matches,
          reportHrefs,
          season,
          seasonOnImage: imageSeason,
        }),
      ),
      pageCard(
        penaltyTakersCard.id,
        penaltyTakersCard.name,
        PenaltyTakersCard({
          competition,
          competitions,
          goals,
          matches: data.matches,
          places: penaltiesOf(seasonMatches, competition).all,
          rowMatches: scorerMatchesOf(data.matches, competition, matchHrefs, { penaltiesOnly: true }),
          season,
          seasonOnImage: imageSeason,
        }),
      ),
      pageCard('invallers-die-scoorden', 'Invallers', withReports ? ranking('substituteGoals', 'soft') : null),
    )
    const page = (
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
          <>
            {assists?.without === undefined ? null : <Text appearance="meta">{assists.without}</Text>}
            <SourceCredit
              edited={data.edited}
              pages={data.pages}
              season={data.season}
              source={sourceOf(data.matches)}
            />
          </>
        }
        figures={playerGoalsKeyFigures(goals, competition, competitions, undefined, figures, whole)}
        line={
          <>
            {basedOn === undefined ? null : <Text appearance="meta">{basedOn}</Text>}
            {figures === undefined || figures.seasonHasReports ? null : (
              <NoReportsLine competition={competition} latest={reportSeasons?.at(-1)} season={season} />
            )}
          </>
        }
        main={{ cards: cardNodes(main), label: `${capitalised(listOf(left))} van het seizoen` }}
        side={{ cards: cardNodes(side), label: capitalised(listOf(right)) }}
        theme="Doelpunten"
      />
    )

    return { cards: [...main, ...side], page }
  },
)

/** "a, b en c": the words of a label, as a sentence has them. */
const listOf = (words: readonly string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} en ${words.at(-1)}`

const capitalised = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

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
