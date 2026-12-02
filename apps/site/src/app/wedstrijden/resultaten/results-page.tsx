import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { notFound } from 'next/navigation'

import { parseCompetition } from '#src/competition'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, homeAwayOf } from '#src/matches'
import { ExtremesCard, HomeAwayCard, ScoreCountsCard, SourceCredit } from '#src/MatchViews'
import { pointsOfSeason } from '#src/points'
import { loadSeasonPage, resultsPath, type SearchParams } from '#src/season-page'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { resultsKeyFigures } from '#src/statistics-key-figures'
import { readAllMatches, readSearchableMatches, themeSeasonMetadata } from '#src/theme-data'
import { OpponentsLinkCard, resultsSince, sinceLine } from '#src/ThemeLinks'
import { NoMatchesYet, ThemeChoices, ThemePage } from '#src/ThemePage'
import { WeekdaysCard } from '#src/WeekdaysCard'

/** The title, description and canonical address of Resultaten of a season. */
export const resultsMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `Gewonnen, gelijk en verloren, thuis en uit en de records van sc Heerenveen 1 in ${season}. Bron: ${source}.`,
    path: resultsPath,
    season,
    theme: 'Resultaten',
  })

/**
 * Resultaten of a season: `/wedstrijden/resultaten` for the current season and
 * `/wedstrijden/resultaten/2025-26` for another, which is what the two routes render. It is a
 * theme page (see ThemePage): the choices are the season and the competition, the key figures
 * count the results, the wide column has Uitslagen geteld and Per dag van de week and the side
 * column Thuis en uit, Records and the card with the link "Tegen wie?". The line under the key
 * figures counts all seasons and links to them (see `sinceLine`). The figures and the cards
 * count all the matches, or those of one choice of competition; a choice without a match in
 * the season counts them all. A season until 1994/95 counts two points for a win (see
 * `pointsOfSeason`). A season that is over has its cards put the season on the image. A season
 * without a played match has a sentence in place of the figures and the cards. A season that
 * we have no matches of and a value of `?competitie=` that is not known, or given twice, are
 * the page "niet gevonden".
 */
export async function ResultsPage({ searchParams, season }: { searchParams: Promise<SearchParams>; season: string }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)
  const loaded = await loadSeasonPage(season, resultsPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  const now = new Date()
  const address = seasonAddress(resultsPath, season, seasonOf(now))

  if (loaded.kind === 'error') {
    return <ServerError retryHref={address} />
  }

  const { data, seasons } = loaded

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return (
      <ThemePage
        choices={
          <ThemeChoices
            competition={chosen}
            matches={data.matches}
            path={resultsPath}
            season={season}
            seasons={seasons}
          />
        }
        notice={
          <NoMatchesYet competition={chosen} path={resultsPath} season={season} seasons={seasons} theme="Resultaten" />
        }
        theme="Resultaten"
      />
    )
  }

  const competition = choiceFor(data.matches, chosen)
  // The cards of a season that is over say which one on their image.
  const imageSeason = season === seasonOf(now) ? undefined : season
  const [searchable, allMatches] = await Promise.all([readSearchableMatches(resultsPath), readAllMatches(resultsPath)])
  const search = matchLinksOf(searchable, { competition, season })
  const points = pointsOfSeason(season)

  return (
    <ThemePage
      choices={
        <ThemeChoices
          competition={competition}
          matches={data.matches}
          path={resultsPath}
          season={season}
          seasons={seasons}
        />
      }
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={resultsKeyFigures(
        homeAwayOf(data.matches, competition, points.perWin).total,
        competition,
        data.matches.map((match) => match.competition),
        { points },
      )}
      line={sinceLine({
        competition,
        fact: resultsSince(allMatches, competition),
        path: resultsPath,
        since: seasons.at(-1) ?? season,
      })}
      main={{
        cards: (
          <>
            <ScoreCountsCard
              beside
              competition={competition}
              matches={data.matches}
              search={search}
              season={imageSeason}
              surface="default"
            />
            <WeekdaysCard
              competition={competition}
              matches={data.matches}
              points={points}
              season={imageSeason}
              surface="default"
            />
          </>
        ),
        label: 'De uitslagen en de dagen van de week',
      }}
      side={{
        cards: (
          <>
            <HomeAwayCard
              competition={competition}
              matches={data.matches}
              points={points}
              search={search}
              season={imageSeason}
              surface="soft"
            />
            <ExtremesCard competition={competition} matches={data.matches} now={now} season={imageSeason} />
            <OpponentsLinkCard competition={competition} />
          </>
        ),
        label: 'Thuis en uit, de records en de tegenstanders',
      }}
      theme="Resultaten"
    />
  )
}
