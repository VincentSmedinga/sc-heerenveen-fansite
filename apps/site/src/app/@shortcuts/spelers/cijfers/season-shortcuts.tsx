import { seasonOf } from '@fansite/db/season'
import { Page, type PageShortcutsItem } from '@fansite/design-system'

import type { SearchParams } from '#src/season-page'

import { parseCompetition } from '#src/competition'
import { getMatchData, getMatchSeasons } from '#src/matches'

/**
 * The bar of the figures of the players of a season, with the links of `items` to its cards.
 * When the page can't read its data it shows the error page, which has no cards to jump to, and
 * a season the page doesn't have is the page "niet gevonden", so then there is no bar either.
 * `getMatchData` keeps its answer for a few minutes, so asking again costs nothing; the page
 * logs the error. The season is only asked for after it is found among the seasons that have
 * matches, as the page does. A choice of competition that the page does not know
 * (`?competitie=`) is the page "niet gevonden" too, so then there is no bar. The links of the
 * bar stay on the page, so they keep the season and the choice by themselves.
 */
export async function SeasonShortcuts({
  items,
  searchParams,
  season,
}: {
  items: readonly PageShortcutsItem[]
  searchParams: Promise<SearchParams>
  season: string
}) {
  const { competitie } = await searchParams

  if (parseCompetition(competitie) === undefined) {
    return null
  }

  try {
    if (season !== seasonOf(new Date()) && !(await getMatchSeasons()).includes(season)) {
      return null
    }

    await getMatchData(season)
  } catch {
    return null
  }

  return <Page.Shortcuts items={items} label="Op deze pagina:" />
}
