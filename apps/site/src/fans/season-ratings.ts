import type { Database } from '@fansite/db/client'
import type { RatingSource } from '@fansite/db/schema'

import { startOf } from '@fansite/db/rating-window'
import { matches, matchPlayerRatings, oldSeasonRatings, players } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { nameInFront, shownPlayerName } from '@fansite/db/shown-name'
import { formatNumber } from '@fansite/design-system/number'
import { eq, getTableColumns, sql } from 'drizzle-orm'

import { cacheFor } from '#src/cache'
import { getDatabase } from '#src/database'
import { minimumMatches, minimumRatings, oneSeasonRatingPerPlayer } from '#src/player-ratings'

// The ranking of the season ratings that supporters gave the players (issue 1474): the card
// "Cijfers van de fans" on Spelers › Cijfers and the page "Uitblinker van het jaar". It
// works the figures out from the averages that the import keeps, never from one rating. The
// season rating is the average of every rating of the season, as on the page of a player (see
// `playerRatingsOf`), so a match with few ratings weighs as little as it should.

/** The days after the last match of a season that its window can still be open. */
const windowDays = 7

/** A season rating of 1998/99 to 2000/01, which has no matches and no count. */
export type OldRating = { average: number; name: string; playerId: null | number; season: string }

/** One row of the ranking of a season. */
export type RankedPlayer = {
  /** The season rating. */
  average: number
  /** The matches that count, or `undefined` where only the season rating is known. */
  matches: number | undefined
  name: string
  /** The place: equal ratings share one. */
  place: number
  playerId: null | number
  /** The number of ratings, or `undefined` as for `matches`. */
  ratings: number | undefined
}

/** Everything the ranking is worked out from. */
export type RatingFigures = {
  figures: readonly SeasonFigure[]
  oldRatings: readonly OldRating[]
  /** The seasons that are over, which have an Uitblinker of the year now. */
  overSeasons: ReadonlySet<string>
}

/** What the averages of one player in one season add up to. */
export type SeasonFigure = {
  /** The matches with at least `minimumRatings` ratings. */
  counting: number
  name: string
  /** Whether the averages come from the old fansite. */
  old: boolean
  playerId: number
  /** The number of ratings. */
  ratings: number
  season: string
  /** The sum of each average times its number of ratings. */
  total: number
}

/** One row of the list of Uitblinkers of the year. */
export type YearWinner = {
  /** The season rating of the winner, or `undefined` for a season that is not over. */
  average: number | undefined
  /** The winner, or both players on an equal rating; none for a season that is not over. */
  players: YearWinnerPlayer[]
  season: string
}

/** A player who won a season, with the number of ratings behind the season rating. */
export type YearWinnerPlayer = {
  name: string
  /** The number of ratings, or `undefined` for 1998/99 to 2000/01. */
  ratings: number | undefined
}

const hundredths = (average: number) => Math.round(average * 100)

/** The order of a ranking: the highest rating first, with an equal one the fewer ratings. */
const byRating = (
  a: { average: number; name: string; ratings: number | undefined },
  b: { average: number; name: string; ratings: number | undefined },
) =>
  hundredths(b.average) - hundredths(a.average) ||
  (a.ratings ?? Number.POSITIVE_INFINITY) - (b.ratings ?? Number.POSITIVE_INFINITY) ||
  a.name.localeCompare(b.name, 'nl')

/**
 * The ranking of one season: every player with at least three matches that count, and every
 * player whose season rating is the only thing known, which stands with a dash for the matches.
 * A player with matches is never replaced by a season rating.
 */
export function rankSeason(data: RatingFigures, season: string): RankedPlayer[] {
  const counted = data.figures
    .filter((figure) => figure.season === season && figure.counting >= minimumMatches)
    .map((figure) => ({
      average: figure.total / figure.ratings,
      matches: figure.counting as number | undefined,
      name: figure.name,
      playerId: figure.playerId as null | number,
      ratings: figure.ratings as number | undefined,
    }))
  const known = new Set(counted.map((row) => row.playerId))
  const seasonOnly = data.oldRatings
    .filter((row) => row.season === season && (row.playerId === null || !known.has(row.playerId)))
    .map((row) => ({
      average: row.average,
      matches: undefined as number | undefined,
      name: row.name,
      playerId: row.playerId,
      ratings: undefined as number | undefined,
    }))
  const sorted = [...counted, ...seasonOnly].toSorted(byRating)
  let place = 0

  return sorted.map((row, index) => {
    const before = sorted[index - 1]

    if (
      before === undefined ||
      hundredths(before.average) !== hundredths(row.average) ||
      before.ratings !== row.ratings
    ) {
      place = index + 1
    }

    return { ...row, place }
  })
}

/** The seasons that have ratings of supporters, the newest first. */
export const ratedSeasons = (data: RatingFigures) =>
  [
    ...new Set([
      ...data.figures.filter((figure) => figure.counting >= minimumMatches).map((figure) => figure.season),
      ...data.oldRatings.map((row) => row.season),
    ]),
  ].toSorted((a, b) => b.localeCompare(a))

/** Whether the ratings of a season come from the old fansite, so the source stands there. */
export const isOldSeason = (data: RatingFigures, season: string) =>
  data.oldRatings.some((row) => row.season === season) ||
  data.figures.some((figure) => figure.season === season && figure.old)

/** The small line under a winner: the number of ratings, or "all ratings" for an old rating. */
export const ratingsLine = (ratings: number | undefined) =>
  ratings === undefined
    ? 'Gemiddelde van alle cijfers'
    : `Gemiddelde van ${formatNumber(ratings)} ${ratings === 1 ? 'cijfer' : 'cijfers'}`

