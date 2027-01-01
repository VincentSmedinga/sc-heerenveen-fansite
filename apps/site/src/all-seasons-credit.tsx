import type { ReactNode } from 'react'

import { reasonOf } from './errors'
import { sourceOf } from './match-sources'
import { getMatchSources } from './matches'
import { getSourcePages, getSquadSourcePages } from './opponents'
import { OpponentsCredit } from './OpponentViews'
import { logFailedPart } from './part-failure'

// The credit of a page that shows data of several seasons and has no readings of its own for
// it:
// the lists of all players, the search pages and the pages of Fans (#2168).

/** The first season in which fans played a game: every match of the games is from then on. */
const firstGameSeason = '2026/27'

/** Which seasons a page shows: all, those of the games of Fans, or a list. */
export type CreditSeasons = 'all' | 'games' | readonly string[]

type SeasonsCreditOptions = {
  /** Seasons the page shows besides `seasons`, such as that of an old match with a story. */
  also?: readonly string[]
  /** Articles besides the pages of the seasons, such as that of a club (#2586). */
  articles?: readonly { href: string; name: string; readAt: Date }[]
  /** Whether the page shows figures from a record of TheStatsAPI (see `hasStatsApiRecord`). */
  fromStatsApi?: boolean
  seasons?: CreditSeasons
  /** The seasons of the squads the page shows, when not those of its matches. */
  squadSeasons?: CreditSeasons
  /** Whether a player on the page comes from Wikidata. */
  wikidata?: boolean
}

const includes = (seasons: CreditSeasons, also: readonly string[], season: string) =>
  also.includes(season) ||
  seasons === 'all' ||
  (seasons === 'games' ? season >= firstGameSeason : seasons.includes(season))

/**
 * The fold "Bronnen" with the pages of the matches and of the squads of the seasons, or nothing
 * when the importer read none. When the pages can't be read, it says so in the log and is
 * nothing, so the page itself stays up.
 */
export async function seasonsCredit({
  also = [],
  articles = [],
  fromStatsApi = false,
  seasons = 'all',
  squadSeasons: squads = seasons,
  wikidata = false,
}: SeasonsCreditOptions = {}): Promise<ReactNode> {
  try {
    const [pages, squadPages, sources] = await Promise.all([getSourcePages(), getSquadSourcePages(), getMatchSources()])
    const pageSeasons = pages.map(({ season }) => season).filter((season) => includes(seasons, also, season))
    const squadSeasons = squadPages.map(({ season }) => season).filter((season) => includes(squads, also, season))
    const shown = sources.filter(({ season }) => includes(seasons, also, season) || squadSeasons.includes(season))

    return (
      <OpponentsCredit
        articles={articles}
        edited={shown.some((match) => match.editorEntered)}
        fromStatsApi={fromStatsApi}
        pages={pages}
        seasons={pageSeasons}
        source={sourceOf(shown)}
        squad={{ pages: squadPages, seasons: squadSeasons }}
        wikidata={wikidata}
      />
    )
  } catch (error) {
    logFailedPart(`Could not read the pages of Wikipedia for a credit: ${reasonOf(error)}`)

    return null
  }
}
