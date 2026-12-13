import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { notFound } from 'next/navigation'

import { allTimePath } from '#src/alltime-eredivisie'
import { getAllTimeEredivisie } from '#src/alltime-eredivisie-data'
import { coachResultsOf, firstSeasonOf } from '#src/coachResults'
import { CoachResultsCard } from '#src/CoachResultsCard'
import { type CompetitionChoice, parseCompetition } from '#src/competition'
import { CompetitionSwitch } from '#src/CompetitionSwitch'
import { competitionTalliesOf } from '#src/competitionTally'
import { CompetitionTallyCard } from '#src/CompetitionTallyCard'
import { reasonOf } from '#src/errors'
import { matchLink } from '#src/match-links'
import { listOf } from '#src/match-search'
import { sourceOf } from '#src/match-sources'
import {
  type AllMatch,
  choiceFor,
  getCoachResultData,
  getFinalPlaces,
  getLeagueTotals,
  homeAwayOf,
  winStreaksOf,
} from '#src/matches'
import { milestonesOf } from '#src/milestones'
import { MilestonesCard } from '#src/MilestonesCard'
import { OpponentsCredit } from '#src/OpponentViews'
import { getMatchPages } from '#src/report-data'
import { historyPath, type SearchParams } from '#src/season-page'
import { PlaceBySeasonCard, SeasonsCard } from '#src/SeasonBySeasonCard'
import { seasonTalliesOf } from '#src/seasonTally'
import { ServerError } from '#src/ServerError'
import { historyKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { AllTimeEredivisieLinkCard, RecordsLinkCard } from '#src/ThemeLinks'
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
 * card with the link "Eredivisie sinds 1990/91" (#2044) and the card with the link "Records"
 * (#2016). Everything follows the choice, except our place, which is that in the league of the
 * season, and Mijlpalen and the card of the Eredivisie, which count the Eredivisie alone.
 * A value of `?competitie=` that is not known, or given twice, is the page "niet gevonden".
 * Without a played match there is a sentence in place of the figures and the cards.
 */
export async function HistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(historyPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={historyPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <CompetitionSwitch address={historyPath} competition={competition} matches={matches} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return (
      <ThemePage choices={choices} notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>} theme="Historie" />
    )
  }

  const tallies = seasonTalliesOf(matches, competition)
  const competitions = matches.map((match) => match.competition)
  const since = seasons.at(-1) ?? '1990/91'
  const perCompetition = competitionTalliesOf(matches, competition)
  const [places, coaches, coachResults, milestones, allTime, winStreaks, searchable] = await Promise.all([
    readFinalPlaces(),
    readCoaches(),
    readCoachResults(competition),
    readMilestones(matches),
    readAllTimeCard(),
    readWinStreaks(matches, competition, since),
    perCompetition.length === 0 ? [] : readSearchableMatches(historyPath),
  ])
  // Every match of the choice is in a kind of competition, so the card is there with a match.
  const competitionCard =
    perCompetition.length === 0 ? undefined : (
      <CompetitionTallyCard
        choice={competition}
        competitions={competitions}
        matchLink={(value) => matchLink(searchable, { competition: 'all' }, { competitions: [value] })}
        since={since}
        tallies={perCompetition}
      />
    )

  return (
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
      full={<PlaceBySeasonCard coaches={coaches} now={new Date()} places={places} />}
      main={{
        // Per competitie and Zegereeksen stand under De seizoenen (#2016), so the two columns
        // are about as long as each other.
        cards: (
          <>
            <SeasonsCard
              choice={competition}
              competitions={competitions}
              current={seasonOf(new Date())}
              leagueTallies={seasonTalliesOf(matches, 'league')}
              places={places}
              seasons={seasons}
              tallies={tallies}
            />
            {competitionCard}
            {winStreaks}
          </>
        ),
        label: columnLabelOf([
          'de seizoenen',
          ...(competitionCard === undefined ? [] : ['de competities']),
          ...(winStreaks === undefined ? [] : ['de zegereeksen']),
        ]),
      }}
      side={{
        cards: (
          <>
            {coachResults}
            {milestones}
            {allTime}
            <RecordsLinkCard competition={competition} />
          </>
        ),
        label: columnLabelOf([
          ...(coachResults === undefined ? [] : ['de hoofdtrainers']),
          ...(milestones === undefined ? [] : ['de mijlpalen']),
          ...(allTime === undefined ? [] : ['de Eredivisie sinds 1990/91']),
          'de records',
        ]),
      }}
      theme="Historie"
    />
  )
}

/**
 * The name of a column for a screen reader, from the cards it has: "De seizoenen en de
 * zegereeksen", "De hoofdtrainers, de mijlpalen en de records".
 */
function columnLabelOf(cards: readonly string[]) {
  const words = listOf(cards)

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
}

/**
 * The card with the link to the page "Eredivisie sinds 1990/91", or undefined without our row
 * in the added-up standings, or when those could not be read (the error is logged): the rest of
 * the page doesn't need it. It doesn't follow the choice of the page: only the Eredivisie
 * counts.
 */
async function readAllTimeCard() {
  try {
    const { clubs } = await getAllTimeEredivisie()
    const ours = clubs.find((club) => club.ours)

    return ours === undefined ? undefined : (
      <AllTimeEredivisieLinkCard clubs={clubs.length} place={ours.place} points={ours.points} />
    )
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

    return since === undefined || results.length === 0 ? undefined : (
      <CoachResultsCard
        choice={competition}
        competitions={matchDays.map((match) => match.competition)}
        results={results}
        since={since}
        surface="default"
      />
    )
  } catch (error) {
    console.error(`Could not read the results per head coach for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Our place in every season. It is no more than a column and a chart: when it can't be read,
 * the page is shown without the places and the error is logged.
 */
async function readFinalPlaces() {
  try {
    return await getFinalPlaces()
  } catch (error) {
    console.error(`Could not read our place in the seasons for ${historyPath}: ${reasonOf(error)}`)

    return []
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

    return (
      <MilestonesCard
        firstDivision={firstDivision}
        matches={matches}
        matchPages={await getMatchPages(rows.flatMap(({ match }) => match ?? []))}
        next={next}
        now={new Date()}
        rows={rows}
        since={since}
      />
    )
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
    return (
      <WinStreaksCard
        choice={competition}
        matches={matches}
        matchPages={await getMatchPages(streaks.flatMap((streak) => streak.matches))}
        now={new Date()}
        since={since}
        streaks={streaks}
      />
    )
  } catch (error) {
    console.error(`Could not read the series of wins for ${historyPath}: ${reasonOf(error)}`)

    return undefined
  }
}
