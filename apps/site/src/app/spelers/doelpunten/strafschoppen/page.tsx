import type { Metadata } from 'next'

import { tableColumns, Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { countRows, penaltiesOf } from '#src/all-time-players'
import { competitionWords, parseCompetition } from '#src/competition'
import { DataLine, missingData } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import { choiceFor, getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource } from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { playerGoalsOf } from '#src/player-goals'
import { hattricksAndPenaltiesCard, penaltiesSentence } from '#src/PlayerGoalsCards'
import { allPenaltyScorersPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Strafschoppen sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadPenalties = cache(async () => {
  try {
    const [matches, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, matches, pages, seasons, source }
  } catch (error) {
    console.error(`Could not read the matches for ${allPenaltyScorersPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Strafschoppen sinds 1990/91, `/spelers/doelpunten/strafschoppen` (#2646): every player who
 * scored a penalty for us, in the places of the card Hattricks en strafschoppen of all seasons,
 * which leads here, with its sentence on the share. A value of `?competitie=` that is not
 * known, or given twice, is the page "niet gevonden". It works without JavaScript.
 */
export default async function AllPenaltyScorersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadPenalties()

  if (loaded === undefined) {
    return <ServerError retryHref={allPenaltyScorersPath} />
  }

  const { edited, matches, pages, seasons, source } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allPenaltyScorersPath,
    back: { anchor: hattricksAndPenaltiesCard.id, label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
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

  const { all } = penaltiesOf(matches, competition)
  const goals = playerGoalsOf(matches, competition)
  const words = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  const since = matches.map((match) => match.season).sort()[0] ?? ''
  const line =
    all.length === 1
      ? '1 speler benutte een strafschop voor ons.'
      : `${formatNumber(all.length)} spelers benutten een strafschop voor ons.`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={all.length === 0 ? undefined : line}
    >
      {all.length === 0 ? (
        <Text>We kennen geen benutte strafschop in deze wedstrijden.</Text>
      ) : (
        <>
          <TopScorersTable
            caption={`Alle spelers die een strafschop benutten voor sc Heerenveen sinds ${since}, in ${words}`}
            figure={tableColumns.penalties}
            rows={countRows(all)}
          />
          <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
          <DataLine missing={[missingData(goals.known, goals.played, 'de doelpunten')]} />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadPenalties()) === undefined ? errorMetadata() : pageMetadata(allPenaltyScorersPath, title)
}
