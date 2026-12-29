import type { Database } from '@fansite/db/client'
import type { MatchPlayerName } from '@fansite/design-system'

import { clubs, matchCoachRatings, matches, matchPlayerRatings, players, staff } from '@fansite/db/schema'
import { nameInFront, shownPlayerName } from '@fansite/db/shown-name'
import { stadiumOnTheDay } from '@fansite/db/stadiums'
import { eq, gte } from 'drizzle-orm'

import { cacheFor } from '#src/cache'
import { getDatabase } from '#src/database'
import { getRecordAddresses } from '#src/record-data'
import { nameOfPlayer } from '#src/record-view'

import { coachCandidate, ratingMinimum } from './match-ratings'
import { readPlayerNames } from './player-names'

// The highest averages that anyone got in one match (issue 2683): from the archive of the
// Fansite and from the game Útblinker, in one list. It holds averages and counts of a group
// and never a person who rated.

/** The last place of the list; all who share it are in it. */
export const highestPlaces = 5

/** What a row needs of the match it is about. */
const matchColumns = {
  clubSlug: clubs.slug,
  competition: matches.competition,
  extraTime: matches.extraTime,
  goalsAgainst: matches.goalsAgainst,
  goalsFor: matches.goalsFor,
  home: matches.home,
  matchDate: matches.matchDate,
  neutral: matches.neutral,
  opponent: matches.opponent,
  penaltiesAgainst: matches.penaltiesAgainst,
  penaltiesFor: matches.penaltiesFor,
  round: matches.round,
  season: matches.season,
  stadium: stadiumOnTheDay,
}

/** One row of the list: the average of a player or the head coach in one match. */
export type HighestGrade = {
  average: number
  clubSlug: string
  competition: string
  count: number
  extraTime: boolean | null
  goalsAgainst: null | number
  goalsFor: null | number
  home: boolean
  matchDate: string
  /** The name; of a head coach it ends in "(trainer)". */
  name: string
  neutral: boolean
  opponent: string
  penaltiesAgainst: null | number
  penaltiesFor: null | number
  /** Equal averages on as many ratings share one. */
  place: number
  /** A head coach has none. */
  playerId?: number
  round: string
  season: string
  stadium?: null | string
}

const hundredths = (average: number) => Math.round(average * 100)

/** A row of the card: the grade, with the name as it is shown and the page of the match. */
export type HighestGradeRow = HighestGrade & {
  /** The page of the match, when it has one. */
  href: string | undefined
  playerName: MatchPlayerName
}

/**
 * The highest averages of one match ever, of players and head coaches, on at least
 * `ratingMinimum` ratings.
 */
export async function loadHighestGrades(db: Database): Promise<HighestGrade[]> {
  const [ofPlayers, ofCoaches] = await Promise.all([
    db
      .select({
        ...matchColumns,
        average: matchPlayerRatings.average,
        count: matchPlayerRatings.ratingCount,
        name: nameInFront(shownPlayerName()),
        playerId: matchPlayerRatings.playerId,
      })
      .from(matchPlayerRatings)
      .innerJoin(matches, eq(matches.id, matchPlayerRatings.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .innerJoin(players, eq(players.id, matchPlayerRatings.playerId))
      .where(gte(matchPlayerRatings.ratingCount, ratingMinimum)),
    db
      .select({
        ...matchColumns,
        average: matchCoachRatings.average,
        count: matchCoachRatings.ratingCount,
        name: staff.name,
      })
      .from(matchCoachRatings)
      .innerJoin(matches, eq(matches.id, matchCoachRatings.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .innerJoin(staff, eq(staff.id, matchCoachRatings.staffId))
      .where(gte(matchCoachRatings.ratingCount, ratingMinimum)),
  ])

  return placesOfHighest([
    ...ofPlayers.map((row) => ({ ...row, average: Number(row.average) })),
    ...ofCoaches.map((row) => {
      const coach = coachCandidate({ average: Number(row.average), count: row.count, name: row.name })

      return { ...row, average: coach.average, name: coach.name }
    }),
  ])
}

/**
 * The rows with a place up to `highestPlaces`, the highest average first and with an equal
 * average (to two decimals) the one with more ratings, as for the Uitblinker of a match. Rows
 * that are still equal share a place and stand in the order of the calendar.
 */
export function placesOfHighest<T extends Omit<HighestGrade, 'place'>>(rows: readonly T[]) {
  const sorted = rows.toSorted(
    (a, b) =>
      hundredths(b.average) - hundredths(a.average) ||
      b.count - a.count ||
      a.matchDate.localeCompare(b.matchDate) ||
      a.name.localeCompare(b.name, 'nl'),
  )
  let place = 0

  return sorted
    .map((row, index) => {
      const before = sorted[index - 1]

      if (
        before === undefined ||
        hundredths(before.average) !== hundredths(row.average) ||
        before.count !== row.count
      ) {
        place = index + 1
      }

      return { ...row, place }
    })
    .filter((row) => row.place <= highestPlaces)
}

/** The rows of the card, with the names of the players and the pages of the matches. */
export async function readHighestGradeRows(db: Database): Promise<HighestGradeRow[]> {
  const grades = await loadHighestGrades(db)
  const names = await readPlayerNames(
    db,
    new Map(grades.flatMap(({ name, playerId }) => (playerId === undefined ? [] : [[playerId, name]]))),
  )
  const seasons = [...new Set(grades.map((grade) => grade.season))]
  const addresses = new Map(
    await Promise.all(seasons.map(async (season) => [season, await getRecordAddresses(season)] as const)),
  )

  return grades.map((grade) => ({
    ...grade,
    href: addresses.get(grade.season)?.get(`${grade.competition}|${grade.round}`),
    playerName:
      (grade.playerId === undefined ? undefined : names.get(grade.playerId)) ?? nameOfPlayer(grade.name, undefined),
  }))
}

/** The rows, read once a minute, like the other figures of the games. */
export const highestGradeRows = cacheFor(60 * 1000, () => readHighestGradeRows(getDatabase().db))