/** The text of a count: one match, two matches. */
export const matchesText = (count: number) => (count === 1 ? '1 wedstrijd' : `${formatNumber(count)} wedstrijden`)

/**
 * The seasons of the Útblinker van de útblinkers (issues 1613 and 1667): those with the
 * highest season rating of all the seasons that are over, by the same rule as the winner of a
 * season. On an equal rating (to two decimals) every such season is in it. Without a season
 * that is over there is none.
 */
export function bestSeasons(winners: readonly YearWinner[]): Set<string> {
  const over = winners.filter((row): row is YearWinner & { average: number } => row.average !== undefined)
  const best = Math.max(...over.map((row) => hundredths(row.average)))

  return new Set(over.filter((row) => hundredths(row.average) === best).map((row) => row.season))
}

/**
 * What is read: the figures of every season, of one `source` if given, and the old season
 * ratings.
 */
export async function readRatingFigures(db: Database, now = new Date(), source?: RatingSource): Promise<RatingFigures> {
  const [figures, oldRatings, matchRows] = await Promise.all([
    db
      .select({
        counting: sql<number>`sum(${matchPlayerRatings.ratingCount} >= ${minimumRatings})`,
        name: nameInFront(shownPlayerName()),
        old: sql<number>`max(${matchPlayerRatings.source} = 'oude-fansite')`,
        playerId: matchPlayerRatings.playerId,
        ratings: sql<number>`sum(${matchPlayerRatings.ratingCount})`,
        season: matches.season,
        total: sql<string>`sum(${matchPlayerRatings.average} * ${matchPlayerRatings.ratingCount})`,
      })
      .from(matchPlayerRatings)
      .innerJoin(matches, sql`${matches.id} = ${matchPlayerRatings.matchId}`)
      .innerJoin(players, sql`${players.id} = ${matchPlayerRatings.playerId}`)
      .where(source === undefined ? undefined : eq(matchPlayerRatings.source, source))
      .groupBy(matches.season, matchPlayerRatings.playerId, players.sourceName, players.personId),
    db
      .select({ ...getTableColumns(oldSeasonRatings), playerName: players.sourceName })
      .from(oldSeasonRatings)
      .leftJoin(players, eq(players.id, oldSeasonRatings.playerId)),
    db
      .select({
        kickoffAt: matches.kickoffAt,
        matchDate: matches.matchDate,
        season: matches.season,
        status: matches.status,
      })
      .from(matches),
  ])

  const over = seasonsOver(matchRows, now)
  const current = seasonOf(now)
  const withMatches = new Set(matchRows.map((row) => row.season))

  // A season of old season ratings that has no match in the table is over once it is past.
  for (const { season } of oldRatings) {
    if (!withMatches.has(season) && season < current) {
      over.add(season)
    }
  }

  return {
    figures: figures.map((row) => ({
      counting: Number(row.counting),
      name: row.name,
      old: Number(row.old) === 1,
      playerId: row.playerId,
      ratings: Number(row.ratings),
      season: row.season,
      total: Number(row.total),
    })),
    oldRatings: oneSeasonRatingPerPlayer(oldRatings).map((row) => ({
      average: Number(row.average),
      name: row.name,
      playerId: row.playerId,
      season: row.season,
    })),
    overSeasons: over,
  }
}

/**
 * Whether a season is over: no match of it is still to be played and the window of the last one
 * has closed (see `closesAt` in `@fansite/db/rating-window`). A season before the current one
 * is over once its last window has closed, whatever a match that was never played says.
 */
export function seasonsOver(
  rows: readonly { kickoffAt: Date | null; matchDate: string; season: string; status: string }[],
  now: Date,
): Set<string> {
  const current = seasonOf(now)
  const bySeason = new Map<string, (typeof rows)[number][]>()

  for (const row of rows) {
    bySeason.set(row.season, [...(bySeason.get(row.season) ?? []), row])
  }

  const over = new Set<string>()

  for (const [season, found] of bySeason) {
    const open = found.some((row) => row.status === 'scheduled' || row.status === 'postponed')
    const last = Math.max(...found.map((row) => startOf(row).getTime()))

    if ((!open || season < current) && last + windowDays * 24 * 60 * 60 * 1000 <= now.getTime()) {
      over.add(season)
    }
  }

  return over
}

/**
 * The Uitblinkers of the year, the newest season first (issue 1465). The winner of a season is
 * the player with the highest season rating, as in the ranking: from 2001/02 only a player with
 * at least three matches that count is in it, and for 1998/99 to 2000/01 the stored season
 * rating decides. On an equal rating (to two decimals) both players are the winner. A season
 * gets its winner only when it is over, and the running season has a row with no name until
 * then. A season without a player that counts has no row.
 */
export function yearWinners(data: RatingFigures, now: Date): YearWinner[] {
  const current = seasonOf(now)
  const rows: YearWinner[] = []

  for (const season of ratedSeasons(data)) {
    if (!data.overSeasons.has(season)) {
      continue
    }

    const [top, ...others] = rankSeason(data, season)

    if (top !== undefined) {
      const tied = others.filter((row) => hundredths(row.average) === hundredths(top.average))

      rows.push({
        average: top.average,
        players: [top, ...tied].map((row) => ({ name: row.name, ratings: row.ratings })),
        season,
      })
    }
  }

  if (!data.overSeasons.has(current)) {
    rows.push({ average: undefined, players: [], season: current })
  }

  return rows.toSorted((a, b) => b.season.localeCompare(a.season))
}

/** The figures, read once a minute: the pages that show them stay cacheable. */
export const ratingFigures = cacheFor(60 * 1000, () => readRatingFigures(getDatabase().db))
