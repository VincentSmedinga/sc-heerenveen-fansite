// For tests: the figures of our players count only a report with eleven starters of ours
// (`countsForPlayers`), so a made-up report with a few players needs the others.
import { lineUpSize } from '@fansite/shared/match-report'
import { and, eq } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matchAppearances, matchReports } from './schema.ts'

/** Adds starters of ours without a row in `players`, up to eleven, to the report of a match. */
export async function fillLineUp(db: Pick<Database, 'insert' | 'select'>, matchId: number) {
  const starters = await db
    .select({ id: matchAppearances.id })
    .from(matchAppearances)
    .where(
      and(eq(matchAppearances.matchId, matchId), eq(matchAppearances.ours, true), eq(matchAppearances.starter, true)),
    )
  const missing = Array.from({ length: Math.max(0, lineUpSize - starters.length) }, (_, at) => ({
    matchId,
    ours: true,
    place: 20 + at,
    sourceName: `Maat ${at + 1}`,
    starter: true,
  }))

  if (missing.length > 0) {
    await db.insert(matchAppearances).values(missing)
  }
}

/** `fillLineUp` for every report, but not for those of the matches in `except`. */
export async function fillLineUps(db: Database, except: readonly number[] = []) {
  for (const { matchId } of await db.select({ matchId: matchReports.matchId }).from(matchReports)) {
    if (!except.includes(matchId)) {
      await fillLineUp(db, matchId)
    }
  }
}
