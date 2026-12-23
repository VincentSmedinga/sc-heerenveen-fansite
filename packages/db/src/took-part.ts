// Who took part in a season. A player did not take part when he is out of the squad and his
// row holds nothing of that season: no line-up, no goal, and no matches or goals in the
// figures of the squad table (issue 2411). Someone on loan the whole season is such a player.
// `usageOf` in `apps/site/src/beheer/players.ts` holds the same rule for one player: what
// holds him in the squad.
//
// For visitors a season in which a player did not take part does not exist for him (issue
// 2412): the public readings of the squads ask `tookPart`, and a link to the page of a person
// takes `publicSlug`. A reading of only who is in the squad (`in_squad`) needs neither.
import { and, eq, exists, gt, notExists, or, type SQL, sql } from 'drizzle-orm'
import { alias, type AnyMySqlColumn, QueryBuilder } from 'drizzle-orm/mysql-core'

import { matchAppearances, matchGoals, persons, players, playerSeasonStats } from './schema.ts'

// The subqueries are built without the connection, so a caller keeps its number of queries.
const subquery = () => new QueryBuilder().select({ one: sql`1` })

/**
 * A condition on a row of `persons`: he has rows in `players`, and took part in none of them.
 * He is not a player of ours on the site: no page, no address and not in the search.
 */
export function neverTookPart(): SQL {
  const own = alias(players, 'own_row')
  const taken = alias(players, 'taken_row')

  return and(
    exists(subquery().from(own).where(eq(own.personId, persons.id))),
    notExists(
      subquery()
        .from(taken)
        .where(and(eq(taken.personId, persons.id), tookPart(taken))),
    ),
  )!
}

/** The slug of a person for a link on the site: null when his page does not exist. */
export function publicSlug() {
  return sql<null | string>`case when ${neverTookPart()} then null else ${persons.slug} end`
}

/**
 * A condition on a row of `players`, or of an alias of it: he took part in its season, or is
 * still in the squad.
 */
export function tookPart(row: { id: AnyMySqlColumn; inSquad: AnyMySqlColumn } = players): SQL {
  return or(
    eq(row.inSquad, true),
    exists(subquery().from(matchAppearances).where(eq(matchAppearances.playerId, row.id))),
    exists(subquery().from(matchGoals).where(eq(matchGoals.playerId, row.id))),
    exists(
      subquery()
        .from(playerSeasonStats)
        .where(
          and(
            eq(playerSeasonStats.playerId, row.id),
            or(gt(playerSeasonStats.appearances, 0), gt(playerSeasonStats.goals, 0)),
          ),
        ),
    ),
  )!
}
