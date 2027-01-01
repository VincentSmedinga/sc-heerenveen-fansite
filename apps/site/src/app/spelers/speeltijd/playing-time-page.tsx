import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { cache } from 'react'

import { lineupLine } from '#src/all-time-players'
import { cardPagesOf } from '#src/card-pages'
import { type CompetitionChoice, competitionParam, competitionQuery, parseCompetition } from '#src/competition'
import { whateverChosen } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { isOldSeason, rankSeason, ratingFigures } from '#src/fans/season-ratings'
import { formationsOf } from '#src/formations'
import { FormationsCard } from '#src/FormationsCard'
import { sourceOf } from '#src/match-sources'
import { choiceFor, getSeasonFormations, homeAwayOf } from '#src/matches'
import { SourceCredit } from '#src/MatchViews'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { logFailedPart } from '#src/part-failure'
import { playersWithoutMatches } from '#src/players-without-matches'
import { loadSeasonRoster } from '#src/players-without-matches-data'
import { cardsPartly, unknownCardsNote } from '#src/record-figures'
import { loadRecordFigures, loadRecordSeasons } from '#src/record-page-data'
import { AllPlayersCard, GoalkeepersCard, RankingCard } from '#src/RecordFiguresCards'
import { loadSeasonPage, playerGoalsPath, playerPlayingTimePath, type SearchParams } from '#src/season-page'
import { seasonPitchFigures } from '#src/season-pitch'
import { getSeasonLineUps } from '#src/season-pitch-data'
import { partlyLineUpSentences, withEveryGoal } from '#src/season-players'
import { SeasonPitchCard } from '#src/SeasonPitchCard'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { playerPlayingTimeKeyFigures } from '#src/statistics-key-figures'
import { SeasonRankingCard } from '#src/SupporterRatingsCards'
import { themeSeasonMetadata } from '#src/theme-data'
import { NoMatchesYet, ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Speeltijd of Spelers of a season. */
export const playerPlayingTimeMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `De minuten, opstellingen, wissels en kaarten van de spelers van sc Heerenveen in ${season}, uit de wedstrijdgegevens. Bron: ${source}.`,
    path: playerPlayingTimePath,
    season,
    theme: 'Speeltijd',
  })

/**
 * The ways on from a season without a match record: its goals, and the latest season that has
 * line-ups. Each says where it goes, and both keep the choice of competition.
 */
