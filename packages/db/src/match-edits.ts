import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'
import { formatTime } from '@fansite/shared/time'
import { eq, inArray } from 'drizzle-orm'

// What the editors filled in of a match (`match_edits`): the four parts of a match they can
// enter, the match and its goals as they were before the first entry, and putting that back.
// The site writes the entries; the importer reads the markers and clears them (see the
// importer's `edited-matches.ts`).
import type { Database } from './client.ts'
import type { Match, MatchEdit, MatchGoal, MatchPart, NewMatchGoal } from './schema.ts'

import { applyOpponentChoices } from './opponent-choices.ts'
import { linkMatchToReferee } from './referees.ts'
import { matchEdits, matches, matchGoals, matchParts, players } from './schema.ts'
import { isNeutralMatch, linkMatchToStadium } from './stadiums.ts'

export { matchParts }
export type { MatchPart }

/** The facts of one match, for a judgement and a line of text. */
export type FactsFields = Pick<Match, 'attendance' | 'note' | 'referee' | 'stadium'> & {
  neutral?: boolean
  stadiumId?: null | number
  stadiumLabel?: null | string
}

/** The goals that are stored, as the comparison needs them. */
export type GoalFields = Pick<MatchGoal, 'minute' | 'ours' | 'ownGoal' | 'penalty' | 'playerId' | 'stoppageMinutes'> & {
  /** The name as the source wrote it, which is what the log and a comparison keep. */
  player: string
}

/**
 * The goal as `before_goals` keeps it: a row of `match_goals` without its numbers. The name of
 * the source stays under `player`, the name of the column, because stored snapshots have it so.
 */
export type GoalSnapshot = Omit<NewMatchGoal, 'id' | 'matchId' | 'sourceName'> & { player: string }

/** The kick-off of one match, for a judgement and a line of text. */
export type KickoffFields = Pick<Match, 'dateText' | 'kickoffAt' | 'matchDate'>

/**
 * The fields of a match that `before_match` keeps, with the moments as ISO text. The facts are
 * left out of a snapshot that was made before the facts could be entered.
 */
export type MatchSnapshot = {
  afterNinetyAgainst: null | number
  afterNinetyFor: null | number
  attendance?: null | number
  dateText: null | string
  extraTime: boolean
  goalsAgainst: null | number
  goalsFor: null | number
  kickoffAt: null | string
  matchDate: string
  neutral?: boolean
  note?: null | string
  penaltiesAgainst: null | number
  penaltiesFor: null | number
  referee?: null | string
  resultSetAt: null | string
  stadium?: null | string
  stadiumId?: null | number
  status: Match['status']
}

/** The result of one match, for a judgement and a line of text. */
export type ResultFields = Pick<
  Match,
  | 'afterNinetyAgainst'
  | 'afterNinetyFor'
  | 'extraTime'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'opponent'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'status'
>

type Writer = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/**
 * Clears the markers of these parts, and what the importer reported of them, and removes the
 * row when no part is left. Returns the parts that are still marked.
 */
export async function clearParts(db: Pick<Database, 'delete' | 'update'>, edit: MatchEdit, parts: MatchPart[]) {
  const left = markedParts(edit).filter((part) => !parts.includes(part))

  if (left.length === 0) {
    await db.delete(matchEdits).where(eq(matchEdits.matchId, edit.matchId))

    return left
  }

  await db
    .update(matchEdits)
    .set({
      ...(parts.includes('facts') ? { factsEdited: false, reportedFacts: null } : {}),
      ...(parts.includes('goals') ? { goalsEdited: false, reportedGoals: null } : {}),
      ...(parts.includes('kickoff') ? { kickoffEdited: false, reportedKickoff: null } : {}),
      ...(parts.includes('result') ? { reportedResult: null, resultEdited: false } : {}),
    })
    .where(eq(matchEdits.matchId, edit.matchId))

  return left
}

/**
 * The facts as a line: `toeschouwers 12.345, scheidsrechter Bas Nijhuis, stadion Abe Lenstra,
 * opmerking geen`.
 */
export function describeEntryFacts(facts: FactsFields): string {
  return [
    `toeschouwers ${facts.attendance === null ? 'geen' : formatNumber(facts.attendance)}`,
    `scheidsrechter ${facts.referee ?? 'geen'}`,
    `stadion ${facts.stadium ?? 'geen'}`,
    ...(facts.stadiumLabel === undefined || facts.stadiumLabel === null
      ? []
      : [`gekoppeld stadion ${facts.stadiumLabel}`]),
    `opmerking ${facts.note ?? 'geen'}`,
  ].join(', ')
}

