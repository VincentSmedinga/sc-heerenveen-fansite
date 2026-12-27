import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { goalsByCountryOf } from '#src/goal-groups'
import { CountryGoals } from '#src/GoalGroupsCards'
import { ListPage } from '#src/ListPage'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonTraits,
  scorersCoverage,
} from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { playerGoalsOf } from '#src/player-goals'
import { allGoalCountriesPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Doelpunten per land sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadCountries = cache(async () => {
  try {
    const [matches, traits, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getPersonTraits(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, matches, pages, seasons, source, traits }
  } catch (error) {
    console.error(`Could not read the matches for ${allGoalCountriesPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Doelpunten per land sinds 1990/91, `/spelers/doelpunten/landen` (#2646): the goals of every
 * country, as the card Doelpunten per land of all seasons counts them, which leads here with
 * its first five. A value of `?competitie=` that is not known, or given twice, is the page
 * "niet gevonden". It works without JavaScript.
 */
export default async function AllGoalCountriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadCountries()

  if (loaded === undefined) {
    return <ServerError retryHref={allGoalCountriesPath} />
  }

  const { edited, matches, pages, seasons, source, traits } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allGoalCountriesPath,
    back: { anchor: 'doelpunten-per-land', label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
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

  const groups = goalsByCountryOf(matches, competition, traits)
  const count = groups.groups.length
  const line = count === 1 ? '1 land.' : `${formatNumber(count)} landen, de meeste doelpunten bovenaan.`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={count === 0 ? undefined : line}
    >
      <CountryGoals
        competition={competition}
        competitions={matches.map((match) => match.competition)}
        coverage={scorersCoverage(matches, competition)}
        groups={groups}
      />
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadCountries()) === undefined ? errorMetadata() : pageMetadata(allGoalCountriesPath, title)
}
