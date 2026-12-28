/**
 * The order of an overview over several seasons (#2831): a player who has left is read from his
 * first season to his last, one in the squad of the current season has the newest first. The
 * data comes newest first, so only the first of the two turns it around.
 */
export const orderWords = (oldestFirst: boolean) => (oldestFirst ? 'de oudste eerst' : 'de nieuwste eerst')

/** The seasons of a list and the matches in each, in the order of the page. */
export const seasonsInOrder = <Season extends { matches: readonly unknown[] }>(
  seasons: readonly Season[],
  oldestFirst: boolean,
): readonly Season[] =>
  oldestFirst ? seasons.toReversed().map((season) => ({ ...season, matches: season.matches.toReversed() })) : seasons
