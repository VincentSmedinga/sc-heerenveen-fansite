import type { Competition, RatingSource } from '@fansite/db/schema'

import { clubs, matchAppearances, matches, matchPlayerRatings, oldSeasonRatings, players } from '@fansite/db/schema'
import { homeFirst } from '@fansite/design-system/score'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, getTableColumns, gte, inArray } from 'drizzle-orm'
import { cache } from 'react'

import { getDatabase } from './database'
import { inLineUpOrder, uitblinkerOf } from './fans/match-ratings'

// The ratings that supporters gave a player, for the card on his page (issue 1466). The
// numbers of a match come from `match_player_ratings`, the season ratings of 1998/99 to
// 2000/01 from `old_season_ratings`. This module is the one place that works the figures out,
// so the card only shows them (see _De spelerspagina toont de cijfers van de fans, per
// seizoen en per wedstrijd_ in docs/beslissingen/site.md).

/** A match counts for the card from this number of ratings. */
export const minimumRatings = 5

/** A season counts for the card from this number of matches that count. */
export const minimumMatches = 3

/** The last matches the card lists. */
export const lastMatchesShown = 5

/** A season rating without matches, as the old fansite kept it for 1998/99 to 2000/01. */
export type OldSeasonRow = { average: number; season: string }

/** What the card shows, or `undefined` when there is nothing to show. */
export type PlayerRatings = {
  last: RatingMatch[]
  /** Whether the numbers come from the old fansite, so the source line stands under them. */
  oldSource: boolean
  /** Whether a season has only a season rating, so the legend says so. */
  seasonOnly: boolean
  seasons: RatingSeason[]
}

/** One match of the list "De laatste wedstrijden". */
export type RatingMatch = {
  average: string
  competition: Competition
  id: number
  /** The match in words, from our side: `sc Heerenveen – Sparta Rotterdam 3–1`. */
  label: string
  round: string
  season: string
  /** Whether he had the highest average of the match: the Uitblinker. */
  winner: boolean
}

/** One average of a player in one match, as it is stored. */
export type RatingRow = {
  average: number
  clubSlug: string
  competition: Competition
  goalsAgainst: number
  goalsFor: number
  home: boolean
  matchDate: string
  matchId: number
  opponent: string
  ratingCount: number
  round: string
  season: string
  source: RatingSource
}

/** One season of the card. A season of only a season rating has no matches and no count. */
export type RatingSeason = {
  /** The average of every rating of the season, with a decimal comma: `7,2`. */
  average: string
  /** The number of ratings, or `undefined` where only the season rating is known. */
  count: number | undefined
  /** The matches with at least five ratings, or `undefined` as for `count`. */
  matches: number | undefined
  season: string
}

/** A stored season rating with the name of the row of the player it points at. */
type StoredSeasonRating = {
  id: number
  name: string
  playerId: null | number
  playerName: null | string
  season: string
}

/**
 * One season rating per player and season. After a merge of two rows of a player both ratings
 * of a season point at the row that stayed (#2430): the one under the name of that row is
 * shown, and else the oldest. A rating without a player is kept.
 */
export function oneSeasonRatingPerPlayer<Row extends StoredSeasonRating>(rows: readonly Row[]): Row[] {
  const ownName = (row: Row) => (nameKey(row.name) === nameKey(row.playerName ?? '') ? 0 : 1)
  const seen = new Set<string>()

  return rows
    .toSorted((a, b) => ownName(a) - ownName(b) || a.id - b.id)
    .filter((row) => {
      if (row.playerId === null) {
        return true
      }

      const key = `${row.playerId}|${row.season}`

      if (seen.has(key)) {
        return false
      }

      seen.add(key)

      return true
    })
}

/** A number with one decimal and a comma, as supporters write a rating: `7,2`. */
export const gradeText = (value: number) => value.toFixed(1).replace('.', ',')

/** The match with its score, the home club first: `Ajax – sc Heerenveen 2–2`. */
const matchLabel = (row: Pick<RatingRow, 'goalsAgainst' | 'goalsFor' | 'home' | 'opponent'>) =>
  `${homeFirst(row.home, 'sc Heerenveen', row.opponent).join(' – ')} ${homeFirst(row.home, row.goalsFor, row.goalsAgainst).join('–')}`

/**
 * What the card shows, from the averages of a player. The season rating is the average of
 * every rating of the season, so a match with few ratings weighs as little as it should and
 * the average of the match averages is never used. A season shows from three matches with five
 * ratings or more, whether it is old or new. A season of 1998/99 to 2000/01 has only its
 * season rating, with no matches and no count. `uitblinker` holds the matches in which he was
 * the Uitblinker, by the rule of `uitblinkerOf`: the highest average among the players with
 * five ratings or more, and with an equal average the player with more ratings.
 */
