// The last step of the regular import: the score at half-time of each played match is worked
// out from its goals and kept (#2360). The rule and the step are in
// `@fansite/db/half-time-from-goals`.
import type { Database } from '@fansite/db/client'

import { updateHalfTimeFromGoals } from '@fansite/db/half-time-from-goals'

/**
 * Runs the step for the regular import and gives the line for the log. It says something only
 * when it changed a match: the matches it leaves stay the same every hour.
 */
export async function updateHalfTimes(db: Database): Promise<string[]> {
  const { cleared, filled, refreshed } = await updateHalfTimeFromGoals(db)

  return cleared + filled + refreshed === 0
    ? []
    : [`Scores at half-time from the goals: ${filled} filled, ${refreshed} refreshed, ${cleared} emptied.`]
}
