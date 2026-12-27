import type { Competition, RatingSource } from '@fansite/db/schema'
import type { ShortMatchProps } from '@fansite/design-system'

import {
  clubs,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  oldSeasonRatings,
  players,
} from '@fansite/db/schema'
import { stadiumOnTheDay } from '@fansite/db/stadiums'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, getTableColumns, gte, inArray } from 'drizzle-orm'
import { cache } from 'react'

import type { CareerMatch } from './player-seasons'

import { getDatabase } from './database'
import { inLineUpOrder, type Uitblinker, uitblinkerOf } from './fans/match-ratings'
import { shortMatchProps } from './short-match-props'

// The ratings that supporters gave a player, for the card on his page (issue 1466) and the
// page with all of them (#2647). The
// numbers of a match come from `match_player_ratings`, the season ratings of 1998/99 to
// 2000/01 from `old_season_ratings`. This module is the one place that works the figures out,
// so the card only shows them (see _De spelerspagina toont de cijfers van de fans, per
// seizoen en per wedstrijd_ in docs/beslissingen/site/).

/** A match counts for the card from this number of ratings. */
export const minimumRatings = 5

/** A season counts for the card from this number of matches that count. */
export const minimumMatches = 3

/** How many matches the card lists: the last ones, or for a former player the best ones. */
export const lastMatchesShown = 5

/** The ratings of one match as they add up to an average, also of a match that is not shown. */
export type MatchRatings = Pick<RatingRow, 'average' | 'competition' | 'ratingCount'>

/** A season rating without matches, as the old fansite kept it for 1998/99 to 2000/01. */
export type OldSeasonRow = { average: number; season: string }

/** What the page with every rating of a player shows: his matches that count, per season. */
export type PlayerRatingList = {
  /** Whether a match comes from the old fansite, so the source line stands under them. */
  oldSource: boolean
  /** The newest season first, and in a season the newest match first. */
  seasons: RatedSeason[]
}

/** What the card shows, or `undefined` when there is nothing to show. */
export type PlayerRatings = {
  /** The matches with the highest average, the highest first, for a former player. */
  best: RatingMatch[]
  /** The newest matches first, for a player in the squad of the current season. */
  last: RatingMatch[]
  /** Whether the numbers come from the old fansite, so the source line stands under them. */
  oldSource: boolean
  /** Whether a season has only a season rating, so the legend says so. */
  seasonOnly: boolean
  seasons: RatingSeason[]
  /** How many matches count: the card lists five of them. */
  total: number
}

/** One match on the page with all of them, with what he got in it. */
export type RatedMatch = { average: string; match: CareerMatch; winner: boolean }

/** A season of the page with every rating: its matches that count and every rating. */
export type RatedSeason = {
  matches: RatedMatch[]
  /** Every match of the season with ratings, also one with too few to be shown. */
  ratings: MatchRatings[]
  season: string
}

