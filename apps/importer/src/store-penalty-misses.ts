// Stores the missed penalties that Wikipedia names (#408) in `match_penalty_misses`, apart from
// the goals: a match with a report has its missed penalties in `match_incidents`, and the card
// Strafschoppen must count a penalty once. The rows of a match are what the page says now, as
// the goals are, and nothing more: a person is not made here, the step that links the goals to
// their persons gives them theirs (`linkOpponentGoals`).
import type { Database } from '@fansite/db/client'
import type { MatchPenaltyMiss, NewMatchPenaltyMiss } from '@fansite/db/schema'

import { matchAppearances, matches, matchPenaltyMisses } from '@fansite/db/schema'
import { and, asc, eq, inArray } from 'drizzle-orm'

import type { ReadMatch, ReadPenaltyMiss } from './read-wikipedia.ts'

/** What a run did with the rows: how many it wrote, and how many it removed for a report. */
export type PenaltyMissCounts = { reported: number; written: number }

/**
 * Makes the missed penalties of the season the ones the pages name, for the matches the import
 * made itself (`dataSource` `wikipedia`) and read this run. A match whose rows are the page's
 * stays as it is, with the person it got. For the other matches:
 *
 * - a match with a report (a row in `match_appearances`) has none, and a row that it had goes;
 * - a match whose goals the editors changed (`goalsEdited`) keeps its rows as they are;
 * - a match whose scorers could not be read (`goalsProblem`) keeps its rows too: the page is
 *   not read, so it says nothing;
 * - a match that is not on the page this run keeps its rows, and loses them with the match.
 *
 * `read` is the matches of the page, and `goalsEdited` the numbers of the matches that the
 * editors gave goals.
 */
export async function storePenaltyMisses(
  db: Pick<Database, 'delete' | 'insert' | 'select'>,
  season: string,
  read: ReadMatch[],
  goalsEdited: ReadonlySet<number>,
  now: Date,
): Promise<PenaltyMissCounts> {
  const counts: PenaltyMissCounts = { reported: 0, written: 0 }
  const rows = await db
    .select({ competition: matches.competition, id: matches.id, round: matches.round })
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.dataSource, 'wikipedia')))

  if (rows.length === 0) {
    return counts
  }

  const ids = rows.map((row) => row.id)
  const reported = new Set(
    (
      await db
        .select({ id: matchAppearances.matchId })
        .from(matchAppearances)
        .where(inArray(matchAppearances.matchId, ids))
    ).map((row) => row.id),
  )
  const stored = new Map<number, MatchPenaltyMiss[]>()

  for (const row of await db
    .select()
    .from(matchPenaltyMisses)
    .where(inArray(matchPenaltyMisses.matchId, ids))
    .orderBy(asc(matchPenaltyMisses.id))) {
    stored.set(row.matchId, [...(stored.get(row.matchId) ?? []), row])
  }

  for (const [id, before] of stored) {
    if (reported.has(id)) {
      await db.delete(matchPenaltyMisses).where(eq(matchPenaltyMisses.matchId, id))
      stored.delete(id)
      counts.reported += before.length
    }
  }

  const idOf = new Map(rows.map((row) => [`${row.competition}|${row.round}`, row.id]))

  for (const match of read) {
    const id = idOf.get(`${match.competition}|${match.round}`)

    if (id === undefined || reported.has(id) || goalsEdited.has(id) || match.goalsProblem !== null) {
      continue
    }

    const misses = match.penaltyMisses ?? []
    const before = stored.get(id) ?? []

    if (isSame(before, misses)) {
      continue
    }
    if (before.length > 0) {
      await db.delete(matchPenaltyMisses).where(eq(matchPenaltyMisses.matchId, id))
    }
    if (misses.length > 0) {
      await db.insert(matchPenaltyMisses).values(
        misses.map((miss): NewMatchPenaltyMiss => ({
          createdAt: now,
          matchId: id,
          minute: miss.minute,
          name: miss.player,
          ours: miss.ours,
          reason: miss.reason,
          stoppageMinutes: miss.stoppageMinutes,
          wikipediaPage: miss.playerPage,
        })),
      )
    }
    counts.written += misses.length
  }

  return counts
}

/** Whether the rows of a match are what the page says: the same misses in the same order. */
function isSame(stored: MatchPenaltyMiss[], read: ReadPenaltyMiss[]): boolean {
  return (
    stored.length === read.length &&
    stored.every(
      (row, index) =>
        row.name === read[index]?.player &&
        row.ours === read[index].ours &&
        row.minute === read[index].minute &&
        row.stoppageMinutes === read[index].stoppageMinutes &&
        row.wikipediaPage === read[index].playerPage &&
        row.reason === read[index].reason,
    )
  )
}
