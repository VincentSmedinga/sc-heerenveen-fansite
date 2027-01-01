import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { cache } from 'react'

import type { PersonTraits } from './goal-groups'
import type { PagePath } from './pages'

import { reviewBranch } from './env'
import { reasonOf } from './errors'
import { getSearchWorld } from './match-search-data'
import { seasonSourceOf, sourceName } from './match-sources'
import {
  getAllMatches,
  getAwayStadiumMatches,
  getEditedMatches,
  getFinalPlaces,
  getMatchSeasons,
  getPersonTraits,
} from './matches'
import { pageMetadata, seasonPageMetadata } from './metadata'
import { getSourcePages } from './opponents'
import { logFailedPart } from './part-failure'
import { loadSeasonPage } from './season-page'
import { seasonAddress } from './seasons'
import { serverErrorTitle } from './ServerError'
import { withBranch } from './title'

/**
 * What the theme pages of Wedstrijden read and say about themselves (see ThemePage). A page of
 * a season reads it with `loadSeasonPage`, as every page of a season does.
 */

/**
 * What a page of all seasons reads, or that it went wrong. A page that throws gets an empty
 * page with a 500 from Next.js, so the page catches the error and shows the error page itself,
 * in the HTML (as `loadSeasonPage` does). Every match of every season is one reading, kept for
 * five minutes (`getAllMatches`), and `cache` makes the page and its metadata share it per
 * request. `path` is the address of the page, for the log.
 */
export const loadAllSeasons = cache(async (path: string) => {
  try {
    const [matches, seasons, pages, edited] = await Promise.all([
      getAllMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
    ])

    return { edited, kind: 'found', matches, pages, seasons } as const
  } catch (error) {
    console.error(`Could not read the matches of all seasons for ${path}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

/**
 * Every match of every season, for the line under the key figures of a page of a season (see
 * `sinceLine`). It is no more than a line: when the matches can't be read, the page is shown
 * without it and the error is logged.
 */
export async function readAllMatches(path: string) {
  try {
    return await getAllMatches()
  } catch (error) {
    logFailedPart(`Could not read the matches of all seasons for ${path}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * Every played match that was not at home with its stadium, for the card Stadions. It is no
 * more than a card: when the matches can't be read, the page is shown without it and the error
 * is logged.
 */
export async function readAwayStadiumMatches(path: string) {
  try {
    return await getAwayStadiumMatches()
  } catch (error) {
    logFailedPart(`Could not read the stadiums of the matches for ${path}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * Our place in every season, for the card Seizoenen in cijfers, its list page and the chart of
 * Onze plek per seizoen. It is no more than a column and a chart: when it can't be read, the
 * page is shown without the places and the error is logged.
 */
export async function readFinalPlaces(path: string) {
  try {
    return await getFinalPlaces()
  } catch (error) {
    logFailedPart(`Could not read our place in the seasons for ${path}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * The line of the people for the card Per linie. When they can't be read (the error is logged)
 * nobody has a line, so a season's card says that we know no goals per line yet, and the page
 * of all seasons has no such card.
 */
export async function readPersonTraits(path: string) {
  try {
    return await getPersonTraits()
  } catch (error) {
    logFailedPart(`Could not read the lines of the players for ${path}: ${reasonOf(error)}`)

    return new Map<number, PersonTraits>()
  }
}

/**
 * Every played match as the search of matches has it, for the links under the figures. They are
 * no more than links: when the matches can't be read, the page is shown without them and the
 * error is logged.
 */
export async function readSearchableMatches(path: string) {
  try {
    return (await getSearchWorld()).matches
  } catch (error) {
    logFailedPart(`Could not read the matches for the links of ${path}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * The title of a page that shows the error page. A page that failed answers 200, so noindex
 * keeps search engines from keeping it.
 */
export const errorMetadata = (): Metadata => ({
  robots: { index: false },
  title: withBranch(serverErrorTitle, reviewBranch()),
})

/**
 * The same for a theme page of all seasons, at `path`: its description is in pages.ts and its
 * title is `title`.
 */
export async function themeAllSeasonsMetadata(path: PagePath, title: string): Promise<Metadata> {
  const loaded = await loadAllSeasons(path)

  return loaded.kind === 'error' ? errorMetadata() : pageMetadata(path, title)
}

/**
 * The title, description and canonical address of a theme page of a season. The title names the
 * theme (or `titleName`) and the season, also for the current season, such as "Resultaten
 * 2026/27". The current season is the page `path`, with its description from pages.ts; another
 * season has an address of its own, which is its canonical address, and the description of
 * `description`, which gets the name of the source.
 */
export async function themeSeasonMetadata({
  description,
  path,
  season,
  theme,
  titleName = theme,
}: {
  description: (source: string) => string
  path: PagePath
  season: string
  theme: string
  titleName?: string
}): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, path)

  if (loaded.kind === 'error') {
    return errorMetadata()
  }

  const current = seasonOf(new Date())
  const title = `${titleName} ${season}`

  return season === current
    ? pageMetadata(path, title)
    : seasonPageMetadata(path, seasonAddress(path, season, current), {
        description: description(sourceName(seasonSourceOf(loaded.data))),
        title,
      })
}
