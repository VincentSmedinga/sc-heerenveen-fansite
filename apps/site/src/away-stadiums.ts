import type { AwayStadiumMatch } from '@fansite/db/stadiums'

import { type CompetitionChoice, countsFor } from './competition'
import { resultOf } from './match-result'

/** One stadium where we played without being at home: our matches there and how they ended. */
export type StadiumRow = {
  drawn: number
  lost: number
  /** The last name of the stadium, whatever it was called on the day of a match. */
  name: string
  place: null | string
  played: number
  /** The place by number of matches: stadiums with as many share it. */
  position: number
  won: number
}

/** How many places the card shows for all seasons, with each stadium that shares the last. */
export const topStadiumCount = 10

/**
 * What the card "Stadions" counts (#2245): our played matches that were not at home (away, or
 * on neutral ground) of one choice of competition, and of one `season` when it is given, by
 * stadium. The stadium with the most matches comes first, with as many by name. A match without
 * a known stadium is not in `rows`: `played` is the number of all those matches and `known` how
 * many of them have a stadium. A stadium that two clubs use is one row, because it is the
 * ground that counts and not the club. `stadiums` is the number of different stadiums. With
 * `top` only the first `top` places are in `rows`: a stadium that shares the last place with
 * another stays in.
 */
export function awayStadiumsOf(
  matches: readonly AwayStadiumMatch[],
  choice: CompetitionChoice,
  { season, top }: { season?: string; top?: number } = {},
): { known: number; played: number; rows: StadiumRow[]; stadiums: number } {
  const played = matches.filter(
    (match) => countsFor(match.competition, choice) && (season === undefined || match.season === season),
  )
  const tallies = new Map<number, Omit<StadiumRow, 'position'>>()

  for (const match of played) {
    if (match.stadiumId === null || match.name === null) {
      continue
    }

    const row = tallies.get(match.stadiumId) ?? {
      drawn: 0,
      lost: 0,
      name: match.name,
      place: match.place,
      played: 0,
      won: 0,
    }
    const result = resultOf(match)

    row.played += 1
    row.won += result === 'win' ? 1 : 0
    row.drawn += result === 'draw' ? 1 : 0
    row.lost += result === 'loss' ? 1 : 0
    tallies.set(match.stadiumId, row)
  }

  const sorted = [...tallies.values()].sort((a, b) => b.played - a.played || a.name.localeCompare(b.name, 'nl'))
  const edge = top === undefined ? 0 : (sorted[top - 1]?.played ?? 0)

  return {
    known: sorted.reduce((sum, row) => sum + row.played, 0),
    played: played.length,
    rows: sorted
      .filter((row) => row.played >= edge)
      .map((row) => ({ ...row, position: sorted.findIndex((other) => other.played === row.played) + 1 })),
    stadiums: sorted.length,
  }
}
