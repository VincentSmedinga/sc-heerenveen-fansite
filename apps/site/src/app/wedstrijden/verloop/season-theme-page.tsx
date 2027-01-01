import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { SeasonPicker } from '@fansite/design-system'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { reasonOf } from '#src/errors'
import { leagueGapsOf } from '#src/league-gaps'
import { sourceOf } from '#src/match-sources'
import { getMatchData, getPlacePerRound, homeAwayOf, leagueOf, type MatchData } from '#src/matches'
import { extremesCard, placePerRoundCard } from '#src/matchShortcuts'
import { ExtremesCard, SeasonCard, SourceCredit, StreaksCard } from '#src/MatchViews'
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
import { placeLines } from '#src/placeHistory'
import { PlacePerRoundCard } from '#src/PlacePerRoundCard'
import { pointsOfSeason } from '#src/points'
import { seasonBefore, seasonComparisonOf } from '#src/season-comparison'
import { loadSeasonPage, pickerPathOf, seasonThemePath } from '#src/season-page'
import { readRecordAddresses } from '#src/season-record-addresses'
import { seasonAddress, seasonChoices, seasonSlug } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { seasonKeyFigures } from '#src/statistics-key-figures'
import { readAllMatches, readFinalPlaces, themeSeasonMetadata } from '#src/theme-data'
import { NoMatchesYet, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Verloop of a season. */
export const seasonThemeMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `Het verloop van het seizoen ${season}: de plek, de punten, de reeksen en de uitschieters. Bron: ${source}.`,
    path: seasonThemePath,
    season,
    theme: 'Verloop',
  })

/**
 * Verloop, how one season goes: `/wedstrijden/verloop` for the current season and
 * `/wedstrijden/verloop/2025-26` for another, which is what the two routes render. It is a
 * theme page (see ThemePage) with the season picker as its one choice, without "Alle
 * seizoenen". The key figures are our place, the matches played and the points of the league
 * of the season (see `seasonKeyFigures`). The wide column has Vorm and Verloop op de
 * ranglijst, which both count the league; the chart of the first holds the season before as a
 * dotted line when the season is over and we have every result of both (see
 * `seasonComparisonOf`). The side column has Reeksen and Uitschieters, which count every match
 * of the season. Each card says what it counts, and under that line Reeksen and Uitschieters
 * link to Records. A season whose results are not of all clubs, or in which points were taken
 * off, has no card Verloop op de ranglijst (see `placePerRoundOf`). A season until 1994/95
 * counts two points for a win (see `pointsOfSeason`). There is no switch between competitions,
 * so the page does not read `?competitie=`. A season that is over has its cards put the season
 * on the image. A season without a played match has a sentence in place of the figures and the
 * cards. A season that we have no matches of is the page "niet gevonden".
 */
export async function SeasonThemePage({ season }: { season: string }) {
  return contentPage(await readSeasonThemePage(season))
}

/** The bar of Verloop (see `cardShortcuts`). */
export const seasonThemeShortcuts = (season: string) => contentShortcuts(() => readSeasonThemePage(season))

/** The cards and the page of `SeasonThemePage`, read once per request. */
const readSeasonThemePage = cache(async (season: string): Promise<PageContent> => {
  const loaded = await loadSeasonPage(season, seasonThemePath)

  if (loaded.kind === 'unknown') {
    return undefined
  }

  const now = new Date()
  const current = season === seasonOf(now)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={seasonAddress(seasonThemePath, season, seasonOf(now))} />)
  }

  const { data, seasons } = loaded
  const choices = (
    <SeasonPicker
      action={pickerPathOf(seasonThemePath)}
      options={seasonChoices(seasons)}
      size="small"
      value={seasonSlug(season)}
    />
  )

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={
          <NoMatchesYet
            allSeasons={false}
            competition="all"
            path={seasonThemePath}
            season={season}
            seasons={seasons}
            theme="Verloop"
          />
        }
        theme="Verloop"
      />,
    )
  }

  // The cards of a season that is over say which one on their image.
  const imageSeason = current ? undefined : season
  const placePerRound = await readPlacePerRound(season)
  // The current season stands alone in its chart (#2546).
  const comparison = current ? undefined : await readComparison({ data, season, seasons })
  const points = pointsOfSeason(season)
  // The matches of the card Uitschieters link to their pages.
  const recordAddresses = await readRecordAddresses(seasonThemePath, season)
  const [places, allMatches] = await Promise.all([readFinalPlaces(seasonThemePath), readAllMatches(seasonThemePath)])
  const main = pageCards(
    pageCard(
      'vorm',
      'Vorm',
      SeasonCard({ comparison, matches: data.matches, points, season: imageSeason, surface: 'default' }),
    ),
    // The card has a hook, so it is an element here: `placeLines` is its rule for being there.
    placePerRound !== undefined && placeLines(placePerRound).length > 0
      ? pageCard(
          placePerRoundCard.id,
          'Ranglijst',
          <PlacePerRoundCard coaches={data.coaches} matches={data.matches} over={!current} places={placePerRound} />,
        )
      : undefined,
  )
  const side = pageCards(
    pageCard(
      'reeksen',
      'Reeksen',
      StreaksCard({ competition: 'all', matches: data.matches, saysEveryMatch: true, season: imageSeason }),
    ),
    pageCard(
      extremesCard.id,
      extremesCard.name,
      ExtremesCard({
        competition: 'all',
        gaps: leagueGapsOf(places, allMatches, 'all', season),
        matches: data.matches,
        recordAddresses,
        season: imageSeason,
      }),
    ),
  )
  // The chart of Verloop draws the season before too, so its pages are credited.
  const credit =
    comparison === undefined ? (
      <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
    ) : (
      await seasonsCredit({ seasons: [seasonBefore(season), season], squadSeasons: [] })
    )
  const page = (
    <ThemePage
      choices={choices}
      credit={credit}
      figures={seasonKeyFigures(
        data.standings,
        homeAwayOf(data.matches, 'league', points.perWin).total,
        leagueOf(data.matches),
        { current, season },
      )}
      main={{ cards: cardNodes(main), label: 'Het seizoen in de competitie' }}
      side={{ cards: cardNodes(side), label: 'De reeksen en de uitschieters van het seizoen' }}
      theme="Verloop"
    />
  )

  return { cards: [...main, ...side], page }
})

/**
 * The season before, held against a season that is over in the chart of Vorm. It is no more
 * than a line in a card: when the season before can't be read, the card is shown without it
 * and the error is logged.
 */
async function readComparison({
  data,
  season,
  seasons,
}: {
  data: MatchData
  season: string
  seasons: readonly string[]
}) {
  const before = seasonBefore(season)

  if (!seasons.includes(before)) return undefined

  try {
    return seasonComparisonOf({ data, previous: await getMatchData(before), season })
  } catch (error) {
    logFailedPart(`Could not read the season before ${season} for ${seasonThemePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Our place after each round of the season. It is no more than a card: when it can't be read,
 * the page is shown without it and the error is logged.
 */
async function readPlacePerRound(season: string) {
  try {
    return await getPlacePerRound(season)
  } catch (error) {
    logFailedPart(`Could not read the league results for ${seasonThemePath}: ${reasonOf(error)}`)

    return undefined
  }
}
