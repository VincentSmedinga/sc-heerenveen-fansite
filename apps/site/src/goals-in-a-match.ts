import type { PublicMatch } from '@fansite/db/queries'

import type { CompetitionChoice } from './competition'

import { playedMatchesOf } from './matches'

/** The places of the chart: 0, 1, 2, 3 and 4 or more goals. */
export const goalPlaces = 5

/**
 * How many matches sc Heerenveen scored 0, 1, 2, 3 and 4 or more goals in (`scored`) and how
 * many it conceded that many in (`conceded`), and in how many matches that was counted.
 */
export type GoalsInAMatch = {
  /** The matches in which sc Heerenveen conceded nothing: the same as `cleanSheetsOf` finds. */
  clean: number
  /** Per place from 0 to 4 or more: the matches in which we conceded that many goals. */
  conceded: number[]
  /** The played matches with a score that the choice counts. */
  played: number
  /** Per place from 0 to 4 or more: the matches in which we scored that many goals. */
  scored: number[]
}

/**
 * The played matches with a score that the choice counts (see `playedMatchesOf`, the matches
 * that `cleanSheetsOf` counts too), counted by the goals we scored and by the goals we
 * conceded: five places, the last for 4 or more. The score is the one after extra time, and a
 * shoot-out is never in it. The minutes of the goals play no part, so a match whose minutes we
 * don't know counts.
 */
export function goalsInAMatchOf(matches: PublicMatch[], choice: CompetitionChoice = 'all'): GoalsInAMatch {
  const played = playedMatchesOf(matches, choice)
  const scored = Array.from({ length: goalPlaces }, () => 0)
  const conceded = Array.from({ length: goalPlaces }, () => 0)
  const place = (goals: number) => Math.min(goals, goalPlaces - 1)

  for (const match of played) {
    scored[place(match.goalsFor)] = (scored[place(match.goalsFor)] ?? 0) + 1
    conceded[place(match.goalsAgainst)] = (conceded[place(match.goalsAgainst)] ?? 0) + 1
  }

  return { clean: conceded[0] ?? 0, conceded, played: played.length, scored }
}

/**
 * The scale of the chart: the top and the values of the lines across it. The top is the
 * highest of the ten values, rounded up to the first round number that divides into equal
 * steps that are round too, three steps first and then two: 12 stays 12 (0, 4, 8, 12), and 389
 * becomes 400 (0, 200, 400). A round step is one digit followed by zeros, or 25 followed by
 * zeros (250). Early in a season the scale follows the data: a highest of 2 is a scale of 2.
 */
export function goalsScaleOf(highest: number): { max: number; ticks: number[] } {
  const isRound = (step: number) => Number.isInteger(step) && /^(?:\d|25)0*$/.test(String(step))

  for (let max = Math.max(2, Math.ceil(highest)); ; max += 1) {
    for (const parts of [3, 2]) {
      const step = max / parts

      if (isRound(step)) {
        return { max, ticks: Array.from({ length: parts + 1 }, (_, index) => index * step) }
      }
    }
  }
}
