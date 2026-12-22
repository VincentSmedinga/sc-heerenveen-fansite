// The score at half-time worked out from the goals of a match and kept in the match, with the
// source `doelpunten` (#2360). The rule is `halfTimeFromGoals` in `@fansite/shared`; this is
// the step around it. The regular import runs it last, and the editors' saves of a report or of
// the goals run it for their one match, in the same transaction.
import { halfTimeFromGoals } from '@fansite/shared/half-time-from-goals'
import { and, eq, inArray, isNull, or } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matches, matchGoals } from './schema.ts'

/** How many scores the step filled, refreshed and emptied. */
export type HalfTimeUpdate = { cleared: number; filled: number; refreshed: number }

/** Matches per query for the goals, so a query stays small. */
const chunkSize = 500

/**
 * Works out the score at half-time of the played matches from their goals, or of one match when
 * `matchId` is given. It does this, and no more:
 *
 * - a match without a stored score and with a score from the goals gets it, with the source
 *   `doelpunten`;
 * - a match with the source `doelpunten` gets the new score, or none when the goals no longer
 *   give one;
 * - a score with the source `redactie` or `oude-fansite` stays as it is, always.
 *
 * Running it again changes nothing. The update names the source it saw, so a score the editors
 * saved a moment ago is never overwritten.
 */
export async function updateHalfTimeFromGoals(
  db: Pick<Database, 'select' | 'update'>,
  { matchId }: { matchId?: number } = {},
): Promise<HalfTimeUpdate> {
  const result: HalfTimeUpdate = { cleared: 0, filled: 0, refreshed: 0 }
  const candidates = await db
    .select({
      afterNinetyAgainst: matches.afterNinetyAgainst,
      afterNinetyFor: matches.afterNinetyFor,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      halfTimeAgainst: matches.halfTimeAgainst,
      halfTimeFor: matches.halfTimeFor,
      halfTimeSource: matches.halfTimeSource,
      id: matches.id,
      status: matches.status,
    })
    .from(matches)
    .where(
      and(
        or(isNull(matches.halfTimeSource), eq(matches.halfTimeSource, 'doelpunten')),
        // A match that is not played has no score at half-time to keep (the database wants it
        // empty with the result); one that is cancelled or moved never had goals.
        or(eq(matches.status, 'played'), eq(matches.halfTimeSource, 'doelpunten')),
        matchId === undefined ? undefined : eq(matches.id, matchId),
      ),
    )

  for (let start = 0; start < candidates.length; start += chunkSize) {
    const chunk = candidates.slice(start, start + chunkSize)
    const goals = await db
      .select({
        matchId: matchGoals.matchId,
        minute: matchGoals.minute,
        ours: matchGoals.ours,
        stoppageMinutes: matchGoals.stoppageMinutes,
      })
      .from(matchGoals)
      .where(
        inArray(
          matchGoals.matchId,
          chunk.map((match) => match.id),
        ),
      )
    const byMatch = new Map<number, typeof goals>()

    for (const goal of goals) {
      byMatch.set(goal.matchId, [...(byMatch.get(goal.matchId) ?? []), goal])
    }

    for (const match of chunk) {
      const score = halfTimeFromGoals(match, byMatch.get(match.id) ?? [])
      const stored = match.halfTimeFor === null || match.halfTimeAgainst === null ? null : match
      const same =
        score === null ? stored === null : stored?.halfTimeFor === score.for && stored.halfTimeAgainst === score.against

      if (same) {
        continue
      }

      const [written] = await db
        .update(matches)
        .set(
          score === null
            ? { halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null }
            : { halfTimeAgainst: score.against, halfTimeFor: score.for, halfTimeSource: 'doelpunten' },
        )
        .where(
          and(
            eq(matches.id, match.id),
            match.halfTimeSource === null
              ? isNull(matches.halfTimeSource)
              : eq(matches.halfTimeSource, match.halfTimeSource),
          ),
        )

      // Nothing changed when the editors saved a score between the read and the write.
      if (written.affectedRows === 0) {
        continue
      }
      if (score === null) {
        result.cleared += 1
      } else if (stored === null) {
        result.filled += 1
      } else {
        result.refreshed += 1
      }
    }
  }

  return result
}
