import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { notFound } from 'next/navigation'

import { parseCompetition } from '#src/competition'
import { GoalsInAMatchCard } from '#src/GoalsInAMatchCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, cleanSheetsOf, homeAwayOf, parseCleanSheetCount } from '#src/matches'
import { CleanSheetsCard, GoalsPerQuarterCard, SourceCredit } from '#src/MatchViews'
import { matchPenaltiesOf } from '#src/penalties'
import { PenaltiesCard } from '#src/PenaltiesCard'
import { goalsPath, loadSeasonPage, type SearchParams } from '#src/season-page'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { goalsKeyFigures } from '#src/statistics-key-figures'
import { readAllMatches, readSearchableMatches, themeSeasonMetadata } from '#src/theme-data'
import { goalsSince, ScorersLinkCard, sinceLine } from '#src/ThemeLinks'
import { NoMatchesYet, ThemeChoices, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Doelpunten of a season. */
export const goalsMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `Wanneer sc Heerenveen 1 in ${season} scoorde, hoe vaak we de nul hielden en de strafschoppen. Bron: ${source}.`,
    path: goalsPath,
    season,
    theme: 'Doelpunten',
  })

/**
 * Doelpunten of a season: `/wedstrijden/doelpunten` for the current season and
 * `/wedstrijden/doelpunten/2025-26` for another, which is what the two routes render. It is a
 * theme page (see ThemePage): the choices are the season and the competition, the key figures
 * count the goals, the wide column has Doelpunten per kwartier and Doelpunten in een wedstrijd
 * and the side column De nul gehouden, Strafschoppen and the card with the link "Wie
 * scoorden?". The line under the key figures counts all seasons and links to them (see
 * `sinceLine`). The figures and the cards count all the matches, or those of one choice of
 * competition; a choice without a match in the season counts them all. The list of De nul
 * gehouden grows with `?nul=`, on this address. A season that is over has its cards put the
 * season on the image.
 *
 * A season without a played match has a sentence in place of the figures and the cards. A
 * season that we have no matches of and a value of `?competitie=` that is not known, or given
 * twice, are the page "niet gevonden".
 */
export async function GoalsPage({ searchParams, season }: { searchParams: Promise<SearchParams>; season: string }) {
  const { competitie, nul } = await searchParams
  const chosen = parseCompetition(competitie)
  const loaded = await loadSeasonPage(season, goalsPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  const now = new Date()
  const address = seasonAddress(goalsPath, season, seasonOf(now))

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
            path={goalsPath}
            season={season}
            seasons={seasons}
          />
        }
        notice={
          <NoMatchesYet competition={chosen} path={goalsPath} season={season} seasons={seasons} theme="Doelpunten" />
        }
        theme="Doelpunten"
      />
    )
  }

  const competition = choiceFor(data.matches, chosen)
  // The cards of a season that is over say which one on their image.
  const imageSeason = season === seasonOf(now) ? undefined : season
  const [searchable, allMatches] = await Promise.all([readSearchableMatches(goalsPath), readAllMatches(goalsPath)])
  const search = matchLinksOf(searchable, { competition, season })

  return (
    <ThemePage
      choices={
        <ThemeChoices
          competition={competition}
          matches={data.matches}
          path={goalsPath}
          season={season}
          seasons={seasons}
        />
      }
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={goalsKeyFigures(
        homeAwayOf(data.matches, competition).total,
        cleanSheetsOf(data.matches, competition).matches.length,
        competition,
        data.matches.map((match) => match.competition),
      )}
      line={sinceLine({
        competition,
        fact: goalsSince(allMatches, competition),
        path: goalsPath,
        since: seasons.at(-1) ?? season,
      })}
      main={{
        cards: (
          <>
            <GoalsPerQuarterCard
              beside
              competition={competition}
              matches={data.matches}
              season={imageSeason}
              surface="default"
            />
            <GoalsInAMatchCard competition={competition} matches={data.matches} season={imageSeason} />
          </>
        ),
        label: 'De doelpunten per kwartier en per wedstrijd',
      }}
      side={{
        cards: (
          <>
            <CleanSheetsCard
              competition={competition}
              count={parseCleanSheetCount(nul)}
              matches={data.matches}
              now={now}
              path={address}
              search={search}
              season={imageSeason}
            />
            <PenaltiesCard {...matchPenaltiesOf(data.matches, competition)} />
            <ScorersLinkCard competition={competition} now={now} season={season} />
          </>
        ),
        label: 'De nul, de strafschoppen en de doelpuntenmakers',
      }}
      theme="Doelpunten"
    />
  )
}
