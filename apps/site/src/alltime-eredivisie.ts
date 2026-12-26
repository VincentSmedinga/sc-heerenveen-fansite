import type { listStandingsFigures } from '@fansite/db/queries'

import { normaliseClubName } from '@fansite/db/clubs'

import type { NameBook } from './season-names'

import { ourClub } from './match-page'

/**
 * The page "Eredivisie sinds 1990/91" (#2044): the final standings of our Eredivisie seasons
 * added up, one row per club.
 */
export const allTimePath = '/wedstrijden/historie/eredivisie'

/** The anchor of its card on Historie, where the link back above the page goes. */
export const allTimeCardId = 'eredivisie-sinds-1990-91'

export const allTimeHeading = 'Eredivisie sinds 1990/91'

/** One club over all the seasons it counts, with its place. */
export type AllTimeClub = {
  club: string
  drawn: number
  goalsAgainst: number
  goalsFor: number
  lost: number
  /** Whether this is sc Heerenveen. */
  ours: boolean
  /** Clubs level on points, goal difference and goals share a place. */
  place: number
  played: number
  points: number
  pointsDeducted: number
  seasons: number
  won: number
}

export type AllTimeTable = {
  clubs: AllTimeClub[]
  /** The seasons that were added up, the oldest first. */
  seasons: string[]
}

/** One row of the league table of one season. */
export type StandingFigures = Awaited<ReturnType<typeof listStandingsFigures>>[number]

/**
 * The two rows of the database for one club, until the next import of acceptance makes them
 * one (`club-names.ts` of the importer has the same pair, #2044). The sum can't wait for it.
 */
const sameClubAs = new Map([[normaliseClubName("Dordrecht '90"), 'FC Dordrecht']])

/**
 * Adds up the rows of the Eredivisie of the seasons before `current`, the season going on: the
 * Eerste divisie does not count. The points are those of the final standings, with the rule of
 * their day and after a deduction. The order is points, then goal difference, then goals
 * scored, and clubs level on all three share a place, in the order of the alphabet. `nameOf`
 * says what the club of a row is called now (see `clubNameNowOf`).
 */
export function allTimeTableOf(
  rows: readonly StandingFigures[],
  nameOf: (name: string) => string,
  current: string,
): AllTimeTable {
  const counted = rows.filter((row) => row.competition === 'Eredivisie' && row.season < current)
  const totals = new Map<string, Omit<AllTimeClub, 'place' | 'seasons'> & { seasons: Set<string> }>()

  for (const row of counted) {
    const club = nameOf(row.club)
    const total = totals.get(club) ?? {
      club,
      drawn: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      lost: 0,
      ours: club === ourClub,
      played: 0,
      points: 0,
      pointsDeducted: 0,
      seasons: new Set<string>(),
      won: 0,
    }

    total.drawn += row.drawn
    total.goalsAgainst += row.goalsAgainst
    total.goalsFor += row.goalsFor
    total.lost += row.lost
    total.played += row.played
    total.points += row.points
    total.pointsDeducted += row.pointsDeducted
    total.won += row.won
    total.seasons.add(row.season)
    totals.set(club, total)
  }

  const level = (a: { goalsAgainst: number; goalsFor: number; points: number }, b: typeof a) =>
    b.points - a.points || b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor
  const ordered = [...totals.values()].sort((a, b) => level(a, b) || a.club.localeCompare(b.club, 'nl'))
  const clubs: AllTimeClub[] = []

  for (const [index, { seasons, ...total }] of ordered.entries()) {
    const above = clubs.at(-1)
    const shared = above !== undefined && level(above, total) === 0

    clubs.push({ ...total, place: shared ? above.place : index + 1, seasons: seasons.size })
  }

  return { clubs, seasons: [...new Set(counted.map((row) => row.season))].sort() }
}

/**
 * The name a club has now, for a name as a table writes it: the club that has the spelling,
 * under the name of its own list for `today` when it has one. A spelling that no club has stays
 * as it is, and sc Heerenveen always does.
 */
export function clubNameNowOf(
  spellings: readonly { club: string; spelling: string }[],
  book: Pick<NameBook, 'nameOn'>,
  today: string,
) {
  const clubs = new Map<string, string>()

  for (const { club, spelling } of spellings) {
    const key = normaliseClubName(spelling)

    if (!clubs.has(key)) {
      clubs.set(key, club)
    }
  }

  return (name: string) => {
    const written = sameClubAs.get(normaliseClubName(name)) ?? name
    const club = clubs.get(normaliseClubName(written)) ?? written

    return book.nameOn(club, today)
  }
}
