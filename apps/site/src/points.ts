import type { TableColumn } from '@fansite/design-system'

import { lastTwoPointSeason, type PointsPerWin, pointsPerWinIn } from '@fansite/db/season'

/**
 * How a card counts the points of its matches. A card about one season counts as that season
 * did (`pointsOfSeason`). A card over more seasons counts three for a win in all of them, so
 * that its figures can be compared (`pointsOverSeasons`).
 */
export type PointsCount = {
  /**
   * True for a card over more seasons that counts three for a win in a season that gave two,
   * which the card then says.
   */
  includesTwoPointSeasons?: boolean
  perWin: PointsPerWin
}

/** Three for a win in every season the card counts, and nothing to say about it. */
export const threePoints: PointsCount = { perWin: 3 }

/** Whether one of these matches is of a season in which a win earned two points. */
export const countsTwoPointSeason = (matches: readonly { season: string }[]) =>
  matches.some((match) => pointsPerWinIn(match.season) === 2)

/** How a card about the season counts: two for a win until 1994/95, and three after it. */
export const pointsOfSeason = (season: string): PointsCount => ({ perWin: pointsPerWinIn(season) })

/** How a card over more seasons counts the matches it is given. */
export const pointsOverSeasons = (matches: readonly { season: string }[]): PointsCount => ({
  includesTwoPointSeasons: countsTwoPointSeason(matches),
  perWin: 3,
})

/** What a card over seasons adds to its rule when it counts one that gave two points. */
export const alsoUntil = `ook tot en met ${lastTwoPointSeason}`

/** How the points count, such as "2 voor winst en 1 voor gelijk". */
export const pointsRule = ({ includesTwoPointSeasons = false, perWin }: PointsCount) =>
  `${perWin} voor winst en 1 voor gelijk${includesTwoPointSeasons ? `, ${alsoUntil}` : ''}`

/**
 * The rule for a card that has no line about its points: only where it counts otherwise than a
 * visitor expects, so two for a win, or three in a season that gave two. Otherwise undefined.
 */
export const pointsNote = (count: PointsCount) =>
  count.perWin === 2 || count.includesTwoPointSeasons === true ? pointsRule(count) : undefined

/**
 * The columns of a table with a note behind the one of the points (`target`), for the legend
 * under the table, such as "punten (2 voor winst en 1 voor gelijk)". Without a note they are
 * the columns as they were.
 */
export const withPointsNote = (columns: readonly TableColumn[], target: TableColumn, note: string | undefined) =>
  note === undefined ? columns : columns.map((column) => (column.name === target.name ? { ...column, note } : column))
