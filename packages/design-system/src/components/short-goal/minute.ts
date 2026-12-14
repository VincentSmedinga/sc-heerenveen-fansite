/*
 * How a minute on the clock reads, for a goal (`ShortGoal`) and for every other minute in the
 * same line, such as when a substitute came on (`TopScorersTable`).
 */

/** A minute on the clock as it is shown: `45+2’`. */
export const shownMinute = (minute: number, stoppageMinutes: number) =>
  `${minute}${stoppageMinutes > 0 ? `+${stoppageMinutes}` : ''}’`

/** A minute on the clock as a screen reader hears it: `minuut 45 plus 2`. */
export const spokenMinute = (minute: number, stoppageMinutes: number) =>
  `minuut ${minute}${stoppageMinutes > 0 ? ` plus ${stoppageMinutes}` : ''}`