/** The goals as a line: `12’ Van Bergen, 45+1’ Meijer (tegenstander, eigen doelpunt)`. */
export function describeEntryGoals(goals: GoalFields[]): string {
  if (goals.length === 0) {
    return 'geen doelpunten'
  }

  return goals
    .map((goal) => {
      const notes = [
        goal.ours ? undefined : 'tegenstander',
        goal.ownGoal ? 'eigen doelpunt' : undefined,
        goal.penalty ? 'strafschop' : undefined,
      ].filter((note) => note !== undefined)

      const minute =
        goal.minute === null ? '' : `${goal.minute}${goal.stoppageMinutes === null ? '' : `+${goal.stoppageMinutes}`}’ `

      return `${minute}${goal.player}${notes.length === 0 ? '' : ` (${notes.join(', ')})`}`
    })
    .join(', ')
}

/**
 * The kick-off as a line, in Dutch time: `14 november 2026 om 20:00`, or the date as given, or
 * just the day when the match has neither a time nor a text.
 */
export function describeEntryKickoff(match: KickoffFields): string {
  if (match.kickoffAt === null) {
    // A match of the old fansite has a day and no time: write the day out, not `1995-08-27`.
    return (
      match.dateText ??
      new Intl.DateTimeFormat('nl-NL', {
        day: 'numeric',
        month: 'long',
        timeZone: 'Europe/Amsterdam',
        year: 'numeric',
      }).format(new Date(`${match.matchDate}T12:00:00Z`))
    )
  }

  const day = new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
  }).format(match.kickoffAt)

  return `${day} om ${formatTime(match.kickoffAt)}`
}

/** The result as a line, from the side of the home club: `sc Heerenveen 2-1 N.E.C.`. */
export function describeEntryResult(match: ResultFields): string {
  if (match.status === 'scheduled') {
    return 'gepland'
  }
  if (match.status === 'postponed') {
    return 'uitgesteld'
  }
  if (match.status === 'cancelled') {
    return 'geannuleerd'
  }
  if (match.status === 'result_unknown') {
    return 'uitslag onbekend'
  }

  const inClubOrder = (ours: null | number, theirs: null | number) => homeFirst(match.home, ours, theirs).join('–')
  const [first, second] = homeFirst(match.home, 'sc Heerenveen', match.opponent)
  const score = `${first} ${inClubOrder(match.goalsFor ?? 0, match.goalsAgainst ?? 0)} ${second}`
  const extra = [
    match.extraTime ? 'na verlenging' : undefined,
    match.afterNinetyFor === null
      ? undefined
      : `${inClubOrder(match.afterNinetyFor, match.afterNinetyAgainst)} na 90 minuten`,
    match.penaltiesFor === null
      ? undefined
      : `strafschoppen ${inClubOrder(match.penaltiesFor, match.penaltiesAgainst)}`,
  ].filter((part) => part !== undefined)

  return extra.length === 0 ? score : `${score} (${extra.join(', ')})`
}

/** A stored goal as a comparison, a line of the log and a snapshot read it (`player`). */
export function goalFieldsOf<Goal extends Pick<MatchGoal, 'sourceName'>>({ sourceName, ...goal }: Goal) {
  return { ...goal, player: sourceName }
}

const kickoffKeys = ['dateText', 'kickoffAt', 'matchDate'] as const

const factsKeys = ['attendance', 'neutral', 'note', 'referee', 'stadium', 'stadiumId'] as const

const resultKeys = [
  'afterNinetyAgainst',
  'afterNinetyFor',
  'extraTime',
  'goalsAgainst',
  'goalsFor',
  'penaltiesAgainst',
  'penaltiesFor',
  'resultSetAt',
  'status',
] as const

/** The markers of a row of `match_edits`. */
export type EditMarkers = Pick<MatchEdit, 'factsEdited' | 'goalsEdited' | 'kickoffEdited' | 'resultEdited'>

/**
 * What to add to the update of a result so the score at half-time never ends up above it
 * (`matches_half_time_within_the_result`): the score at half-time is emptied when the new
 * result is no longer played, or lower than it. Nothing changes while it fits.
 */