/** One match of the list "De laatste wedstrijden" or "De beste wedstrijden". */
export type RatingMatch = {
  average: string
  competition: Competition
  /** The day of the match, as `2004-11-25`. */
  day: string
  id: number
  /** The match as the props of `ShortMatch`. */
  match: ShortMatchProps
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
  extraTime?: boolean
  goalsAgainst: number
  goalsFor: number
  home: boolean
  matchDate: string
  matchId: number
  neutral?: boolean
  opponent: string
  penaltiesAgainst?: null | number
  penaltiesFor?: null | number
  ratingCount: number
  round: string
  season: string
  source: RatingSource
  /** The stadium, by its name on the day. */
  stadium?: null | string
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

/**
 * The average of every rating of these matches, so a match with few ratings weighs as little as
 * it should: the average of the match averages is never used.
 */
export function averageOf(rows: readonly Pick<RatingRow, 'average' | 'ratingCount'>[]) {
  const count = rows.reduce((total, row) => total + row.ratingCount, 0)

  return rows.reduce((total, row) => total + row.average * row.ratingCount, 0) / count
}

/**
 * What the card shows, from the averages of a player. The season rating is the average of
 * every rating of the season, so a match with few ratings weighs as little as it should and
 * the average of the match averages is never used. A season shows from three matches with five
 * ratings or more, whether it is old or new. A season of 1998/99 to 2000/01 has only its
 * season rating, with no matches and no count. `uitblinker` holds the matches in which he was
 * the Uitblinker, by the rule of `uitblinkerOf`: the highest average among the players and the
 * head coach with five ratings or more, and with an equal average the one with more ratings.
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

      return { average: averageOf(found), count, matches: counting.length, oldSource: found.some(isOld), season }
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

  const counted = countedMatches(rows)
  const last = counted.slice(0, lastMatchesShown)
  const best = bestMatches(counted)
  const listed = (row: RatingRow): RatingMatch => ({
    average: gradeText(row.average),
    competition: row.competition,
    day: row.matchDate,
    id: row.matchId,
    match: shortMatchProps(row),
    round: row.round,
    season: row.season,
    winner: uitblinker.has(row.matchId),
  })

  return {
    best: best.map(listed),
    last: last.map(listed),
    oldSource: seasons.some((season) => season.oldSource) || [...last, ...best].some(isOld),
    seasonOnly: seasons.some((season) => season.matches === undefined),
    seasons: seasons.map(({ average, count, matches: counting, season }) => ({
      average,
      count,
      matches: counting,
      season,
    })),
    total: counted.length,
  }
}

/** The matches the card lists for a player, in or outside the squad of the current season. */
export const shownMatches = (ratings: PlayerRatings, inSquadNow: boolean) => (inSquadNow ? ratings.last : ratings.best)

/**
 * Whether the card links to the page with every rating: there is a card, and more matches count
 * than it lists. The page is there for these players only, so its link back leads to the card.
 */
export const hasRatingList = (card: PlayerRatings | undefined) => card !== undefined && card.total > card.last.length

/**
 * The matches of the card of a former player (#2728): the highest average on two decimals
 * first, then the match with more ratings, then the newest, which `counted` already has first.
 */
const bestMatches = (counted: readonly RatingRow[]) =>
  counted
    .toSorted((a, b) => Math.round(b.average * 100) - Math.round(a.average * 100) || b.ratingCount - a.ratingCount)
    .slice(0, lastMatchesShown)

/** The matches that count, the newest first. */
const countedMatches = (rows: readonly RatingRow[]) =>
  rows
    .filter((row) => row.ratingCount >= minimumRatings)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate) || b.matchId - a.matchId)

/**
 * Every match that counts, per season, for the page with all ratings of a player (#2647), or
 * `undefined` when none does.
 */
export function playerRatingListOf(
  rows: readonly RatingRow[],
  uitblinker: ReadonlySet<number>,
): PlayerRatingList | undefined {
  const counted = countedMatches(rows)

  if (counted.length === 0) {
    return undefined
  }

  const bySeason = new Map<string, RatedMatch[]>()

  for (const row of counted) {
    const matches = bySeason.get(row.season) ?? []

    matches.push({
      average: gradeText(row.average),
      match: careerMatchOf(row),
      winner: uitblinker.has(row.matchId),
    })
    bySeason.set(row.season, matches)
  }

  return {
    oldSource: counted.some(isOld),
    seasons: [...bySeason]
      .toSorted(([a], [b]) => b.localeCompare(a))
      .map(([season, matches]) => ({
        matches,
        ratings: rows
          .filter((row) => row.season === season)
          .map(({ average, competition, ratingCount }) => ({ average, competition, ratingCount })),
        season,
      })),
  }
}

const careerMatchOf = (row: RatingRow): CareerMatch => ({
  clubSlug: row.clubSlug,
  competition: row.competition,
  extraTime: row.extraTime === true,
  goalsAgainst: row.goalsAgainst,
  goalsFor: row.goalsFor,
  home: row.home,
  id: row.matchId,
  matchDate: row.matchDate,
  neutral: row.neutral === true,
  opponent: row.opponent,
  stadium: row.stadium ?? null,
  ...(row.penaltiesFor === null || row.penaltiesFor === undefined ? {} : { penaltiesFor: row.penaltiesFor }),
  ...(row.penaltiesAgainst === null || row.penaltiesAgainst === undefined
    ? {}
    : { penaltiesAgainst: row.penaltiesAgainst }),
  round: row.round,
  season: row.season,
})

const isOld = (row: Pick<RatingRow, 'source'>) => row.source === 'oude-fansite'

/** The source line under the card, for numbers of the old fansite. */
export const oldSourceLine = 'Cijfers van bezoekers van de Fansite, 2001 tot 2007.'

/**
 * Every match of a person that counts, for the page with all his ratings (#2647), or
 * `undefined` when his card does not link to it (`hasRatingList`).
 */
export async function readPlayerRatingList(personId: number): Promise<PlayerRatingList | undefined> {
  const { db } = getDatabase()
  const ids = await playerIdsOf(db, personId)

  if (ids.length === 0) {
    return undefined
  }

  const [rows, old] = await Promise.all([readRatingRows(db, ids), readOldSeasons(db, ids)])

  if (!hasRatingList(playerRatingsOf(rows, old, new Set()))) {
    return undefined
  }

  const uitblinker = await uitblinkerMatches(
    db,
    countedMatches(rows).map((row) => row.matchId),
    new Set(ids),
  )

  return playerRatingListOf(rows, uitblinker)
}

