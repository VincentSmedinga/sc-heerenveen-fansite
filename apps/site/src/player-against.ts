import type { Database } from '@fansite/db/client'
import type { ShortGoalFacts } from '@fansite/design-system'

import { readMatchRecord, recordForRules } from '@fansite/db/match-records'
import { matchAppearances, matches, matchGoals } from '@fansite/db/schema'
import { stadiumOnTheDay } from '@fansite/db/stadiums'
import { playedMatch, playerMinutes, recordFinished } from '@fansite/shared/match-record'
import { and, asc, eq, inArray, or, sql } from 'drizzle-orm'
import { cache } from 'react'

import { getDatabase } from './database'
import { shootOutOf } from './match-result'
import { playerCache } from './player-cache'
import { toldGoals } from './scorer-matches'

// What a player did in the matches against us (issue 1545), for the card "Tegen ons" on his
// page. It comes from our own matches: the rows of the opponent that have his person in a
// finished record (#1544), and the goals he scored against us, with or without such a row
// (#2099).

/** One match of the card: what he did for the other club against us. */
export type AgainstMatch = ReturnType<typeof shootOutOf> & {
  /** The club he played for: the opponent of the match. */
  club: string
  competition: string
  /** The day of the match, such as `2007-11-03`. */
  day: string
  /** Whether the match went to extra time. */
  extraTime: boolean
  /** His goals in the match, without own goals, in the order they were scored. */
  goals: readonly ShortGoalFacts[]
  goalsAgainst: number
  goalsFor: number
  /** Whether we played at home: the order of the clubs. `neutral` says another word. */
  home: boolean
  id: number
  /** The minutes he played, when a finished record of the match says so. */
  minutes?: number
  /** Whether the match was played on neutral ground (#1855). */
  neutral: boolean
  round: string
  season: string
  /** The stadium, by its name on the day. */
  stadium?: null | string
}

/**
 * Orders the matches for the list of the card: the newest first, over all the clubs he played
 * for, a match of the same day by its id. Without matches the result is `undefined`, so there
 * is no card.
 */
export function againstNewestFirst(found: readonly AgainstMatch[]): AgainstMatch[] | undefined {
  if (found.length === 0) {
    return undefined
  }

  return found.toSorted((a, b) => b.day.localeCompare(a.day) || b.id - a.id)
}

/** What a match of the card takes from the match itself. */
const matchColumns = {
  club: matches.opponent,
  competition: matches.competition,
  day: matches.matchDate,
  extraTime: matches.extraTime,
  goalsAgainst: matches.goalsAgainst,
  goalsFor: matches.goalsFor,
  home: matches.home,
  id: matches.id,
  neutral: matches.neutral,
  penaltiesAgainst: matches.penaltiesAgainst,
  penaltiesFor: matches.penaltiesFor,
  round: matches.round,
  season: matches.season,
  stadium: stadiumOnTheDay,
}

/**
 * The matches of a person against us, each once: the played matches in which a row of the
 * opponent has his person, the record is finished (`recordFinished`) and he played
 * (`playedMatch`: a substitute who stayed on the bench does not count), and the played matches
 * in which he scored against us, whether or not we know the line-up or the record is finished.
 * A goal is his by its `person_id` or by the row of the opponent that has his person; an own
 * goal is not. The score after a goal follows the rule under a top scorer (`toldGoals`). It
 * throws when the database fails, and the block that asks logs it and leaves the card out.
 */
export async function readAgainstMatches(personId: number, db: Database = getDatabase().db): Promise<AgainstMatch[]> {
  const lineups = await db
    .select({ appearanceId: matchAppearances.id, ...matchColumns })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(and(eq(matchAppearances.personId, personId), eq(matchAppearances.ours, false), eq(matches.status, 'played')))
  const appearanceIds = lineups.map((row) => row.appearanceId)
  const scoredIn = await db
    .selectDistinct(matchColumns)
    .from(matchGoals)
    .innerJoin(matches, eq(matches.id, matchGoals.matchId))
    .where(
      and(
        eq(matches.status, 'played'),
        eq(matchGoals.ours, false),
        eq(matchGoals.ownGoal, false),
        or(
          eq(matchGoals.personId, personId),
          appearanceIds.length === 0 ? undefined : inArray(matchGoals.appearanceId, appearanceIds),
        ),
      ),
    )
  const minutesPerMatch = new Map<number, number>()
  const found = new Map<number, (typeof scoredIn)[number]>()

  for (const row of lineups) {
    const stored = await readMatchRecord(db, row.id)

    if (stored === undefined) {
      continue
    }

    const record = recordForRules(stored)

    if (!recordFinished(record) || !playedMatch(record, row.appearanceId)) {
      continue
    }

    const minutes = playerMinutes(record, row, row.appearanceId)

    if (minutes === undefined) {
      continue
    }

    minutesPerMatch.set(row.id, minutes)
    found.set(row.id, row)
  }

  for (const row of scoredIn) {
    found.set(row.id, row)
  }

  if (found.size === 0) {
    return []
  }

  // The goals of both clubs, which the score after a goal needs, in the order of the page of a
  // match (`findRecordedMatch`, `selectPublicMatches`).
  const goals = await db
    .select({
      appearanceId: matchGoals.appearanceId,
      matchId: matchGoals.matchId,
      minute: matchGoals.minute,
      ours: matchGoals.ours,
      ownGoal: matchGoals.ownGoal,
      penalty: matchGoals.penalty,
      personId: matchGoals.personId,
      stoppageMinutes: matchGoals.stoppageMinutes,
    })
    .from(matchGoals)
    .where(inArray(matchGoals.matchId, [...found.keys()]))
    .orderBy(
      asc(sql`${matchGoals.minute} is null`),
      asc(matchGoals.minute),
      asc(sql`coalesce(${matchGoals.stoppageMinutes}, 0)`),
      asc(matchGoals.id),
    )
  const his = new Set(appearanceIds)

  return [...found.values()].map((match) => {
    const inOrder = goals.filter((goal) => goal.matchId === match.id)
    const own = inOrder.filter(
      (goal) =>
        !goal.ours &&
        !goal.ownGoal &&
        (goal.personId === personId || (goal.appearanceId !== null && his.has(goal.appearanceId))),
    )
    const minutes = minutesPerMatch.get(match.id)

    return {
      club: match.club,
      competition: match.competition,
      day: match.day,
      extraTime: match.extraTime,
      goals: toldGoals(match, inOrder, own),
      goalsAgainst: match.goalsAgainst ?? 0,
      goalsFor: match.goalsFor ?? 0,
      home: match.home,
      id: match.id,
      neutral: match.neutral,
      ...(minutes === undefined ? {} : { minutes }),
      round: match.round,
      season: match.season,
      stadium: match.stadium,
      ...shootOutOf(match),
    }
  })
}

const keptAgainstMatches = playerCache((personId) => readAgainstMatches(Number(personId)))

/** The matches of a person against us, kept in memory for a while (`player-cache.ts`). */
export const loadAgainstMatches = cache((personId: number) => keptAgainstMatches(String(personId)))
