// The assists that the files of TheStatsAPI count for a player of ours in a match without
// saying at which goal (#2840, `match_reported_assists`), and how many of them count beside
// the assists at the goals. Every place that counts the assists of our players uses this
// rule.
import { and, eq, inArray, type SQL } from 'drizzle-orm'

import type { Database } from './client.ts'

import { countsForPlayers } from './counted-reports.ts'
import { matchAppearances, matches, matchGoals, matchReportedAssists } from './schema.ts'

/** A goal of a match, as far as this rule reads it. */
export type AssistGoal = {
  /** The appearance of who gave it, set also when that row has no player. */
  assistAppearanceId: null | number
  /** The player who gave the assist that stands at the goal. */
  assistPlayerId: null | number
  noAssist: boolean
  ours: boolean
  ownGoal: boolean
  penalty: boolean
}

/** The assists of a player in a match that count beside those at the goals. */
export type ExtraAssists = { assists: number; matchId: number; playerId: number }

/**
 * How many assists of each player count beside those at the goals of one match. The editors go
 * first: a player counts the highest of his assists at the goals and his reported number,
 * never both, so only what the report has more counts here. That can only be at an open goal:
 * a goal of ours that can have an assist (no own goal, no penalty) and has nobody as the giver
 * and no "Geen assist". So with every such goal filled in, nothing counts here, and a match
 * never has more assists than such goals. When more players have more than there are open
 * goals, we can't know whose they are, and nothing counts here; one player alone counts as many
 * as there are open goals.
 */
export function extraAssistsOf(
  goals: readonly AssistGoal[],
  reported: readonly { assists: number; playerId: number }[],
): Map<number, number> {
  const open = goals.filter(
    (goal) => goal.ours && !goal.ownGoal && !goal.penalty && !goal.noAssist && goal.assistAppearanceId === null,
  ).length
  const found = reported.flatMap(({ assists, playerId }) => {
    const atGoals = goals.filter((goal) => goal.ours && !goal.ownGoal && goal.assistPlayerId === playerId).length
    const more = Math.min(assists - atGoals, open)

    return more > 0 ? [[playerId, more] as const] : []
  })

  return found.reduce((total, [, more]) => total + more, 0) > open ? new Map() : new Map(found)
}

/**
 * The extra assists (`extraAssistsOf`) in the matches that count for our players
 * (`countsForPlayers`) and fit `where`, a condition on `matches`. Only a player in the report
 * of the match has any. Two queries, and one when no match has a reported assist.
 */
export async function readExtraAssists(db: Pick<Database, 'select'>, where?: SQL): Promise<ExtraAssists[]> {
  const reported = await db
    .select({
      assists: matchReportedAssists.assists,
      matchId: matchReportedAssists.matchId,
      playerId: matchReportedAssists.playerId,
    })
    .from(matchReportedAssists)
    .innerJoin(matches, and(eq(matches.id, matchReportedAssists.matchId), countsForPlayers()))
    .innerJoin(
      matchAppearances,
      and(
        eq(matchAppearances.matchId, matchReportedAssists.matchId),
        eq(matchAppearances.playerId, matchReportedAssists.playerId),
        eq(matchAppearances.ours, true),
      ),
    )
    .where(where)

  if (reported.length === 0) {
    return []
  }

  const goals = await db
    .select({
      assistAppearanceId: matchGoals.assistAppearanceId,
      assistPlayerId: matchAppearances.playerId,
      matchId: matchGoals.matchId,
      noAssist: matchGoals.noAssist,
      ours: matchGoals.ours,
      ownGoal: matchGoals.ownGoal,
      penalty: matchGoals.penalty,
    })
    .from(matchGoals)
    .leftJoin(matchAppearances, eq(matchAppearances.id, matchGoals.assistAppearanceId))
    .where(inArray(matchGoals.matchId, [...new Set(reported.map((row) => row.matchId))]))
  return [...new Set(reported.map((row) => row.matchId))].flatMap((matchId) => {
    const extra = extraAssistsOf(
      goals.filter((goal) => goal.matchId === matchId),
      reported.filter((row) => row.matchId === matchId),
    )

    return [...extra].map(([playerId, assists]) => ({ assists, matchId, playerId }))
  })
}
