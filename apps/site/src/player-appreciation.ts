// How the visitors of the Fansite rated a player (#2888), for whoever writes his introduction:
// the command `introductions facts` shows it beside the fact sheet. It is no fact, so it is not
// on the sheet, not in its hash, and it allows no number or name in a text. It has no grade.
// Only the grades of the Fansite of 1997 to 2006 count, never those of supporters of now.
import type { Database } from '@fansite/db/client'

import { clubs, matches, matchPlayerRatings, players } from '@fansite/db/schema'
import { and, eq, gte, inArray } from 'drizzle-orm'

import { loadOldMatchRatings } from './fans/match-ratings'
import { rankSeason, ratedSeasons, readRatingFigures } from './fans/season-ratings'
import { type SheetMatch, sheetMatch } from './player-fact-sheet'
import { minimumRatings } from './player-ratings'

/**
 * A player with this many matches with ratings has an appreciation, and so has an Útblinker of
 * the year.
 */
export const appreciatedMatches = 10

/** How far a season rating has to lie under his own mean for a season out of form. */
export const outOfFormDrop = 0.3

export type Appreciation = {
  /** His highest rated match. */
  best?: SheetMatch
  /** The other matches in which he was the Útblinker, the first first. */
  matches: SheetMatch[]
  /** The seasons out of form, the first first. */
  outOfForm: string[]
  /** The seasons in which he was the Útblinker of the year, the first first. */
  yearWinner: string[]
}

/** One season of a player in the ranking of that season. */
export type SeasonPlace = { average: number; place: number; players: number; season: string }

/**
 * The seasons out of form: the season rating lies at least `outOfFormDrop` under the mean of
 * his own season ratings, and he stands in the bottom third of the ranking of that season: the
 * last whole third of the places, so from place 18 of 25.
 */
export function outOfFormSeasons(seasons: readonly SeasonPlace[]): string[] {
  const mean = seasons.reduce((total, { average }) => total + average, 0) / seasons.length

  return seasons
    .filter(
      ({ average, place, players: count }) =>
        // The margin is for the rounding of the computer, so a drop of just 0,3 counts.
        mean - average >= outOfFormDrop - 1e-9 && place > count - Math.floor(count / 3),
    )
    .map(({ season }) => season)
    .toSorted((a, b) => a.localeCompare(b))
}

const hundredths = (average: number) => Math.round(average * 100)

/** The appreciation of a person, or `undefined` for one below the threshold. */
export async function readAppreciation(
  db: Database,
  personId: number,
  now = new Date(),
): Promise<Appreciation | undefined> {
  const ids = new Set(
    (await db.select({ id: players.id }).from(players).where(eq(players.personId, personId))).map(({ id }) => id),
  )

  if (ids.size === 0) {
    return undefined
  }

  const data = await readRatingFigures(db, now, 'oude-fansite')
  const yearWinner: string[] = []
  const places: SeasonPlace[] = []

  for (const season of ratedSeasons(data).filter((found) => data.overSeasons.has(found))) {
    const ranked = rankSeason(data, season)
    const own = ranked.find((row) => row.playerId !== null && ids.has(row.playerId))
    const [top] = ranked

    if (own === undefined || top === undefined) {
      continue
    }
    places.push({ average: own.average, place: own.place, players: ranked.length, season })

    if (hundredths(own.average) === hundredths(top.average)) {
      yearWinner.unshift(season)
    }
  }

  const rated = await db
    .select({
      average: matchPlayerRatings.average,
      competition: matches.competition,
      count: matchPlayerRatings.ratingCount,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      home: matches.home,
      matchDate: matches.matchDate,
      matchId: matches.id,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      round: matches.round,
    })
    .from(matchPlayerRatings)
    .innerJoin(matches, eq(matches.id, matchPlayerRatings.matchId))
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(
      and(
        inArray(matchPlayerRatings.playerId, [...ids]),
        eq(matchPlayerRatings.source, 'oude-fansite'),
        gte(matchPlayerRatings.ratingCount, minimumRatings),
      ),
    )
    .orderBy(matches.matchDate, matches.id)

  if (rated.length < appreciatedMatches && yearWinner.length === 0) {
    return undefined
  }

  const named = (row: (typeof rated)[number]) =>
    sheetMatch(
      { ...row, goalsAgainst: row.goalsAgainst ?? 0, goalsFor: row.goalsFor ?? 0 },
      row.matchDate,
      row.opponent,
    )
  // As on the card of his page: the highest average, then more ratings, then the newest.
  const [best] = rated.toSorted(
    (a, b) =>
      hundredths(Number(b.average)) - hundredths(Number(a.average)) ||
      b.count - a.count ||
      b.matchDate.localeCompare(a.matchDate),
  )
  const won: SheetMatch[] = []

  for (const row of rated) {
    if (row.matchId === best?.matchId) {
      continue
    }
    const winner = (await loadOldMatchRatings(db, row.matchId))?.winner

    if (winner?.playerId !== undefined && ids.has(winner.playerId)) {
      won.push(named(row))
    }
  }

  return {
    ...(best === undefined ? {} : { best: named(best) }),
    matches: won,
    outOfForm: outOfFormSeasons(places),
    yearWinner,
  }
}
