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
import { type AllMatch, choiceFor, getCoachResultData, getLeagueTotals, homeAwayOf, winStreaksOf } from '#src/matches'
import {
  coachResultsCard,
  competitionTallyCard,
  milestonesCard,
  seasonBySeasonCard,
  seasonsCard,
  winStreaksCard,
} from '#src/matchShortcuts'
import { milestonesOf } from '#src/milestones'
import { MilestonesCard } from '#src/MilestonesCard'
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
import { getMatchPages } from '#src/report-data'
import { historyPath, type SearchParams } from '#src/season-page'
import { PlaceBySeasonCard, SeasonsCard } from '#src/SeasonBySeasonCard'
import { seasonTalliesOf, unknownResultsOf } from '#src/seasonTally'
import { ServerError } from '#src/ServerError'
import { historyKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readFinalPlaces, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { RecordsLinkCard } from '#src/ThemeLinks'
import { ThemeNotice, ThemePage } from '#src/ThemePage'
import { WinStreaksCard } from '#src/WinStreaksCard'

/** The title, description and canonical address of Historie. */
export const historyMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(historyPath, 'Historie sinds 1990/91')

/**
 * Historie, `/wedstrijden/historie`: every season since 1990/91 side by side. It is a theme
 * page (see ThemePage) of all seasons, with the switch between the competitions as its one
 * choice and no season picker. The chart of our place, the card Seizoen voor seizoen, is across
 * the page, sliced by the periods of the head coaches (#1825); under it are two columns as wide
 * as each other. On the left are the table De seizoenen and under it Per competitie (#1938)
 * and Zegereeksen (#2013), and on the right Resultaten per hoofdtrainer, Mijlpalen (#1824), the
 * card "Eredivisie sinds 1990/91" (#2044, #2062) and the card with the link "Records" (#2016).
 * Everything follows the choice, except our place, which is that in the league of the season,
 * and Mijlpalen and the card of the Eredivisie, which count the Eredivisie alone.
 * A value of `?competitie=` that is not known, or given twice, is the page "niet gevonden".
 * Without a played match there is a sentence in place of the figures and the cards.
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
  const [places, coaches, coachResults, milestones, allTime, winStreaks, searchable] = await Promise.all([
    readFinalPlaces(historyPath),
    readCoaches(),
    readCoachResults(competition),
    readMilestones(matches),
    readAllTimeCard(),
    readWinStreaks(matches, competition, since),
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
    pageCard(winStreaksCard.id, winStreaksCard.name, winStreaks),
  )
  const side = pageCards(
    pageCard(coachResultsCard.id, 'Hoofdtrainers', coachResults),
    pageCard(milestonesCard.id, milestonesCard.name, milestones),
    pageCard('eredivisie-sinds-1990-91', 'Eredivisie', allTime),
    pageCard('records', 'Records', RecordsLinkCard({ competition })),
  )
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
        // Per competitie and Zegereeksen stand under De seizoenen (#2016), so the two columns
        // are about as long as each other.
        cards: cardNodes(main),
        label: columnLabelOf([
          'de seizoenen',
          ...(competitionCard === undefined || competitionCard === null ? [] : ['de competities']),
          ...(winStreaks === undefined || winStreaks === null ? [] : ['de zegereeksen']),
        ]),
      }}
      side={{
        cards: cardNodes(side),
        label: columnLabelOf([
          ...(coachResults === undefined || coachResults === null ? [] : ['de hoofdtrainers']),
          ...(milestones === undefined || milestones === null ? [] : ['de mijlpalen']),
          ...(allTime === undefined ? [] : ['de Eredivisie sinds 1990/91']),
          'de records',
        ]),
      }}
      theme="Historie"
    />
  )

  return { cards: [...full, ...main, ...side], page }
})

/**
 * The name of a column for a screen reader, from the cards it has: "De seizoenen en de
 * zegereeksen", "De hoofdtrainers, de mijlpalen en de records".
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
    console.error(`Could not read the final standings for the card to ${allTimePath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The head coaches with their periods, for the slices of the chart in the card Seizoen voor
 * seizoen. They come from the table with the staff, so a coach without a match in our data is
 * here too. When they can't be read the chart is the line alone and the error is logged: the
 * rest of the page doesn't need them.
 */
async function readCoaches() {
  try {
    return (await getCoachResultData()).coaches
  } catch (error) {
    console.error(`Could not read the head coaches for the chart of ${historyPath}: ${reasonOf(error)}`)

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
    console.error(`Could not read the results per head coach for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The card "Mijlpalen", or undefined when no milestone is reached or the standings could not be
 * read (the error is logged): the rest of the page doesn't need it. It doesn't follow the
 * choice of the page: only the Eredivisie counts.
 */
async function readMilestones(matches: readonly AllMatch[]) {
  try {
    const { firstDivision, totals } = await getLeagueTotals()
    const { next, rows } = milestonesOf(totals, matches)
    const since = totals.map(({ season }) => season).toSorted()[0]

    if (since === undefined || rows.length === 0) {
      return undefined
    }

    return MilestonesCard({
      firstDivision,
      matches,
      matchPages: await getMatchPages(rows.flatMap(({ match }) => match ?? [])),
      next,
      now: new Date(),
      rows,
      since,
    })
  } catch (error) {
    console.error(`Could not read the milestones for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The card "Zegereeksen", which follows the choice, or undefined without two wins in a row of
 * the choice. Only the pages of the matches of its series are asked for. When they can't be
 * read the card is left out and the error is logged: the rest of the page doesn't need it.
 */
async function readWinStreaks(matches: readonly AllMatch[], competition: CompetitionChoice, since: string) {
  const streaks = winStreaksOf(matches, competition)

  if (streaks.length === 0) {
    return undefined
  }

  try {
    return WinStreaksCard({
      choice: competition,
      matches,
      matchPages: await getMatchPages(streaks.flatMap((streak) => streak.matches)),
      now: new Date(),
      since,
      streaks,
    })
  } catch (error) {
    console.error(`Could not read the series of wins for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}
