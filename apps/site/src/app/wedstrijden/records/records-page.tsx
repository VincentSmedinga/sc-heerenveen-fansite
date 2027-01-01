import type { Metadata } from 'next'

import { CardLink } from '@fansite/design-system'
import { cache } from 'react'

import { AllSeasonsExtremesCard } from '#src/AllSeasonsCards'
import { type CompetitionChoice, competitionParam, competitionQuery, parseCompetition } from '#src/competition'
import { CompetitionSwitch } from '#src/CompetitionSwitch'
import { reasonOf } from '#src/errors'
import { leagueGapsOf } from '#src/league-gaps'
import { sourceOf } from '#src/match-sources'
import {
  type AllMatch,
  choiceFor,
  extremesOf,
  getLeagueTotals,
  homeAwayOf,
  recordsOf,
  winStreaksOf,
} from '#src/matches'
import { extremesCard, milestonesCard, recordStreaksCard } from '#src/matchShortcuts'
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
import { logFailedPart } from '#src/part-failure'
import { getMatchPages } from '#src/record-data'
import { RecordStreaksCard } from '#src/RecordStreaksCard'
import { playerRecordsPath, recordsPath, type SearchParams } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, readFinalPlaces, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Records. */
export const recordsMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(recordsPath, 'Records sinds 1990/91')

/**
 * Records, `/wedstrijden/records`: the biggest and the longest since 1990/91. It is a theme
 * page (see ThemePage) of all seasons, with the switch between the competitions as its one
 * choice, without a season picker, key figures or a line under the heading. The wide column has
 * Uitschieters and Reeksen, and the narrow one Mijlpalen, which counts the Eredivisie alone and
 * so does not follow the choice. A value of `?competitie=` that is not known, or given twice,
 * is the page "niet gevonden". Without a played match there is a sentence in place of the
 * cards.
 */
export async function RecordsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readRecordsPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Records (see `cardShortcuts`). */
export const recordsShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readRecordsPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `RecordsPage`, read once per request. */
const readRecordsPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadAllSeasons(recordsPath)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={recordsPath} />)
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <CompetitionSwitch address={recordsPath} competition={competition} matches={matches} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage choices={choices} notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>} theme="Records" />,
    )
  }

  const now = new Date()
  const since = seasons.at(-1) ?? '1990/91'
  // The matches of the card Uitschieters link to their pages, where there are any.
  const { biggestLoss, biggestWin, mostGoals } = extremesOf(matches, competition)
  const [places, extremePages, streaks, milestones] = await Promise.all([
    readFinalPlaces(recordsPath),
    getMatchPages([biggestWin, biggestLoss, mostGoals].filter((match) => match !== undefined)),
    readStreaks(matches, competition, since, now),
    readMilestones(matches),
  ])
  const main = pageCards(
    pageCard(
      extremesCard.id,
      extremesCard.name,
      AllSeasonsExtremesCard({
        competition,
        gaps: leagueGapsOf(places, matches, competition),
        matches,
        pages: extremePages,
        since,
      }),
    ),
    pageCard(recordStreaksCard.id, recordStreaksCard.name, streaks),
  )
  const side = pageCards(pageCard(milestonesCard.id, milestonesCard.name, milestones))
  const page = (
    <ThemePage
      choices={choices}
      credit={
        <>
          <CardLink href={`${playerRecordsPath}${competitionQuery(competition)}`}>Naar de records van spelers</CardLink>
          <OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />
        </>
      }
      main={{
        cards: cardNodes(main),
        label: streaks === undefined || streaks === null ? 'De uitschieters' : 'De uitschieters en de reeksen',
      }}
      side={
        milestones === undefined || milestones === null ? undefined : { cards: cardNodes(side), label: 'De mijlpalen' }
      }
      theme="Records"
    />
  )

  return { cards: [...main, ...side], page }
})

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
    logFailedPart(`Could not read the milestones for ${recordsPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The card "Reeksen", which follows the choice, or undefined without a series to show. Only the
 * pages of the matches of its series of wins are asked for. When they can't be read the card is
 * left out and the error is logged: the rest of the page doesn't need it.
 */
async function readStreaks(matches: readonly AllMatch[], competition: CompetitionChoice, since: string, now: Date) {
  const streaks = winStreaksOf(matches, competition)
  const { unbeaten, winless } = recordsOf(matches, competition)

  try {
    const matchPages = await getMatchPages(streaks.flatMap((streak) => streak.matches))

    return RecordStreaksCard({ choice: competition, matches, matchPages, now, since, streaks, unbeaten, winless })
  } catch (error) {
    logFailedPart(`Could not read the series for ${recordsPath}: ${reasonOf(error)}`)

    return undefined
  }
}
