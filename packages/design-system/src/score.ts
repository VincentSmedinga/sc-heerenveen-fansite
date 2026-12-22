/*
 * The one rule for the order of a score, everywhere on the site and in Beheer: the home club
 * first (#2372). On neutral ground the match follows `home` too. The guard test
 * `apps/site/src/score-order.test.ts` fails when code writes a score without it.
 */

/**
 * The two figures of a match, ours and theirs, in the order of its clubs: the home club first.
 * It goes for goals, the shoot-out, the score at half-time and the names of the clubs alike.
 */
export const homeFirst = <Ours, Theirs = Ours>(
  home: boolean,
  ours: Ours,
  theirs: Theirs,
): [Ours | Theirs, Ours | Theirs] => (home ? [ours, theirs] : [theirs, ours])