export function dropHalfTimeThatNoLongerFits(
  current: Pick<Match, 'halfTimeAgainst' | 'halfTimeFor'>,
  next: Pick<Match, 'afterNinetyAgainst' | 'afterNinetyFor' | 'goalsAgainst' | 'goalsFor' | 'status'>,
): Record<never, never> | { halfTimeAgainst: null; halfTimeFor: null; halfTimeSource: null } {
  if (current.halfTimeFor === null || current.halfTimeAgainst === null) {
    return {}
  }

  const fits =
    next.status === 'played' &&
    next.goalsFor !== null &&
    next.goalsAgainst !== null &&
    current.halfTimeFor <= (next.afterNinetyFor ?? next.goalsFor) &&
    current.halfTimeAgainst <= (next.afterNinetyAgainst ?? next.goalsAgainst)

  return fits ? {} : { halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null }
}

/** The goals as `before_goals` keeps them, in the order they are shown. */
export function encodeGoals(goals: MatchGoal[]): string {
  return JSON.stringify(
    goals.map((goal): GoalSnapshot => ({
      minute: goal.minute,
      noAssist: goal.noAssist,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: goal.personId,
      player: goal.sourceName,
      playerId: goal.playerId,
      stoppageMinutes: goal.stoppageMinutes,
      wikipediaPage: goal.wikipediaPage,
    })),
  )
}

/** The fields of the match that an entry can change, as `before_match` keeps them. */
export function encodeMatch(match: Match): string {
  const snapshot: MatchSnapshot = {
    afterNinetyAgainst: match.afterNinetyAgainst,
    afterNinetyFor: match.afterNinetyFor,
    attendance: match.attendance,
    dateText: match.dateText,
    extraTime: match.extraTime,
    goalsAgainst: match.goalsAgainst,
    goalsFor: match.goalsFor,
    kickoffAt: match.kickoffAt?.toISOString() ?? null,
    matchDate: match.matchDate,
    neutral: match.neutral,
    note: match.note,
    penaltiesAgainst: match.penaltiesAgainst,
    penaltiesFor: match.penaltiesFor,
    referee: match.referee,
    resultSetAt: match.resultSetAt?.toISOString() ?? null,
    stadium: match.stadium,
    stadiumId: match.stadiumId,
    status: match.status,
  }

  return JSON.stringify(snapshot)
}

/**
 * Writes these goals for the match, in this order. A player that was deleted since is no link
 * any more, as `on delete set null` has it.
 */
export async function insertGoals(
  db: Pick<Database, 'insert' | 'select' | 'update'>,
  matchId: number,
  goals: GoalSnapshot[],
) {
  if (goals.length === 0) {
    return
  }

  const ids = goals.flatMap((goal) => (goal.playerId === null || goal.playerId === undefined ? [] : [goal.playerId]))
  const known = new Set(
    ids.length === 0
      ? []
      : (await db.select({ id: players.id }).from(players).where(inArray(players.id, ids))).map((row) => row.id),
  )

  await db.insert(matchGoals).values(
    goals.map(({ player, ...goal }) => ({
      ...goal,
      matchId,
      playerId:
        goal.playerId !== null && goal.playerId !== undefined && known.has(goal.playerId) ? goal.playerId : null,
      sourceName: player,
    })),
  )
  // The goals are new rows, so a choice for a scorer of the opponent goes onto them again.
  await applyOpponentChoices(db, { matchId })
}

/** Whether the editors hold this part of the match. */
export function isMarked(edit: EditMarkers, part: MatchPart): boolean {
  return part === 'kickoff'
    ? edit.kickoffEdited
    : part === 'result'
      ? edit.resultEdited
      : part === 'goals'
        ? edit.goalsEdited
        : edit.factsEdited
}

/**
 * The columns of `matches` that the marked parts hold, so an import that fills or compares
 * columns leaves them alone. The goals are in another table.
 */
export function lockedFields(edit: EditMarkers | undefined): (keyof Match)[] {
  if (edit === undefined) {
    return []
  }

  return [
    ...(edit.kickoffEdited ? kickoffKeys : []),
    ...(edit.resultEdited ? resultKeys : []),
    ...(edit.factsEdited ? factsKeys : []),
  ]
}

/** The parts of the match the editors still hold, in the order of `matchParts`. */
export function markedParts(edit: EditMarkers): MatchPart[] {
  return matchParts.filter((part) => isMarked(edit, part))
}

/**
 * The part of a match that a column of `matches` belongs to, or undefined for a column that is
 * in no part. `home` goes with the result, whose line names the home club first. The goals are
 * in another table.
 */
export function partOfField(field: string): Exclude<MatchPart, 'goals'> | undefined {
  const has = (keys: readonly string[]) => keys.includes(field)

  if (field === 'home') {
    return 'result'
  }

  return has(kickoffKeys) ? 'kickoff' : has(resultKeys) ? 'result' : has(factsKeys) ? 'facts' : undefined
}

