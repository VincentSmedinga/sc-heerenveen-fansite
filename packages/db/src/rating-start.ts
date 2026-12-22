/**
 * The first day of a match that can be rated in the game Útblinker (issue 2340): the
 * competition is halfway at the winter break, so the grades of the season cover the second
 * half. One fixed date, no setting. It has a file of its own so the tests of the other parts
 * can stand in an earlier day (see `rating-start.testing.ts`); the rule that uses it is in
 * `rating-window.ts`. Only the server of the browser tests sets `E2E_RATING_START_DATE`,
 * because its match is played minutes ago on the real clock; no other environment does, and
 * a value that is not a date is ignored.
 */
const fromTests = process.env['E2E_RATING_START_DATE']

export const ratingStartDate =
  fromTests !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(fromTests) ? fromTests : '2027-01-01'
