// Which matches count for the figures of our players that come from a report (#2574): the
// match was played and its report has exactly eleven starters of ours. The report may be
// finished (`klaar`) or not: what keeps one from it is mostly a fault on the side of the
// opponent. The match page, the half-time score, the formations of the team, the opponents'
// players, the games of Fans and Beheer don't use this rule.
import { lineUpSize } from '@fansite/shared/match-report'
import { and, count, eq, type SQL, sql } from 'drizzle-orm'
import { alias, QueryBuilder } from 'drizzle-orm/mysql-core'

import { matchAppearances, matches } from './schema.ts'

/**
 * A condition on a row of `matches`: the match counts for the figures of our players. A
 * report is not joined for it, since no appearance is without one.
 */
export function countsForPlayers(): SQL {
  const starter = alias(matchAppearances, 'counting_starter')
  const starters = new QueryBuilder()
    .select({ total: count() })
    .from(starter)
    .where(and(eq(starter.matchId, matches.id), eq(starter.ours, true), eq(starter.starter, true)))

  return and(eq(matches.status, 'played'), sql`${starters} = ${lineUpSize}`)!
}