/**
 * The snapshot of `before_match` and `before_goals` with the parts that get a marker again
 * taken from the match as it is now. A part that Wikipedia took over and the editors enter
 * again must go back to what Wikipedia has then, not to what it had before the first entry.
 */
export function refreshSnapshot(edit: MatchEdit, match: Match, goals: MatchGoal[], parts: MatchPart[]) {
  const next = JSON.parse(edit.beforeMatch) as Record<string, unknown>
  const now = JSON.parse(encodeMatch(match)) as Record<string, unknown>

  for (const key of [
    ...(parts.includes('kickoff') ? kickoffKeys : []),
    ...(parts.includes('result') ? resultKeys : []),
    ...(parts.includes('facts') ? factsKeys : []),
  ]) {
    next[key] = now[key]
  }

  return {
    beforeGoals: parts.includes('goals') ? encodeGoals(goals) : edit.beforeGoals,
    beforeMatch: JSON.stringify(next),
  }
}

/**
 * Puts the parts of the match that the editors hold back to what they were before the first
 * entry, and removes the row of `match_edits`. A part without a marker stays as it is: the
 * importer took that over from Wikipedia. The importer reads Wikipedia again at the next run.
 */
export async function removeEntry(db: Writer, edit: MatchEdit) {
  const before = JSON.parse(edit.beforeMatch) as MatchSnapshot
  const parts = markedParts(edit)
  const [stored] = await db
    .select({ home: matches.home, referee: matches.referee, stadium: matches.stadium })
    .from(matches)
    .where(eq(matches.id, edit.matchId))
  const kickoff = {
    dateText: before.dateText,
    kickoffAt: before.kickoffAt === null ? null : new Date(before.kickoffAt),
    matchDate: before.matchDate,
  }
  const result = {
    afterNinetyAgainst: before.afterNinetyAgainst,
    afterNinetyFor: before.afterNinetyFor,
    extraTime: before.extraTime,
    goalsAgainst: before.goalsAgainst,
    goalsFor: before.goalsFor,
    penaltiesAgainst: before.penaltiesAgainst,
    penaltiesFor: before.penaltiesFor,
    resultSetAt: before.resultSetAt === null ? null : new Date(before.resultSetAt),
    status: before.status,
  }

  if (parts.includes('kickoff') || parts.includes('result')) {
    const [current] = await db
      .select({ halfTimeAgainst: matches.halfTimeAgainst, halfTimeFor: matches.halfTimeFor })
      .from(matches)
      .where(eq(matches.id, edit.matchId))

    await db
      .update(matches)
      .set({
        ...(parts.includes('kickoff') ? kickoff : {}),
        ...(parts.includes('result')
          ? { ...result, ...(current === undefined ? {} : dropHalfTimeThatNoLongerFits(current, result)) }
          : {}),
        // Only a played match has spectators (`matches_attendance_in_range_when_played`).
        ...(parts.includes('result') && before.status !== 'played' ? { attendance: null } : {}),
      })
      .where(eq(matches.id, edit.matchId))
  }
  if (parts.includes('facts')) {
    const [now] = await db
      .select({ competition: matches.competition, round: matches.round, status: matches.status })
      .from(matches)
      .where(eq(matches.id, edit.matchId))
    // Only a played match has spectators; the result may have been taken over since.
    const played = parts.includes('result') ? before.status === 'played' : now?.status === 'played'

    await db
      .update(matches)
      .set({
        attendance: played ? (before.attendance ?? null) : null,
        // A snapshot from before the mark existed has none: the rule of the importer gives it.
        neutral: before.neutral ?? (now === undefined ? false : isNeutralMatch(now)),
        note: before.note ?? null,
        referee: before.referee ?? null,
        stadium: before.stadium ?? null,
        // A snapshot from before the stadium could be chosen has no number: use the text.
        stadiumId: before.stadiumId ?? null,
      })
      .where(eq(matches.id, edit.matchId))
  }
  if (parts.includes('kickoff') || parts.includes('result') || parts.includes('facts')) {
    await linkMatchToStadium(db, edit.matchId, stored)
    await linkMatchToReferee(db, edit.matchId, stored)
  }
  if (parts.includes('goals')) {
    await db.delete(matchGoals).where(eq(matchGoals.matchId, edit.matchId))
    await insertGoals(db, edit.matchId, JSON.parse(edit.beforeGoals) as GoalSnapshot[])
  }

  await clearParts(db, edit, parts)
}
