import type { Database } from '@fansite/db/client'

import {
  fantasyPicks,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  matchPredictionCounts,
  playerRatings,
  predictions,
  quizzes,
  supporters,
} from '@fansite/db/schema'
import { and, count, countDistinct, eq, sum } from 'drizzle-orm'

import { cacheForKey } from '#src/cache'
import { getDatabase } from '#src/database'

import { mayTakePartCondition } from './take-part'

// The figures of the card "In cijfers" beside a game (#2269): how many fans took part this
// season, and what the archive of the Fansite holds. Everything is read from what the site
// keeps already: a count of fans of this season and the counts of the old fansite. A blocked
// account is not counted, and there is no threshold: the figures are shown as they are.

/** How many predictions of the old fansite the archive holds: the full-time scores. */
export async function archivePredictions(db: Database) {
  const [row] = await db
    .select({ total: sum(matchPredictionCounts.predictionCount) })
    .from(matchPredictionCounts)
    .where(and(eq(matchPredictionCounts.source, 'oude-fansite'), eq(matchPredictionCounts.kind, 'full_time')))

  return Number(row?.total ?? 0)
}

/** How many quizzes of the old fansite the archive holds, and how often they were played. */
export async function archiveQuizzes(db: Database) {
  const [row] = await db
    .select({ played: sum(quizzes.participants), quizzes: count() })
    .from(quizzes)
    .where(eq(quizzes.source, 'oude-fansite'))

  return { played: Number(row?.played ?? 0), quizzes: row?.quizzes ?? 0 }
}

/** How many grades of the old fansite the archive holds, of players and of trainers. */
export async function archiveRatings(db: Database) {
  const [players] = await db
    .select({ total: sum(matchPlayerRatings.ratingCount) })
    .from(matchPlayerRatings)
    .where(eq(matchPlayerRatings.source, 'oude-fansite'))
  const [coaches] = await db
    .select({ total: sum(matchCoachRatings.ratingCount) })
    .from(matchCoachRatings)
    .where(eq(matchCoachRatings.source, 'oude-fansite'))

  return Number(players?.total ?? 0) + Number(coaches?.total ?? 0)
}

/** How many different fans chose a four for a match of the season. */
export async function fourFans(db: Database, season: string) {
  const [row] = await db
    .select({ fans: countDistinct(fantasyPicks.supporterId) })
    .from(fantasyPicks)
    .innerJoin(matches, eq(matches.id, fantasyPicks.matchId))
    .innerJoin(supporters, eq(supporters.id, fantasyPicks.supporterId))
    .where(and(eq(matches.season, season), mayTakePartCondition))

  return row?.fans ?? 0
}

/** How many different fans predicted a match of the season. */
export async function predictionFans(db: Database, season: string) {
  const [row] = await db
    .select({ fans: countDistinct(predictions.supporterId) })
    .from(predictions)
    .innerJoin(matches, eq(matches.id, predictions.matchId))
    .innerJoin(supporters, eq(supporters.id, predictions.supporterId))
    .where(and(eq(matches.season, season), mayTakePartCondition))

  return row?.fans ?? 0
}

/** How many different fans graded a player of a match of the season. */
export async function ratingFans(db: Database, season: string) {
  const [row] = await db
    .select({ fans: countDistinct(playerRatings.supporterId) })
    .from(playerRatings)
    .innerJoin(matchAppearances, eq(matchAppearances.id, playerRatings.appearanceId))
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .innerJoin(supporters, eq(supporters.id, playerRatings.supporterId))
    .where(and(eq(matches.season, season), eq(playerRatings.blocked, false), mayTakePartCondition))

  return row?.fans ?? 0
}

const minute = 60 * 1000

const getPredictionFigures = cacheForKey(minute, async (season) => ({
  archive: await archivePredictions(getDatabase().db),
  season: await predictionFans(getDatabase().db, season),
}))

const getRatingFigures = cacheForKey(minute, async (season) => ({
  archive: await archiveRatings(getDatabase().db),
  season: await ratingFans(getDatabase().db, season),
}))

const getFourFigures = cacheForKey(minute, async (season) => ({ season: await fourFans(getDatabase().db, season) }))

const getQuizFigures = cacheForKey(minute, () => archiveQuizzes(getDatabase().db))

/** The figures of Foarsizzing for a season, kept a minute. */
export const predictionFigures = (season: string) => getPredictionFigures(season)

/** The figures of Uitblinker for a season, kept a minute. */
export const ratingFigures = (season: string) => getRatingFigures(season)

/** The figures of Fjouwer for a season, kept a minute. It has no archive. */
export const fourFigures = (season: string) => getFourFigures(season)

/** The archive of the Fankwis, kept a minute. The Fankwis has no figure of the season. */
export const quizFigures = () => getQuizFigures('')
