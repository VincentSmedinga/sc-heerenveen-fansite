import type { Metadata } from 'next'

import { Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { competitionWords, parseCompetition } from '#src/competition'
import { DataLine } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import { matchWinnerRowsOf, matchWinnersOf } from '#src/match-winners'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
} from '#src/matches'
import {
  decidedColumn,
  matchWinnerExplanation,
  matchWinnersSentences,
  noMatchWinnerSentence,
} from '#src/MatchWinnersCard'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { readReportHrefs } from '#src/player-goal-data'
import { playerGoalsOf } from '#src/player-goals'
import { allMatchWinnersPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Matchwinnaars sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadWinners = cache(async () => {
  try {
    const [matches, personSeasons, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getPersonSeasons(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, matches, pages, personSeasons, seasons, source }
  } catch (error) {
    console.error(`Could not read the matches for ${allMatchWinnersPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Matchwinnaars sinds 1990/91, `/spelers/doelpunten/matchwinnaars` (#2060): every player
 * who decided a win in any season, a row each with the years with the club, which opens to show
 * those wins (see `matchWinnersOf`). It counts what the card Matchwinnaars of all seasons
 * counts, which leads here. Every win is in the HTML of the server, and without JavaScript the
 * rows do not open. A value of `?competitie=` that is not known, or given twice, is the page
 * "niet gevonden".
 */
export default async function AllMatchWinnersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadWinners()

  if (loaded === undefined) {
    return <ServerError retryHref={allMatchWinnersPath} />
  }

  const { edited, matches, pages, personSeasons, seasons, source } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allMatchWinnersPath,
    back: { anchor: 'matchwinnaars', label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
    competition,
    matches,
    title,
  }

  if (playerGoalsOf(matches, 'all').played === 0) {
    return (
      <ListPage {...layout}>
        <Text>We hebben nog geen uitslagen.</Text>
      </ListPage>
    )
  }

  const winners = matchWinnersOf(matches, competition)
  const total = winners.all.length
  const reportHrefs = await readReportHrefs(allMatchWinnersPath, {}, [...winners.winsOf.values()].flat())
  const words = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  const since = matches.map((match) => match.season).sort()[0] ?? ''
  const players = total === 1 ? '1 speler deed dat.' : `${formatNumber(total)} spelers deden dat.`
  const line = total === 0 ? matchWinnerExplanation : `${matchWinnerExplanation} ${players}`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={line}
    >
      {total === 0 ? (
        <Text>{noMatchWinnerSentence(winners, { allSeasons: true })}</Text>
      ) : (
        <TopScorersTable
          caption={`De spelers die zeges van sc Heerenveen beslisten sinds ${since}, in ${words}, met de jaren bij de club`}
          figure={decidedColumn}
          rows={matchWinnerRowsOf(winners, personSeasons, reportHrefs)}
          showYears
        />
      )}
      <DataLine missing={matchWinnersSentences(winners)} />
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadWinners()) === undefined ? errorMetadata() : pageMetadata(allMatchWinnersPath, title)
}
