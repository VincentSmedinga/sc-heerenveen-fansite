import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { SeasonPicker } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { reasonOf } from '#src/errors'
import { sourceOf } from '#src/match-sources'
import { getMatchData, getPlacePerRound, homeAwayOf, leagueOf, type MatchData } from '#src/matches'
import { MatchFlowCard, SeasonCard, SourceCredit, StreaksCard } from '#src/MatchViews'
import { PlacePerRoundCard } from '#src/PlacePerRoundCard'
import { pointsOfSeason } from '#src/points'
import { seasonBefore, seasonComparisonOf } from '#src/season-comparison'
import { loadSeasonPage, pickerPathOf, seasonThemePath } from '#src/season-page'
import { seasonAddress, seasonChoices, seasonSlug } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { seasonKeyFigures } from '#src/statistics-key-figures'
import { themeSeasonMetadata } from '#src/theme-data'
import { MoreOfSeasonCard } from '#src/ThemeLinks'
import { NoMatchesYet, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Seizoen of a season. */
export const seasonThemeMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `Het verloop van het seizoen ${season} van sc Heerenveen 1: de plek, de punten en de reeksen. Bron: ${source}.`,
    path: seasonThemePath,
    season,
    theme: 'Seizoen',
  })

/**
 * Seizoen, one season from start to end: `/wedstrijden/seizoen` for the current season and
 * `/wedstrijden/seizoen/2025-26` for another, which is what the two routes render. It is a
 * theme page (see ThemePage) with the season picker as its one choice, without "Alle
 * seizoenen". The key figures count the league of the season (see `seasonKeyFigures`). The
 * wide column has Verloop van het seizoen, Verloop op de ranglijst and Hoe de wedstrijden
 * verlopen, which all count the league; the chart of the first holds the season before as a
 * dotted line when we have every result of it (see `seasonComparisonOf`). The side column has
 * Reeksen and, under it, "Meer van …", with a link and a fact of the season for each theme that
 * has data of it, ending with Beker (how far we got in the cup) and Europa (in Europe and in
 * the play-offs); both count every match of the season. Each card says on its last line what
 * it counts. A season whose results are not of all clubs, or in which points were taken off,
 * has no card Verloop op de ranglijst (see `placePerRoundOf`). A season until 1994/95 counts
 * two points for a win (see `pointsOfSeason`). There is no switch between competitions, so the
 * page does not read `?competitie=`. A season that is over has its cards put the season on the
 * image. A season without a played match has a sentence in place of the figures and the
 * cards. A season that we have no matches of is the page "niet gevonden".
 */
export async function SeasonThemePage({ season }: { season: string }) {
  const loaded = await loadSeasonPage(season, seasonThemePath)

  if (loaded.kind === 'unknown') {
    notFound()
  }

  const now = new Date()
  const current = season === seasonOf(now)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={seasonAddress(seasonThemePath, season, seasonOf(now))} />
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
    return (
      <ThemePage
        choices={choices}
        notice={
          <NoMatchesYet
            allSeasons={false}
            competition="all"
            path={seasonThemePath}
            season={season}
            seasons={seasons}
            theme="Seizoen"
          />
        }
        theme="Seizoen"
      />
    )
  }

  // The cards of a season that is over say which one on their image.
  const imageSeason = current ? undefined : season
  const placePerRound = await readPlacePerRound(season)
  const comparison = await readComparison({ current, data, season, seasons })
  const points = pointsOfSeason(season)

  return (
    <ThemePage
      choices={choices}
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={seasonKeyFigures(
        data.standings,
        homeAwayOf(data.matches, 'league', points.perWin).total,
        leagueOf(data.matches),
        { current, season },
      )}
      main={{
        cards: (
          <>
            <SeasonCard
              comparison={comparison}
              matches={data.matches}
              points={points}
              season={imageSeason}
              surface="default"
            />
            {placePerRound !== undefined && (
              <PlacePerRoundCard coaches={data.coaches} matches={data.matches} over={!current} places={placePerRound} />
            )}
            <MatchFlowCard matches={data.matches} points={points} season={imageSeason} surface="default" />
          </>
        ),
        label: 'Het seizoen in de competitie',
      }}
      side={{
        cards: (
          <>
            <StreaksCard competition="all" matches={data.matches} now={now} saysEveryMatch season={imageSeason} />
            <MoreOfSeasonCard matches={data.matches} now={now} season={season} />
          </>
        ),
        label: 'De reeksen en meer van het seizoen',
      }}
      theme="Seizoen"
    />
  )
}

/**
 * The season before, held against this one in the chart of Verloop van het seizoen. It is no
 * more than a line in a card: when the season before can't be read, the card is shown without
 * it and the error is logged.
 */
async function readComparison({
  current,
  data,
  season,
  seasons,
}: {
  current: boolean
  data: MatchData
  season: string
  seasons: readonly string[]
}) {
  const before = seasonBefore(season)

  if (!seasons.includes(before)) return undefined

  try {
    return seasonComparisonOf({ current, data, previous: await getMatchData(before), season })
  } catch (error) {
    console.error(`Could not read the season before ${season} for ${seasonThemePath}: ${reasonOf(error)}`)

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
    console.error(`Could not read the league results for ${seasonThemePath}: ${reasonOf(error)}`)

    return undefined
  }
}
