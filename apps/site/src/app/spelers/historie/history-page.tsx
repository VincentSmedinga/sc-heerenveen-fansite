import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Text } from '@fansite/design-system'
import { cache } from 'react'

import { clubTopScorersOf, playerHistoryOf, squadSeasonsOf } from '#src/all-time-players'
import { ClubTopScorersCard, SquadSeasonsCard } from '#src/AllTimePlayersCards'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonBirthDates,
  getPersonSeasons,
  getPersonSeasonSources,
  getPersonTraits,
  getSquadCompleteness,
  getSquadPeople,
} from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { originBySeasonOf } from '#src/origin-by-season'
import { OriginBySeasonCard } from '#src/OriginBySeasonCard'
import { playerGoalsPath, playerHistoryPath, playersPath } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { squadAgeOf } from '#src/squad-age'
import { SquadAgeCard } from '#src/SquadAgeCard'
import { playerHistoryKeyFigures } from '#src/statistics-key-figures'
import { ThemeNotice, ThemePage } from '#src/ThemePage'
import { withBranch } from '#src/title'

/**
 * What the page reads, or that it went wrong. A page that throws gets an empty page with a 500
 * from Next.js, so the page catches the error and shows the error page itself, in the HTML.
 * Every match of every season with its goals is one reading, kept for an hour
 * (`getAllTimeMatches`), and `cache` makes the page and its metadata share it per request.
 */
const load = cache(async () => {
  try {
    const [
      matches,
      personSeasons,
      squadRows,
      squadPeople,
      traits,
      completeness,
      births,
      seasons,
      pages,
      squadPages,
      edited,
      source,
    ] = await Promise.all([
      getAllTimeMatches(),
      getPersonSeasons(),
      getPersonSeasonSources(),
      getSquadPeople(),
      getPersonTraits(),
      getSquadCompleteness(),
      getPersonBirthDates(),
      getMatchSeasons(),
      getSourcePages(),
      getSquadSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return {
      births,
      completeness,
      edited,
      kind: 'found',
      matches,
      pages,
      personSeasons,
      seasons,
      source,
      squadPages,
      squadPeople,
      squadRows,
      traits,
    } as const
  } catch (error) {
    console.error(`Could not read the players for ${playerHistoryPath}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

/** The title, description and canonical address of Historie of the players. */
export async function playerHistoryMetadata(): Promise<Metadata> {
  const loaded = await load()

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  return loaded.kind === 'error'
    ? { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
    : pageMetadata(playerHistoryPath, 'Historie sinds 1990/91')
}

/**
 * Historie of the players, `/spelers/historie`: the third theme page of Spelers, for what is
 * told over all seasons. It has no choice at all: no season picker and no switch, and it does
 * not read `?competitie=`. Everything on it counts every season and every competition. The key
 * figures are the players with a row in a squad, the seasons with a squad, the countries they
 * come from and the most seasons one player was in a squad. Across the page, above the columns,
 * is Herkomst door de jaren (#1896), white. The first column has Clubtopscorer per seizoen,
 * white, and the second has Leeftijd van de selectie (#1897), white, above Meeste seizoenen in
 * de selectie, soft, in two columns as wide as each other. A card without data is left out:
 * without a club top scorer, Meeste seizoenen moves to the first column. Without a player the
 * page has a sentence in place of the figures and the cards.
 */
export async function PlayerHistoryPage() {
  const loaded = await load()

  if (loaded.kind === 'error') {
    return <ServerError retryHref={playerHistoryPath} />
  }

  const {
    births,
    completeness,
    edited,
    matches,
    pages,
    personSeasons,
    seasons,
    source,
    squadPages,
    squadPeople,
    squadRows,
    traits,
  } = loaded
  const history = playerHistoryOf(personSeasons, traits)

  if (history.players === 0 || history.since === undefined) {
    return <ThemePage notice={<ThemeNotice>We hebben nog geen spelers.</ThemeNotice>} theme="Historie" />
  }

  const clubTopScorers = clubTopScorersOf(matches, 'all')
  const squadSeasons = squadSeasonsOf(personSeasons, squadPeople)
  const cards = [
    clubTopScorers.length > 0 && (
      <ClubTopScorersCard
        competition="all"
        current={seasonOf(new Date())}
        key="clubtopscorer-per-seizoen"
        matches={matches}
        path={playerGoalsPath}
        seasons={clubTopScorers}
      />
    ),
    (squadSeasons.rows.length > 0 || squadSeasons.left.count > 0) && (
      <SquadSeasonsCard key="meeste-seizoenen-in-de-selectie" {...squadSeasons} />
    ),
  ].filter((card) => card !== false)
  const [first, second] = cards
  // A player is in a squad, so the card Leeftijd van de selectie is always there.
  const squadSeasonHref = subjectSeasonHref({ current: seasonOf(new Date()), path: playersPath, seasons })
  const age = (
    <SquadAgeCard
      age={squadAgeOf(squadRows, births, completeness)}
      key="leeftijd-van-de-selectie"
      seasonHref={squadSeasonHref}
    />
  )

  return (
    <ThemePage
      columns="equal"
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
      figures={playerHistoryKeyFigures({ ...history, since: history.since })}
      full={
        <OriginBySeasonCard origin={originBySeasonOf(squadRows, traits, completeness)} seasonHref={squadSeasonHref} />
      }
      main={{
        cards: first ?? <Text>We hebben nog geen cijfers over de spelers van vroeger. Kijk straks nog eens.</Text>,
        label:
          clubTopScorers.length > 0
            ? 'De clubtopscorer van de laatste seizoenen'
            : 'De spelers met de meeste seizoenen',
      }}
      side={{
        cards: [age, second],
        label:
          second === undefined
            ? 'De leeftijd van de selectie'
            : 'De leeftijd van de selectie en de spelers met de meeste seizoenen',
      }}
      theme="Historie"
    />
  )
}
