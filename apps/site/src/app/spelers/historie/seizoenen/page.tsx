import type { Metadata } from 'next'

import { tableColumns, Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { cache } from 'react'

import { squadSeasonsOf } from '#src/all-time-players'
import { SquadSeasonsNote } from '#src/AllTimePlayersCards'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import {
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonSeasonSources,
  getSquadPeople,
} from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { allSquadSeasonsPath, playerHistoryPath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. The queries cache the data
// themselves.
export const dynamic = 'force-dynamic'

const title = 'Meeste seizoenen in de selectie sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadSquadSeasons = cache(async () => {
  try {
    const [personSeasons, squadRows, squadPeople, seasons, pages, squadPages, edited, source] = await Promise.all([
      getPersonSeasons(),
      getPersonSeasonSources(),
      getSquadPeople(),
      getMatchSeasons(),
      getSourcePages(),
      getSquadSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, pages, personSeasons, seasons, source, squadPages, squadPeople, squadRows }
  } catch (error) {
    console.error(`Could not read the players for ${allSquadSeasonsPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Meeste seizoenen in de selectie, `/spelers/historie/seizoenen` (#2646): every player by the
 * number of seasons he was in the squad, counted as the card of that name on Historie, which
 * leads here. Like Historie it has no choice of competition and does not read `?competitie=`.
 * It works without JavaScript.
 */
export default async function AllSquadSeasonsPage() {
  const loaded = await loadSquadSeasons()

  if (loaded === undefined) {
    return <ServerError retryHref={allSquadSeasonsPath} />
  }

  const { edited, pages, personSeasons, seasons, source, squadPages, squadPeople, squadRows } = loaded
  const { all, total } = squadSeasonsOf(personSeasons, squadPeople)
  const line =
    total === 1
      ? '1 speler stond in de selectie.'
      : `${formatNumber(total)} spelers, wie de meeste seizoenen had bovenaan.`

  return (
    <ListPage
      address={allSquadSeasonsPath}
      back={{ anchor: 'meeste-seizoenen-in-de-selectie', label: 'Historie', path: playerHistoryPath }}
      credit={
        <OpponentsCredit
          edited={edited}
          pages={pages}
          seasons={seasons}
          source={source}
          squad={{ pages: squadPages, seasons: squadPages.map((page) => page.season) }}
          wikidata={squadRows.some((row) => row.source === 'wikidata')}
        />
      }
      line={total === 0 ? undefined : line}
      title={title}
    >
      {total === 0 ? (
        <Text>We hebben nog geen spelers.</Text>
      ) : (
        <>
          <TopScorersTable
            caption="Alle spelers die in de selectie van sc Heerenveen stonden, met het aantal seizoenen en de jaren bij de club"
            figure={tableColumns.seasons}
            rows={all}
            showYears
          />
          <SquadSeasonsNote />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadSquadSeasons()) === undefined ? errorMetadata() : pageMetadata(allSquadSeasonsPath, title)
}
