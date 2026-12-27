import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { cache } from 'react'

import { type CompetitionChoice, competitionParam, parseCompetition } from '#src/competition'
import { goalsByLineOf } from '#src/goal-groups'
import { GoalsPerLineCard } from '#src/GoalGroupsCards'
import { GoalsInAMatchCard } from '#src/GoalsInAMatchCard'
import { sourceOf } from '#src/match-sources'
import { choiceFor, cleanSheetsOf, homeAwayOf, scorersCoverage } from '#src/matches'
import { penaltiesCard } from '#src/matchShortcuts'
import { CleanSheetsCard, GoalsPerQuarterCard, SourceCredit } from '#src/MatchViews'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { matchPenaltiesOf } from '#src/penalties'
import { PenaltiesCard } from '#src/PenaltiesCard'
import { goalsPath, loadSeasonPage, type SearchParams } from '#src/season-page'
import { readReportAddresses } from '#src/season-report-addresses'
import { seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { goalsKeyFigures } from '#src/statistics-key-figures'
import { readAllMatches, readPersonTraits, themeSeasonMetadata } from '#src/theme-data'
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
 * count the goals, the wide column has Doelpunten per kwartier, Doelpunten in een wedstrijd and
 * Per linie, and the side column De nul gehouden, Strafschoppen and the card with the link "Wie
 * scoorden?". The line under the key figures counts all seasons and links to them (see
 * `sinceLine`). The figures and the cards count all the matches, or those of one choice of
 * competition; a choice without a match in the season counts them all. The lines of De nul
 * gehouden link to the pages of their matches. A season that is over has its cards put the
 * season on the image.
 *
 * A season without a played match has a sentence in place of the figures and the cards. A
 * season that we have no matches of and a value of `?competitie=` that is not known, or given
 * twice, are the page "niet gevonden".
 */
export async function GoalsPage({ searchParams, season }: { searchParams: Promise<SearchParams>; season: string }) {
  return contentPage(await readGoalsPage(season, parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Doelpunten of a season (see `cardShortcuts`). */
export const goalsShortcuts = (season: string, searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readGoalsPage(season, parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `GoalsPage`, read once per request. */
const readGoalsPage = cache(async (season: string, chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  const loaded = await loadSeasonPage(season, goalsPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    return undefined
  }

  const now = new Date()
  const address = seasonAddress(goalsPath, season, seasonOf(now))

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={address} />)
  }

  const { data, seasons } = loaded

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return withoutCards(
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
      />,
    )
  }

  const competition = choiceFor(data.matches, chosen)
  // The cards of a season that is over say which one on their image.
  const imageSeason = season === seasonOf(now) ? undefined : season
  const [allMatches, reportAddresses, traits] = await Promise.all([
    readAllMatches(goalsPath),
    readReportAddresses(goalsPath, season),
    readPersonTraits(goalsPath),
  ])
  const main = pageCards(
    pageCard(
      'doelpunten-per-kwartier',
      'Per kwartier',
      GoalsPerQuarterCard({ competition, matches: data.matches, season: imageSeason }),
    ),
    pageCard(
      'doelpunten-in-een-wedstrijd',
      'Per wedstrijd',
      GoalsInAMatchCard({ competition, matches: data.matches, season: imageSeason }),
    ),
    pageCard(
      'per-linie',
      'Per linie',
      GoalsPerLineCard({
        competition,
        competitions: data.matches.map((match) => match.competition),
        coverage: scorersCoverage(data.matches, competition),
        groups: goalsByLineOf(data.matches, competition, traits),
        over: imageSeason,
        season,
      }),
    ),
  )
  const side = pageCards(
    pageCard(
      'de-nul-gehouden',
      'De nul gehouden',
      CleanSheetsCard({ competition, matches: data.matches, reportAddresses, season: imageSeason }),
    ),
    pageCard(penaltiesCard.id, penaltiesCard.name, PenaltiesCard(matchPenaltiesOf(data.matches, competition))),
    pageCard('wie-scoorden', 'Wie scoorden?', ScorersLinkCard({ competition, now, season })),
  )
  const page = (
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
      main={{ cards: cardNodes(main), label: 'De doelpunten per kwartier, per wedstrijd en per linie' }}
      side={{ cards: cardNodes(side), label: 'De nul, de strafschoppen en de doelpuntenmakers' }}
      theme="Doelpunten"
    />
  )

  return { cards: [...main, ...side], page }
})
