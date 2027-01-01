import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { cache } from 'react'

import { allTimePath } from '#src/alltime-eredivisie'
import { getAllTimeEredivisie } from '#src/alltime-eredivisie-data'
import { AllTimeEredivisieCard } from '#src/AllTimeEredivisieCard'
import { coachResultsOf, firstSeasonOf } from '#src/coachResults'
import { CoachResultsCard } from '#src/CoachResultsCard'
import { type CompetitionChoice, competitionParam, parseCompetition } from '#src/competition'
import { CompetitionSwitch } from '#src/CompetitionSwitch'
import { competitionTalliesOf } from '#src/competitionTally'
import { CompetitionTallyCard } from '#src/CompetitionTallyCard'
import { reasonOf } from '#src/errors'
import { matchLink } from '#src/match-links'
import { listOf } from '#src/match-search'
import { sourceOf } from '#src/match-sources'
import { choiceFor, getCoachResultData, homeAwayOf } from '#src/matches'
import { coachResultsCard, competitionTallyCard, seasonBySeasonCard, seasonsCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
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
import { historyPath, type SearchParams } from '#src/season-page'
import { PlaceBySeasonCard, SeasonsCard } from '#src/SeasonBySeasonCard'
import { seasonTalliesOf, unknownResultsOf } from '#src/seasonTally'
import { ServerError } from '#src/ServerError'
import { historyKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readFinalPlaces, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Historie. */
export const historyMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(historyPath, 'Historie sinds 1990/91')

/**
 * Historie, `/wedstrijden/historie`: every season since 1990/91 side by side. It is a theme
 * page (see ThemePage) of all seasons, with the switch between the competitions as its one
 * choice and no season picker. The chart of our place, the card Onze plek per seizoen, is
 * across the page, sliced by the periods of the head coaches (#1825); under it are two columns
 * as wide as each other. On the left are the table Seizoenen in cijfers, under it Per
 * competitie (#1938) and the card "Eredivisie sinds 1990/91" (#2044, #2062), and on the right
 * Resultaten per hoofdtrainer (#2721). Everything follows the choice, except our place,
 * which is that in the league of the season, and the card of the Eredivisie, which counts the
 * Eredivisie alone. A value of `?competitie=` that is not known, or given twice, is the page
 * "niet gevonden". Without a played match there is a sentence in place of the figures and the
 * cards.
 */
export async function HistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readHistoryPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Historie (see `cardShortcuts`). */
export const historyShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readHistoryPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `HistoryPage`, read once per request. */
const readHistoryPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadAllSeasons(historyPath)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={historyPath} />)
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <CompetitionSwitch address={historyPath} competition={competition} matches={matches} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Historie"
      />,
    )
  }

  const tallies = seasonTalliesOf(matches, competition)
  const competitions = matches.map((match) => match.competition)
  const since = seasons.at(-1) ?? '1990/91'
  const perCompetition = competitionTalliesOf(matches, competition)
  const [places, coaches, coachResults, allTime, searchable] = await Promise.all([
    readFinalPlaces(historyPath),
    readCoaches(),
    readCoachResults(competition),
    readAllTimeCard(),
    perCompetition.length === 0 ? [] : readSearchableMatches(historyPath),
  ])
  // Every match of the choice is in a kind of competition, so the card is there with a match.
  const competitionCard =
    perCompetition.length === 0
      ? undefined
      : CompetitionTallyCard({
          choice: competition,
          competitions,
          matchLink: (value) => matchLink(searchable, { competition: 'all' }, { competitions: [value] }),
          since,
          tallies: perCompetition,
        })
  const full = pageCards(
    pageCard(
      seasonBySeasonCard.id,
      seasonBySeasonCard.name,
      PlaceBySeasonCard({ choice: competition, coaches, now: new Date(), places }),
    ),
  )
  const main = pageCards(
    pageCard(
      seasonsCard.id,
      seasonsCard.name,
      SeasonsCard({
        choice: competition,
        competitions,
        current: seasonOf(new Date()),
        leagueTallies: seasonTalliesOf(matches, 'league'),
        places,
        seasons,
        tallies,
        unknownResults: unknownResultsOf(matches, competition),
      }),
    ),
    pageCard(competitionTallyCard.id, competitionTallyCard.name, competitionCard),
    // On the left at every choice, so the columns are about as long as each other (#2721).
    pageCard('eredivisie-sinds-1990-91', 'Eredivisie', allTime),
  )
  const side = pageCards(pageCard(coachResultsCard.id, 'Hoofdtrainers', coachResults))
  const page = (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={historyKeyFigures(
        tallies.size,
        homeAwayOf(matches, competition).total,
        competition,
        since,
        competitions,
      )}
      full={cardNodes(full)}
      main={{
        cards: cardNodes(main),
        label: columnLabelOf([
          'de seizoenen',
          ...(competitionCard === undefined || competitionCard === null ? [] : ['de competities']),
          ...(allTime === undefined ? [] : ['de Eredivisie sinds 1990/91']),
        ]),
      }}
      side={
        side.length === 0
          ? undefined
          : {
              cards: cardNodes(side),
              label: columnLabelOf(['de hoofdtrainers']),
            }
      }
      theme="Historie"
    />
  )

  return { cards: [...full, ...main, ...side], page }
})

/**
 * The name of a column for a screen reader, from the cards it has: "De hoofdtrainers",
 * "De seizoenen, de competities en de Eredivisie sinds 1990/91".
 */
function columnLabelOf(cards: readonly string[]) {
  const words = listOf(cards)

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
}

/**
 * The card "Eredivisie sinds 1990/91", or undefined without our row in the added-up standings,
 * or when those could not be read (the error is logged): the rest of the page doesn't need it.
 * It doesn't follow the choice of the page: only the Eredivisie counts.
 */
async function readAllTimeCard() {
  try {
    const { clubs, seasons } = await getAllTimeEredivisie()
    const last = seasons.at(-1)

    return last === undefined || !clubs.some((club) => club.ours) ? undefined : AllTimeEredivisieCard({ clubs, last })
  } catch (error) {
    logFailedPart(`Could not read the final standings for the card to ${allTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The head coaches with their periods, for the slices of the chart in the card Onze plek per
 * seizoen. They come from the table with the staff, so a coach without a match in our data is
 * here too. When they can't be read the chart is the line alone and the error is logged: the
 * rest of the page doesn't need them.
 */
async function readCoaches() {
  try {
    return (await getCoachResultData()).coaches
  } catch (error) {
    logFailedPart(`Could not read the head coaches for the chart of ${historyPath}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * The card "Resultaten per hoofdtrainer", or undefined when no coach has a played match of the
 * choice, or when the head coaches or the matches of all seasons could not be read (the error
 * is logged): the rest of the page doesn't need it.
 */
async function readCoachResults(competition: CompetitionChoice) {
  try {
    const { coaches, matchDays } = await getCoachResultData()
    const since = firstSeasonOf(matchDays)
    const results = coachResultsOf(coaches, matchDays, competition)

    return since === undefined || results.length === 0
      ? undefined
      : CoachResultsCard({
          choice: competition,
          competitions: matchDays.map((match) => match.competition),
          results,
          since,
          surface: 'default',
        })
  } catch (error) {
    logFailedPart(`Could not read the results per head coach for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}
