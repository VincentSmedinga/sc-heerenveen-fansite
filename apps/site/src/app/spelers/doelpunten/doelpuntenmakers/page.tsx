import type { Metadata } from 'next'

import { Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { allTimeScorersOf } from '#src/all-time-players'
import { allScorersCaption, AllScorersDataLine } from '#src/AllTimePlayersCards'
import { competitionWords, parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
} from '#src/matches'
import { scorersCard } from '#src/matchShortcuts'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { playerGoalsOf } from '#src/player-goals'
import { allScorersPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Alle doelpuntenmakers sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadScorers = cache(async () => {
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
    console.error(`Could not read the matches for ${allScorersPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Alle doelpuntenmakers sinds 1990/91, `/spelers/doelpunten/doelpuntenmakers` (#2056): every
 * goal scorer of all seasons in one table, a row per player, with the years each was with the
 * club. It counts what the card Doelpuntenmakers of all seasons counts, which leads here. A
 * value of `?competitie=` that is not known, or given twice, is the page "niet gevonden". It
 * works without JavaScript.
 */
export default async function AllScorersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadScorers()

  if (loaded === undefined) {
    return <ServerError retryHref={allScorersPath} />
  }

  const { edited, matches, pages, personSeasons, seasons, source } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allScorersPath,
    back: { anchor: scorersCard.id, label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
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

  const { all, since, total } = allTimeScorersOf(matches, competition, personSeasons)
  const words = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  const line =
    total === 1
      ? `1 speler scoorde voor ons, in ${words}. Met de jaren bij de club.`
      : `${formatNumber(total)} spelers scoorden voor ons, in ${words}. Met hun jaren bij de club.`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={total === 0 ? undefined : line}
    >
      {total === 0 ? (
        <Text>We hebben nog geen doelpuntenmakers.</Text>
      ) : (
        <>
          <TopScorersTable caption={allScorersCaption(since, competition, matches)} rows={all} showYears />
          <AllScorersDataLine competition={competition} matches={matches} />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadScorers()) === undefined ? errorMetadata() : pageMetadata(allScorersPath, title)
}