export function noRecordLinks(season: string, query: string, latest: string | undefined) {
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
 * page (see ThemePage), the second of Spelers, for what only the seasons with match records
 * have. The choices are the season, without "Alle seizoenen" because only some seasons have
 * line-ups, and the competition. The key figures count the players who played, how often a
 * goalkeeper kept a clean sheet, the cards and how many played matches have a record; the line
 * under them says which seasons have line-ups. The wide column has Speeltijd per speler,
 * Basisspelers per positie for a season with at least five line-ups, Formaties for a season
 * with a formation and, for a season with ratings and for the running one, Cijfers van de fans,
 * which count all matches and say so. The side column has Minuten, Doelmannen, Kaarten,
 * Negentig minuten, Starters and Finishers. Assists, Betrokken bij doelpunten, Invallers die
 * scoorden and the minutes per goal are on Doelpunten (#2311). A season that has some records
 * shows what they count, and every card says of how many matches it misses the record;
 * Speeltijd per speler counts the goals and cards of every match then (#2834, see
 * `withEveryGoal`). A season without a record has a sentence and two ways on in place of the
 * figures and the cards, with Formaties under it when we have a formation. A season without a
 * played match has the sentence of the theme pages. A season that we have no matches of, and a
 * `?competitie=` that is not known or is given twice, are the page "niet gevonden".
 */
export async function PlayerPlayingTimePage({
  searchParams,
  season,
}: {
  searchParams: Promise<SearchParams>
  season: string
}) {
  return contentPage(await readPlayingTimePage(season, parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Speeltijd of a season (see `cardShortcuts`). */
export const playingTimeShortcuts = (season: string, searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readPlayingTimePage(season, parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `PlayerPlayingTimePage`, read once per request. */
const readPlayingTimePage = cache(
  async (season: string, chosen: CompetitionChoice | undefined): Promise<PageContent> => {
    const loaded = await loadSeasonPage(season, playerPlayingTimePath)

    if (chosen === undefined || loaded.kind === 'unknown') {
      return undefined
    }

    const retry = <ServerError retryHref={seasonAddress(playerPlayingTimePath, season, seasonOf(new Date()))} />

    if (loaded.kind === 'error') {
      return withoutCards(retry)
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
      return withoutCards(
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
        />,
      )
    }

    const competition = choiceFor(data.matches, chosen)
    const competitions = data.matches.map((match) => match.competition)
    const figures = await loadRecordFigures(playerPlayingTimePath, season, competition)

    if (figures === undefined) {
      return withoutCards(retry)
    }

    const recordSeasons = await loadRecordSeasons(playerPlayingTimePath)
    const formations = formationsOf(data.matches, await readFormations(season), competition)
    const formationsCard = pageCard('formaties', 'Formaties', FormationsCard(formations))
    const credit = (
      <SourceCredit
        edited={data.edited}
        extraPages={
          figures.unrecorded === undefined || figures.unrecorded.fromRecordsOnly === true ? [] : cardPagesOf([season])
        }
        fromStatsApi={figures.fromStatsApi === true}
        pages={data.pages}
        season={data.season}
        source={sourceOf(data.matches)}
      />
    )

    // A season without a record can have cards, from the page of the season (#2730).
    if (!figures.seasonHasRecords && figures.unrecorded === undefined) {
      // A season can have formations without a record: its card stands under the sentence.
      const cards = pageCards(formationsCard)

      return {
        cards,
        page: (
          <ThemePage
            choices={choices(competition)}
            {...(cards.length === 0 ? {} : { credit, main: { cards: cardNodes(cards), label: 'De formaties' } })}
            notice={
              <ThemeNotice links={noRecordLinks(season, competitionQuery(competition), recordSeasons?.at(-1))}>
                {`Van ${season} hebben we geen opstellingen of minuten.`}
              </ThemeNotice>
            }
            theme="Speeltijd"
          />
        ),
      }
    }

    // The cards of a season that is over say which one on their image.
    const imageSeason = season === seasonOf(new Date()) ? undefined : season
    const ratings = await loadRatings(season)
    const pitch = await loadPitch(season, competition)
    const whole = competition === 'all' ? figures : await loadRecordFigures(playerPlayingTimePath, season, 'all')
    const roster = await loadSeasonRoster(playerPlayingTimePath, season, competition)
    // Who did not play, under the tables of all the players and of the goalkeepers. Without
    // the squad or the figures of the whole season the page has no sentence.
    const without = (keepersOnly: boolean) =>
      roster === undefined || whole === undefined
        ? undefined
        : playersWithoutMatches({
            competition,
            competitions,
            current: imageSeason === undefined,
            figures: withEveryGoal(figures, data.matches, competition),
            keepersOnly,
            roster,
            season: whole,
          })
    const ranking = (figure: Parameters<typeof RankingCard>[0]['figure']) =>
      RankingCard({ competition, competitions, figure, figures, season, seasonOnImage: imageSeason })
    const line =
      recordSeasons === undefined && !cardsPartly(figures) ? undefined : (
        <Text appearance="meta">
          {[
            recordSeasons === undefined ? undefined : lineupLine(recordSeasons, seasonOf(new Date())),
            cardsPartly(figures) ? unknownCardsNote : undefined,
          ]
            .filter((sentence) => sentence !== undefined)
            .join(' ')}
        </Text>
      )

    // With only cards, the page has their figures and card, and Formaties.
    if (!figures.seasonHasRecords) {
      const cards = pageCards(pageCard('kaarten', 'Kaarten', ranking('cards')), formationsCard)

      return {
        cards,
        page: (
          <ThemePage
            choices={choices(competition)}
            credit={credit}
            figures={playerPlayingTimeKeyFigures(figures, competition, competitions)}
            line={line}
            main={{
              cards: cardNodes(cards),
              label: formationsCard === undefined ? 'De kaarten' : 'De kaarten en de formaties',
            }}
            notice={
              <ThemeNotice links={noRecordLinks(season, competitionQuery(competition), recordSeasons?.at(-1))}>
                {`Van ${season} hebben we geen opstellingen of minuten.`}
              </ThemeNotice>
            }
            theme="Speeltijd"
          />
        ),
      }
    }
    const counted = withEveryGoal(figures, data.matches, competition)
    const main = pageCards(
      pageCard(
        'speeltijd-per-speler',
        'Speeltijd per speler',
        AllPlayersCard({
          competition,
          competitions,
          figures: counted,
          partlyLineUps:
            counted.everyGoal === undefined ? undefined : partlyLineUpSentences(figures, data.matches, competition),
          season,
          seasonOnImage: imageSeason,
          whole,
          without: without(false),
        }),
      ),
      pageCard(
        'basisspelers-per-positie',
        'Per positie',
        pitch === undefined ? null : SeasonPitchCard({ ...pitch, seasonOnImage: imageSeason }),
      ),
      formationsCard,
      // No ratings, no card; the running season says there are none yet.
      pageCard(
        'cijfers-van-supporters',
        'Cijfers van de fans',
        ratings === undefined || !(ratings.current || ratings.rows.length > 0)
          ? null
          : SeasonRankingCard({ ...ratings, limits: whateverChosen('alle competities') }),
      ),
    )
    const side = pageCards(
      pageCard('minuten', 'Minuten', ranking('minutes')),
      pageCard(
        'doelmannen',
        'Doelmannen',
        GoalkeepersCard({
          competition,
          competitions,
          figures,
          season,
          seasonOnImage: imageSeason,
          without: without(true),
        }),
      ),
      pageCard('kaarten', 'Kaarten', ranking('cards')),
      pageCard('negentig-minuten', 'Negentig minuten', ranking('wholeMatches')),
      pageCard('starters', 'Starters', ranking('substitutedOff')),
      pageCard('finishers', 'Finishers', ranking('substituted')),
    )
    const page = (
      <ThemePage
        choices={choices(competition)}
        credit={credit}
        figures={playerPlayingTimeKeyFigures(counted, competition, competitions)}
        line={line}
        main={{
          cards: cardNodes(main),
          label: inWords([
            'de speeltijd per speler',
            ...(pitch === undefined ? [] : ['de basisspelers per positie']),
            ...(formationsCard === undefined ? [] : ['de formaties']),
            'de cijfers van de fans',
          ]),
        }}
        side={{ cards: cardNodes(side), label: 'De minuten, doelmannen, kaarten en wissels' }}
        theme="Speeltijd"
      />
    )

    return { cards: [...main, ...side], page }
  },
)

/** The parts as a name of a column: "De a, de b en de c". */
const inWords = (parts: readonly string[]) => {
  const words = `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}`

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
}

/**
 * What the card "Basisspelers per positie" shows, or undefined when the season has too few
 * line-ups for a card or they could not be read (the error is logged). The card is an extra:
 * the page is as it was without it.
 */
async function loadPitch(season: string, competition: Parameters<typeof seasonPitchFigures>[2]) {
  try {
    return seasonPitchFigures(await getSeasonLineUps(season), season, competition)
  } catch (error) {
    logFailedPart(`Could not read the line-ups for ${playerPlayingTimePath}: ${reasonOf(error)}`)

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
    logFailedPart(`Could not read the ratings of supporters for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Our formations in the matches of a season. The card Formaties is a bonus: when they can't be
 * read, the page shows without it.
 */
async function readFormations(season: string) {
  try {
    return await getSeasonFormations(season)
  } catch (error) {
    logFailedPart(`Could not read the formations for ${playerPlayingTimePath}: ${reasonOf(error)}`)

    return []
  }
}