export function playerRatingsOf(
  rows: readonly RatingRow[],
  oldSeasons: readonly OldSeasonRow[],
  uitblinker: ReadonlySet<number>,
): PlayerRatings | undefined {
  const bySeason = new Map<string, RatingRow[]>()

  for (const row of rows) {
    bySeason.set(row.season, [...(bySeason.get(row.season) ?? []), row])
  }

  const derived = [...bySeason]
    .map(([season, found]) => {
      const counting = found.filter((row) => row.ratingCount >= minimumRatings)
      const count = found.reduce((total, row) => total + row.ratingCount, 0)
      const sum = found.reduce((total, row) => total + row.average * row.ratingCount, 0)

      return { average: sum / count, count, matches: counting.length, oldSource: found.some(isOld), season }
    })
    .filter(({ matches: counting }) => counting >= minimumMatches)
  const known = new Set(derived.map(({ season }) => season))
  const seasonOnly = oldSeasons.filter(({ season }) => !known.has(season))
  const seasons: (RatingSeason & { oldSource: boolean })[] = [
    ...derived.map(({ average, count, matches: counting, oldSource, season }) => ({
      average: gradeText(average),
      count,
      matches: counting,
      oldSource,
      season,
    })),
    ...seasonOnly.map(({ average, season }) => ({
      average: gradeText(average),
      count: undefined,
      matches: undefined,
      oldSource: true,
      season,
    })),
  ].toSorted((a, b) => b.season.localeCompare(a.season))

  if (seasons.length === 0) {
    return undefined
  }

  const last = rows
    .filter((row) => row.ratingCount >= minimumRatings)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate) || b.matchId - a.matchId)
    .slice(0, lastMatchesShown)

  return {
    last: last.map((row) => ({
      average: gradeText(row.average),
      competition: row.competition,
      id: row.matchId,
      label: matchLabel(row),
      round: row.round,
      season: row.season,
      winner: uitblinker.has(row.matchId),
    })),
    oldSource: seasons.some((season) => season.oldSource) || last.some(isOld),
    seasonOnly: seasons.some((season) => season.matches === undefined),
    seasons: seasons.map(({ average, count, matches: counting, season }) => ({
      average,
      count,
      matches: counting,
      season,
    })),
  }
}

const isOld = (row: Pick<RatingRow, 'source'>) => row.source === 'oude-fansite'

/** The source line under the card, for numbers of the old fansite. */
export const oldSourceLine = 'Cijfers van bezoekers van de Fansite, 2001 tot 2007.'

/**
 * What is read for a person: the averages of his matches, his season ratings and the matches
 * in which he was the Uitblinker. It throws when the database fails, and the block that asks
 * logs it and leaves itself out.
 */
export async function readPlayerRatings(personId: number): Promise<PlayerRatings | undefined> {
  const { db } = getDatabase()
  const ids = (await db.select({ id: players.id }).from(players).where(eq(players.personId, personId))).map(
    ({ id }) => id,
  )

  if (ids.length === 0) {
    return undefined
  }

  const [found, old] = await Promise.all([
    db
      .select({
        average: matchPlayerRatings.average,
        clubSlug: clubs.slug,
        competition: matches.competition,
        goalsAgainst: matches.goalsAgainst,
        goalsFor: matches.goalsFor,
        home: matches.home,
        matchDate: matches.matchDate,
        matchId: matches.id,
        opponent: matches.opponent,
        ratingCount: matchPlayerRatings.ratingCount,
        round: matches.round,
        season: matches.season,
        source: matchPlayerRatings.source,
      })
      .from(matchPlayerRatings)
      .innerJoin(matches, eq(matches.id, matchPlayerRatings.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(inArray(matchPlayerRatings.playerId, ids)),
    db
      .select({ ...getTableColumns(oldSeasonRatings), playerName: players.sourceName })
      .from(oldSeasonRatings)
      .innerJoin(players, eq(players.id, oldSeasonRatings.playerId))
      .where(inArray(oldSeasonRatings.playerId, ids)),
  ])
  const rows: RatingRow[] = found.map((row) => ({
    ...row,
    average: Number(row.average),
    goalsAgainst: row.goalsAgainst ?? 0,
    goalsFor: row.goalsFor ?? 0,
  }))
  const shown = rows
    .filter((row) => row.ratingCount >= minimumRatings)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate) || b.matchId - a.matchId)
    .slice(0, lastMatchesShown)
  const uitblinker =
    shown.length === 0
      ? new Set<number>()
      : await uitblinkerMatches(
          db,
          shown.map((row) => row.matchId),
          new Set(ids),
        )

  return playerRatingsOf(
    rows,
    oneSeasonRatingPerPlayer(old).map((row) => ({ average: Number(row.average), season: row.season })),
    uitblinker,
  )
}

/**
 * The matches of `matchIds` whose Uitblinker is one of the players `ids`. It reads every player
 * with five ratings or more in those matches, in the order of the line-up, and leaves the rule
 * to `uitblinkerOf`, so this card agrees with the table of the match.
 */
async function uitblinkerMatches(
  db: ReturnType<typeof getDatabase>['db'],
  matchIds: readonly number[],
  ids: ReadonlySet<number>,
) {
  const rows = await db
    .select({
      appearanceId: matchAppearances.id,
      average: matchPlayerRatings.average,
      count: matchPlayerRatings.ratingCount,
      matchId: matchPlayerRatings.matchId,
      playerId: matchPlayerRatings.playerId,
    })
    .from(matchPlayerRatings)
    .leftJoin(
      matchAppearances,
      and(
        eq(matchAppearances.matchId, matchPlayerRatings.matchId),
        eq(matchAppearances.playerId, matchPlayerRatings.playerId),
        eq(matchAppearances.ours, true),
      ),
    )
    .where(and(inArray(matchPlayerRatings.matchId, [...matchIds]), gte(matchPlayerRatings.ratingCount, minimumRatings)))
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))
  const found = new Set<number>()

  for (const matchId of matchIds) {
    const ofMatch = inLineUpOrder(rows.filter((row) => row.matchId === matchId)).map((row) => ({
      ...row,
      average: Number(row.average),
    }))
    const winner = uitblinkerOf(ofMatch)

    if (winner !== undefined && ids.has(winner.playerId)) {
      found.add(matchId)
    }
  }

  return found
}

/** The ratings of a person, once per request. */
export const loadPlayerRatings = cache(async (personId: number): Promise<PlayerRatings | undefined> => {
  return readPlayerRatings(personId)
})
