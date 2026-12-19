// Stores the missed penalties that Wikipedia names (#408) in `match_penalty_misses`, apart from
// the goals: a match with a report has its missed penalties in `match_incidents`, and the card
// Strafschoppen must count a penalty once. A report without players of the opponent can't hold
// theirs, so those stay here (#2209). The rows of a match are what the page says now, as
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
 * The rows of a match that the line-up step read (#2209): the missed penalties of the opponent
 * of a report without players of them. Ours are in the report. A match without a report is
 * left as it is, and one with players of the opponent has no rows. Rows that are already what
 * the page says stay, so a second run changes nothing.
 */
export async function storeLineupMisses(
  db: Pick<Database, 'delete' | 'insert' | 'select'>,
  matchId: number,
  theirs: ReadPenaltyMiss[],
  now: Date,
): Promise<void> {
  const sides = await db
    .select({ ours: matchAppearances.ours })
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))

  if (sides.length === 0) {
    return
  }

  const before = await db
    .select()
    .from(matchPenaltyMisses)
    .where(eq(matchPenaltyMisses.matchId, matchId))
    .orderBy(asc(matchPenaltyMisses.id))

  await deleteRows(
    db,
    before.filter((row) => row.ours),
  )
  await replaceRows(
    db,
    matchId,
    before.filter((row) => !row.ours),
    sides.some((side) => !side.ours) ? [] : theirs,
    now,
  )
}

/**
 * Makes the missed penalties of the season the ones the pages name, for the matches the import
 * made itself (`dataSource` `wikipedia`) and read this run. A match whose rows are the page's
 * stays as it is, with the person it got. For the other matches:
 *
 * - a match with a report (a row in `match_appearances`) gets none from here. Our rows that it
 *   had go, and theirs go only when the report has players of the opponent. The rows of theirs
 *   beside a report without them come from the line-up step (`storeLineupMisses`);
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
  const sides = await db
    .select({ id: matchAppearances.matchId, ours: matchAppearances.ours })
    .from(matchAppearances)
    .where(inArray(matchAppearances.matchId, ids))
  const reported = new Set(sides.map((row) => row.id))
  const theirsReported = new Set(sides.filter((row) => !row.ours).map((row) => row.id))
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
      const gone = before.filter((row) => row.ours || theirsReported.has(id))

      await deleteRows(db, gone)
      counts.reported += gone.length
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

    counts.written += await replaceRows(db, id, before, misses, now)
  }

  return counts
}

async function deleteRows(db: Pick<Database, 'delete'>, rows: MatchPenaltyMiss[]): Promise<void> {
  if (rows.length > 0) {
    await db.delete(matchPenaltyMisses).where(
      inArray(
        matchPenaltyMisses.id,
        rows.map((row) => row.id),
      ),
    )
  }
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

/** Makes `before` the misses of the page, unless it is that already. Returns what it wrote. */
async function replaceRows(
  db: Pick<Database, 'delete' | 'insert'>,
  matchId: number,
  before: MatchPenaltyMiss[],
  misses: ReadPenaltyMiss[],
  now: Date,
): Promise<number> {
  if (isSame(before, misses)) {
    return 0
  }

  await deleteRows(db, before)

  if (misses.length > 0) {
    await db.insert(matchPenaltyMisses).values(
      misses.map((miss): NewMatchPenaltyMiss => ({
        createdAt: now,
        matchId,
        minute: miss.minute,
        name: miss.player,
        ours: miss.ours,
        reason: miss.reason,
        stoppageMinutes: miss.stoppageMinutes,
        wikipediaPage: miss.playerPage,
      })),
    )
  }

  return misses.length
}