/**
 * What is read for a person: the averages of his matches, his season ratings and the matches
 * in which he was the Uitblinker. It throws when the database fails, and the block that asks
 * logs it and leaves itself out.
 */
export async function readPlayerRatings(personId: number): Promise<PlayerRatings | undefined> {
  const { db } = getDatabase()
  const ids = await playerIdsOf(db, personId)

  if (ids.length === 0) {
    return undefined
  }

  const [rows, old] = await Promise.all([readRatingRows(db, ids), readOldSeasons(db, ids)])
  const counted = countedMatches(rows)
  const shown = [...counted.slice(0, lastMatchesShown), ...bestMatches(counted)]
  const uitblinker = await uitblinkerMatches(db, [...new Set(shown.map((row) => row.matchId))], new Set(ids))

  return playerRatingsOf(rows, old, uitblinker)
}

/** The rows of `players` of a person. */
async function playerIdsOf(db: ReturnType<typeof getDatabase>['db'], personId: number) {
  return (await db.select({ id: players.id }).from(players).where(eq(players.personId, personId))).map(({ id }) => id)
}

/** The season ratings of the old fansite of these players, one per player and season. */
async function readOldSeasons(
  db: ReturnType<typeof getDatabase>['db'],
  ids: readonly number[],
): Promise<OldSeasonRow[]> {
  const found = await db
    .select({ ...getTableColumns(oldSeasonRatings), playerName: players.sourceName })
    .from(oldSeasonRatings)
    .innerJoin(players, eq(players.id, oldSeasonRatings.playerId))
    .where(inArray(oldSeasonRatings.playerId, [...ids]))

  return oneSeasonRatingPerPlayer(found).map((row) => ({ average: Number(row.average), season: row.season }))
}

/** The averages of the matches of these players, as they are stored. */
async function readRatingRows(db: ReturnType<typeof getDatabase>['db'], ids: readonly number[]): Promise<RatingRow[]> {
  const found = await db
    .select({
      average: matchPlayerRatings.average,
      clubSlug: clubs.slug,
      competition: matches.competition,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      matchDate: matches.matchDate,
      matchId: matches.id,
      neutral: matches.neutral,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      ratingCount: matchPlayerRatings.ratingCount,
      round: matches.round,
      season: matches.season,
      source: matchPlayerRatings.source,
      stadium: stadiumOnTheDay,
    })
    .from(matchPlayerRatings)
    .innerJoin(matches, eq(matches.id, matchPlayerRatings.matchId))
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(inArray(matchPlayerRatings.playerId, [...ids]))

  return found.map((row) => ({
    ...row,
    average: Number(row.average),
    goalsAgainst: row.goalsAgainst ?? 0,
    goalsFor: row.goalsFor ?? 0,
  }))
}

/**
 * The matches of `matchIds` whose Uitblinker is one of the players `ids`. It reads every player
 * and head coach with five ratings or more in those matches, the players in the order of the
 * line-up, and leaves the rule to `uitblinkerOf`, so this card agrees with the table of the
 * match. A match that the coach wins counts for no player.
 */
async function uitblinkerMatches(
  db: ReturnType<typeof getDatabase>['db'],
  matchIds: readonly number[],
  ids: ReadonlySet<number>,
) {
  const found = new Set<number>()

  if (matchIds.length === 0) {
    return found
  }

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

  const coaches = await db
    .select({
      average: matchCoachRatings.average,
      count: matchCoachRatings.ratingCount,
      matchId: matchCoachRatings.matchId,
    })
    .from(matchCoachRatings)
    .where(and(inArray(matchCoachRatings.matchId, [...matchIds]), gte(matchCoachRatings.ratingCount, minimumRatings)))

  for (const matchId of matchIds) {
    const ofMatch = inLineUpOrder(rows.filter((row) => row.matchId === matchId)).map((row) => ({
      ...row,
      average: Number(row.average),
    }))
    const coach = coaches
      .filter((row) => row.matchId === matchId)
      .map((row): Uitblinker => ({ average: Number(row.average), count: row.count, name: '', trainer: true }))
    const winner = uitblinkerOf<Uitblinker>([...ofMatch.map((row) => ({ ...row, name: '' })), ...coach])

    if (winner?.playerId !== undefined && ids.has(winner.playerId)) {
      found.add(matchId)
    }
  }

  return found
}

/** The ratings of a person, once per request. */
export const loadPlayerRatings = cache(async (personId: number): Promise<PlayerRatings | undefined> => {
  return readPlayerRatings(personId)
})
