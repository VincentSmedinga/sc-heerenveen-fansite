import type { HalfTimeScore } from './match-report.ts'

/** What the rule needs of a goal: the side, the minute on the clock and the added time. */
export type HalfTimeGoal = {
  minute: null | number
  ours: boolean
  stoppageMinutes: null | number
}

/** What the rule needs of a match: its result, and whether it went into extra time. */
export type HalfTimeMatch = {
  afterNinetyAgainst: null | number
  afterNinetyFor: null | number
  extraTime: boolean
  goalsAgainst: null | number
  goalsFor: null | number
  status: string
}

/**
 * The score at half-time of a match that was played, worked out from its goals, or `null` when
 * the goals are not certain enough (#2360). It needs all of this:
 *
 * - the match is played and has a result;
 * - every goal has a minute;
 * - the goals of each side in the regular playing time add up to the result of that side: the
 *   score after 90 minutes for a match with extra time (a match with extra time and without
 *   that score gets nothing), the final score otherwise;
 * - no goal is in minute 46 or 47 without added time: the old fansite wrote no added time, so
 *   a goal in 46 may be 45+1, and nobody can tell.
 *
 * The score counts the goals up to and including minute 45, added time of the first half
 * included (45+2 is the first half, minute 46 the second). An own goal counts for the side that
 * benefits, which `ours` already says. A match without goals and with 0-0 gives 0-0. The report
 * doesn't have to be finished: only the goals and the result count.
 */
export function halfTimeFromGoals(match: HalfTimeMatch, goals: HalfTimeGoal[]): HalfTimeScore | null {
  if (match.status !== 'played' || match.goalsFor === null || match.goalsAgainst === null) {
    return null
  }

  let expectedFor = match.goalsFor
  let expectedAgainst = match.goalsAgainst

  if (match.extraTime) {
    if (match.afterNinetyFor === null || match.afterNinetyAgainst === null) {
      return null
    }

    expectedFor = match.afterNinetyFor
    expectedAgainst = match.afterNinetyAgainst
  }

  const regular = { against: 0, for: 0 }
  const firstHalf = { against: 0, for: 0 }

  for (const goal of goals) {
    if (goal.minute === null) {
      return null
    }
    // Extra time starts after minute 90; added time of the second half is still minute 90.
    if (match.extraTime && goal.minute > 90) {
      continue
    }
    if ((goal.minute === 46 || goal.minute === 47) && goal.stoppageMinutes === null) {
      return null
    }

    const side = goal.ours ? 'for' : 'against'

    regular[side] += 1

    if (goal.minute <= 45) {
      firstHalf[side] += 1
    }
  }

  return regular.for === expectedFor && regular.against === expectedAgainst ? firstHalf : null
}
