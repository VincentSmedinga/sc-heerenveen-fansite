// What holds a player in the squad of a season: a goal or an appearance. The button "Uit de
// selectie halen" of the admin and the command `import:squad-list` of the importer both ask
// this one function, so they keep the same players.
import { and, count, eq, gt, or } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matchAppearances, matchGoals, playerSeasonStats } from './schema.ts'

/**
 * The goals and the appearances of a row of `players`. An appearance is a line in a lineup or
 * a row of the numbers of the season with a match or a goal in it.
 */
export async function readPlayerUsage(db: Pick<Database, 'select'>, id: number) {
  const [[goals], [played], [counted]] = await Promise.all([
    db.select({ n: count() }).from(matchGoals).where(eq(matchGoals.playerId, id)),
    db.select({ n: count() }).from(matchAppearances).where(eq(matchAppearances.playerId, id)),
    db
      .select({ n: count() })
      .from(playerSeasonStats)
      .where(
        and(
          eq(playerSeasonStats.playerId, id),
          or(gt(playerSeasonStats.appearances, 0), gt(playerSeasonStats.goals, 0)),
        ),
      ),
  ])

  return { appearances: (played?.n ?? 0) + (counted?.n ?? 0), goals: goals?.n ?? 0 }
}
