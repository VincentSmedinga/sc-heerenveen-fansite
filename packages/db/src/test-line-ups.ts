// For tests: the figures of our players count only a record with eleven starters of ours
// (`countsForPlayers`), so a made-up record with a few players needs the others.
import { lineUpSize } from '@fansite/shared/match-record'
import { and, eq } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matchAppearances, matchRecords } from './schema.ts'

/** Adds starters of ours without a row in `players`, up to eleven, to the record of a match. */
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

/** `fillLineUp` for every record, but not for those of the matches in `except`. */
export async function fillLineUps(db: Database, except: readonly number[] = []) {
  for (const { matchId } of await db.select({ matchId: matchRecords.matchId }).from(matchRecords)) {
    if (!except.includes(matchId)) {
      await fillLineUp(db, matchId)
    }
  }
}
