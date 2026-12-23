// Who took part in a season. A player did not take part when he is out of the squad and his
// row holds nothing of that season: no line-up, no goal, and no matches or goals in the
// figures of the squad table (issue 2411). Someone on loan the whole season is such a player.
// `usageOf` in `apps/site/src/beheer/players.ts` holds the same rule for one player: what
// holds him in the squad.
import { and, eq, exists, gt, or, type SQL, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matchAppearances, matchGoals, players, playerSeasonStats } from './schema.ts'

/** A condition on a row of `players`: he took part in its season, or is still in the squad. */
export function tookPart(db: Pick<Database, 'select'>): SQL {
  const one = { one: sql`1` }

  return or(
    eq(players.inSquad, true),
    exists(db.select(one).from(matchAppearances).where(eq(matchAppearances.playerId, players.id))),
    exists(db.select(one).from(matchGoals).where(eq(matchGoals.playerId, players.id))),
    exists(
      db
        .select(one)
        .from(playerSeasonStats)
        .where(
          and(
            eq(playerSeasonStats.playerId, players.id),
            or(gt(playerSeasonStats.appearances, 0), gt(playerSeasonStats.goals, 0)),
          ),
        ),
    ),
  )!
}
