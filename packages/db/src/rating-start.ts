/**
 * The first day of a match that can be rated in the game Útblinker (issue 2340): the
 * competition is halfway at the winter break, so the grades of the season cover the second
 * half. One fixed date, no setting. It has a file of its own so the tests of the other parts
 * can stand in an earlier day (see `rating-start.testing.ts`); the rule that uses it is in
 * `rating-window.ts`.
 */
export const ratingStartDate = '2027-01-01'
