import type { Database } from '@fansite/db/client'
import type { Match, MatchChange, MatchEdit, MatchGoal } from '@fansite/db/schema'

import { updateHalfTimeFromGoals } from '@fansite/db/half-time-from-goals'
import { type ChangeOutcome, decideChange } from '@fansite/db/match-changes'
import {
  type ConflictOutcome,
  decideConflict,
  oldSiteGoalsReason,
  partLabels,
  secondSourceOf,
} from '@fansite/db/match-conflicts'
import { readMatchContents } from '@fansite/db/match-contents'
import {
  describeEntryFacts,
  describeEntryGoals,
  describeEntryKickoff,
  describeEntryResult,
  dropHalfTimeThatNoLongerFits,
  encodeGoals,
  encodeMatch,
  goalFieldsOf,
  markedParts,
  type MatchPart,
  refreshSnapshot,
  removeEntry,
} from '@fansite/db/match-edits'
import { mayHaveRecord, phaseOf, type RecordGoal, selectRecordGoals } from '@fansite/db/match-records'
import { applyOpponentChoices } from '@fansite/db/opponent-choices'
import { listWikipediaPages } from '@fansite/db/queries'
import { linkMatchToReferee } from '@fansite/db/referees'
import {
  adminUsers,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  players,
  stadiumNames,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { shownPlayerName } from '@fansite/db/shown-name'
import { listAdminStadiums } from '@fansite/db/stadium-admin'
import { hasStadiumBesideText, linkMatchToStadium } from '@fansite/db/stadiums'
import { storeCompleteness } from '@fansite/db/store-completeness'
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, min, or } from 'drizzle-orm'

import type { EntryGoal, MatchEntry, SquadPlayer } from './match-form'

import { lacksResult } from '../matches'
import { accountName } from './account-name'
import { recordAction } from './audit-log'
import { lacksOf } from './match-lacks'
import { listRecordsToCheck } from './match-records'
import { listAdminReferees } from './referees'
import { stadiumChoices } from './stadiums'

// Writing the matches in the admin: the list, the one match an editor fills in, and the two
// changes, the entry and removing it. The entry is written into `matches` and `match_goals`,
// where every page reads it, and `match_edits` marks the parts that are the editors' and keeps
// the match as it was before the first entry (see `match-edits.ts` in the database package).
// An entry and its row in the log of the admin are one transaction, so there is no entry
// without a row and no row without an entry.

/** The match an editor opens, with its goals, its marker and the players to choose from. */
export type AdminMatch = NonNullable<Awaited<ReturnType<typeof findMatch>>>

/** One match as the list shows it, with the parts the editors hold. */
export type AdminMatchRow = Awaited<ReturnType<typeof listAdminMatches>>['rows'][number]

/** A difference between Wikipedia and an entry of the editors that waits for a decision. */
export type Difference = MatchChange & { part: MatchPart }

/**
 * A change of Wikipedia that the importer holds back, because it looks suspicious: it has no
 * `part`, and the match, the goals and the log stay as they are until a person decides.
 */
export type HeldChange = MatchChange & { matchId: number; part: null }

/** What removing an entry did: it is gone, there was none, or there is no such match. */
export type RemoveOutcome = 'done' | 'missing' | 'none'

/** What an entry did. */
export type SaveOutcome = { parts: MatchPart[]; status: 'saved' } | { status: 'missing' } | { status: 'unchanged' }

/** How many of something wait, and the seasons they are in, the newest first. */
type Waiting = { seasons: string[]; total: number }

/**
 * The changes of Wikipedia that the importer holds back, in all seasons: how many, and the
 * seasons they are in, the newest first. The start page tells the number and links to a season
 * in the list. A difference with an entry of the editors is not one of them
 * (`countWaitingDifferences`).
 */
export async function countHeldChanges(db: Pick<Database, 'select'>): Promise<{ seasons: string[]; total: number }> {
  const found = await db
    .select({ season: matchChanges.season, total: count() })
    .from(matchChanges)
    .where(and(eq(matchChanges.status, 'pending'), isNull(matchChanges.part), isNotNull(matchChanges.matchId)))
    .groupBy(matchChanges.season)

  return {
    seasons: found
      .map((row) => row.season)
      .sort()
      .reverse(),
    total: found.reduce((sum, row) => sum + row.total, 0),
  }
}

/**
 * The differences that wait for a decision, in all seasons, those from the archive of the
 * Fansite apart from those with Wikipedia (#2868). The start page tells each number and links
 * to a season in the list.
 */
export async function countWaitingDifferences(
  db: Pick<Database, 'select'>,
): Promise<{ fansite: Waiting; wikipedia: Waiting }> {
  const found = await db
    .select({ reason: matchChanges.reason, season: matchChanges.season, total: count() })
    .from(matchChanges)
    .where(and(eq(matchChanges.status, 'pending'), isNotNull(matchChanges.part), isNotNull(matchChanges.matchId)))
    .groupBy(matchChanges.season, matchChanges.reason)
  const waiting = (rows: typeof found): Waiting => ({
    seasons: [...new Set(rows.map((row) => row.season))].sort().reverse(),
    total: rows.reduce((sum, row) => sum + row.total, 0),
  })

  return {
    fansite: waiting(found.filter((row) => isFromFansite(row.reason))),
    wikipedia: waiting(found.filter((row) => !isFromFansite(row.reason))),
  }
}

/**
 * An editor decides a difference: Wikipedia is taken over for the part, or the entry stays.
 * This is the code the command `import:changes` uses too (`decideConflict`), in one
 * transaction with its line in the log.
 */
export async function decideDifference(
  db: Database,
  userId: number,
  id: number,
  kind: 'keep' | 'take-over',
  reason: string | undefined,
  now = new Date(),
): Promise<ConflictOutcome> {
  return db.transaction((transaction) =>
    decideConflict(transaction, id, { kind, reason, resolution: 'person', userId }, now),
  )
}

/**
 * An editor decides a change that Wikipedia holds back: Wikipedia is taken over (the match
 * and its goals change, or the match goes), or the match stays as it is. This is the code the
 * command `import:changes` uses too (`decideChange`), in one transaction with its line in the
 * log.
 */
export async function decideHeldChange(
  db: Database,
  userId: number,
  id: number,
  kind: 'keep' | 'take-over',
  reason: string | undefined,
  now = new Date(),
  // What goes with a removed match that the editor saw and agreed to (`contentsToken`).
  confirmed?: string,
): Promise<ChangeOutcome> {
  return db.transaction((transaction) => decideChange(transaction, id, { confirmed, kind, reason, userId }, now))
}

/** The difference with this number if it waits, or undefined. */
export async function findDifference(db: Pick<Database, 'select'>, id: number): Promise<Difference | undefined> {
  const [change] = await db
    .select()
    .from(matchChanges)
    .where(and(eq(matchChanges.id, id), eq(matchChanges.status, 'pending'), isNotNull(matchChanges.part)))

  return change === undefined || change.part === null ? undefined : { ...change, part: change.part }
}

/** The held change with this number if it waits, or undefined. */
export async function findHeldChange(db: Pick<Database, 'select'>, id: number): Promise<HeldChange | undefined> {
  const [change] = await db
    .select()
    .from(matchChanges)
    .where(and(eq(matchChanges.id, id), eq(matchChanges.status, 'pending'), isNull(matchChanges.part)))

  return change === undefined || change.part !== null || change.matchId === null
    ? undefined
    : { ...change, matchId: change.matchId, part: null }
}

/** The match with this number, for the form, or `undefined` for none. */
export async function findMatch(db: Pick<Database, 'select'>, id: number) {
  const [match] = await db.select().from(matches).where(eq(matches.id, id))

  if (match === undefined) {
    return undefined
  }

  const goals = await selectRecordGoals(db).where(eq(matchGoals.matchId, id)).orderBy(asc(matchGoals.id))
  const [edit] = await db
    .select({ editedByName: accountName(adminUsers), row: matchEdits })
    .from(matchEdits)
    .innerJoin(adminUsers, eq(matchEdits.editedBy, adminUsers.id))
    .where(eq(matchEdits.matchId, id))
  const squad: SquadPlayer[] = await db
    .select({
      id: players.id,
      name: shownPlayerName(),
      personId: players.personId,
      sourceName: players.sourceName,
      wikipediaPage: players.wikipediaPage,
    })
    .from(players)
    .where(eq(players.season, match.season))
    .orderBy(asc(shownPlayerName()))

  const [record] = await db
    .select({ status: matchRecords.status })
    .from(matchRecords)
    .where(eq(matchRecords.matchId, id))

  return {
    contents: (await readMatchContents(db, [id])).get(id),
    differences: await waitingDifferences(db, id),
    edit: edit === undefined ? undefined : { ...edit.row, editedByName: edit.editedByName },
    goals,
    // A match with a record has its goals in the record: the form of the match shows them only.
    hasRecord: record !== undefined,
    held: await waitingHeldChanges(db, id),
    match,
    pages: await listWikipediaPages(db, match.season),
    referees: (await listAdminReferees(db)).map((referee) => referee.name),
    squad,
    stadiumBesideText: await hasStadiumBesideText(db, id),
    stadiums: stadiumChoices(await listAdminStadiums(db)),
  }
}

/** When the held-back change of Wikipedia that has waited longest was first seen. */
export async function oldestHeldChange(db: Pick<Database, 'select'>): Promise<Date | undefined> {
  const [row] = await db
    .select({ at: min(matchChanges.firstSeenAt) })
    .from(matchChanges)
    .where(and(eq(matchChanges.status, 'pending'), isNull(matchChanges.part), isNotNull(matchChanges.matchId)))

  return row?.at ?? undefined
}

/** Whether a difference comes from the archive of the Fansite, and so not from Wikipedia. */
const isFromFansite = (reason: string) => reason === oldSiteGoalsReason || secondSourceOf(reason) === 'oude-fansite'

/**
 * The matches of a season for the list, in the order of the season. `lacksResult` says that a
 * match has no result two hours after its kick-off (as the pages of visitors have it), and
 * `lacks` what it still lacks (`lacksOf`), in the current season more than in an older one.
 * `edited` says which parts the editors hold. Of the differences that wait for a decision,
 * `differs` counts those where Wikipedia says something else and `differsElsewhere` those from
 * the archive of the Fansite of 1997 to 2006 (issue 2856). `held` says how many changes
 * of Wikipedia the importer holds back for the match. `recordStatus` is the status of its
 * match record (none for a match without one), `recordable` that the match can have a record,
 * `live` that the match is being played, and `recordToCheck` that a record
 * that is `klaar` is not right any more.
 */
export async function listAdminMatches(db: Database, season: string, now: Date) {
  const found = await db
    .select({
      afterNinetyAgainst: matches.afterNinetyAgainst,
      afterNinetyFor: matches.afterNinetyFor,
      attendance: matches.attendance,
      competition: matches.competition,
      dateText: matches.dateText,
      extraTime: matches.extraTime,
      goalsAgainst: matches.goalsAgainst,
      goalsFor: matches.goalsFor,
      halfTimeAgainst: matches.halfTimeAgainst,
      halfTimeFor: matches.halfTimeFor,
      home: matches.home,
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      matchDate: matches.matchDate,
      opponent: matches.opponent,
      penaltiesAgainst: matches.penaltiesAgainst,
      penaltiesFor: matches.penaltiesFor,
      recordStatus: matchRecords.status,
      round: matches.round,
      status: matches.status,
    })
    .from(matches)
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(eq(matches.season, season))
    .orderBy(asc(matches.matchDate), asc(matches.kickoffAt), asc(matches.id))
  const edits = new Map((await db.select().from(matchEdits)).map((edit) => [edit.matchId, edit]))
  const differing = await db
    .select({ matchId: matchChanges.matchId, reason: matchChanges.reason })
    .from(matchChanges)
    .where(and(eq(matchChanges.season, season), eq(matchChanges.status, 'pending'), isNotNull(matchChanges.part)))
  const holding = await db
    .select({ matchId: matchChanges.matchId })
    .from(matchChanges)
    .where(and(eq(matchChanges.season, season), eq(matchChanges.status, 'pending'), isNull(matchChanges.part)))
  const checking = await listRecordsToCheck(db, found)
  const current = season === seasonOf(now)
  const rows = found.map((match) => {
    const waiting = differing.filter((change) => change.matchId === match.id)
    const elsewhere = waiting.filter((change) => isFromFansite(change.reason)).length
    const facts = {
      ...match,
      differs: waiting.length - elsewhere,
      differsElsewhere: elsewhere,
      held: holding.filter((change) => change.matchId === match.id).length,
      // A record that was `klaar` and is not right any more, such as after a new result.
      recordToCheck: checking.has(match.id),
    }

    return {
      ...facts,
      edited: edits.has(match.id) ? markedParts(edits.get(match.id) as MatchEdit) : [],
      // What the match still lacks, in the one order of `lacksOf`.
      lacks: lacksOf(facts, { current, now }),
      lacksResult: lacksResult(match, now),
      // From the kick-off until the match lacks its result (two hours on), so an old match that
      // was never filled in is not "live" for ever.
      live: phaseOf(match, now) === 'live' && !lacksResult(match, now),
      // A match that is being played can have a record, and says "Live" from its kick-off.
      recordable: mayHaveRecord(match, now),
    }
  })

  return { rows }
}

/**
 * Writes an entry: the parts that differ from what is stored become what the editor entered,
 * marked in `match_edits`, with the match as it was before the first entry. It writes
 * `match.edit` with the reason and what changed in the log, and lets a change of Wikipedia that
 * waited for this match go, since the entry is a newer word than that change. A save that
 * changes nothing stores and logs nothing. `result_set_at` gets the moment of the entry when
 * the result changed.
 */
export async function saveEntry(
  db: Database,
  userId: number,
  id: number,
  entry: MatchEntry,
  reason: string | undefined,
  now = new Date(),
): Promise<SaveOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction.select().from(matches).where(eq(matches.id, id)).for('update')

    if (match === undefined) {
      return { status: 'missing' } as const
    }

    const goals = await selectRecordGoals(transaction).where(eq(matchGoals.matchId, id)).orderBy(asc(matchGoals.id))
    const [edit] = await transaction.select().from(matchEdits).where(eq(matchEdits.matchId, id)).for('update')
    const stadiumBesideText = await hasStadiumBesideText(transaction, id)
    const parts = changedParts(match, goals, entry, stadiumBesideText)

    if (parts.length === 0) {
      return { status: 'unchanged' } as const
    }

    const { facts, kickoff, result } = entry
    // The stadium changes only when the editor changes it: another stadium from the list, or a
    // new text or "Uit de tekst" with none chosen, which both make it follow the text.
    const followsText =
      (facts.stadiumId ?? null) === null &&
      (facts.stadium !== match.stadium || stadiumChanged(match, entry, stadiumBesideText))

    if (parts.includes('kickoff') || parts.includes('result') || parts.includes('facts')) {
      await transaction
        .update(matches)
        .set({
          ...(parts.includes('kickoff') ? kickoff : {}),
          ...(parts.includes('result')
            ? {
                ...result,
                ...dropHalfTimeThatNoLongerFits(match, result),
                // Only a played match has spectators.
                ...(result.status === 'played' ? {} : { attendance: null }),
                resultSetAt: result.status === 'played' ? now : null,
              }
            : {}),
          // The facts come last: the form has checked that only a played match has spectators.
          ...(parts.includes('facts')
            ? { ...facts, stadiumId: followsText ? null : (facts.stadiumId ?? match.stadiumId) }
            : {}),
        })
        .where(eq(matches.id, id))

      if (followsText) {
        await linkMatchToStadium(transaction, id)
      }
      if (parts.includes('facts') && facts.referee !== match.referee) {
        await linkMatchToReferee(transaction, id, match)
      }
    }

    if (parts.includes('goals')) {
      await transaction.delete(matchGoals).where(eq(matchGoals.matchId, id))

      if (entry.goals.length > 0) {
        await transaction.insert(matchGoals).values(
          withNoAssists(keepStoredLinks(goals, entry.goals)).map(({ player, ...goal }) => ({
            ...goal,
            matchId: id,
            sourceName: player,
          })),
        )
        // The goals are new rows, so a choice for a scorer of the opponent goes onto them
        // again, also for a goal that got that name (#2392).
        await applyOpponentChoices(transaction, { matchId: id })
      }

      // The scorers decide whether the squad of the season can be complete (#1675).
      await storeCompleteness(transaction, match.season, undefined, now)
    }

    // A new result or new goals can change the score at half-time that follows from the goals,
    // and the editors see it at once (#2360).
    if (parts.includes('goals') || parts.includes('result')) {
      await updateHalfTimeFromGoals(transaction, { matchId: id })
    }

    const marks = {
      factsEdited: parts.includes('facts') || edit?.factsEdited === true,
      goalsEdited: parts.includes('goals') || edit?.goalsEdited === true,
      kickoffEdited: parts.includes('kickoff') || edit?.kickoffEdited === true,
      resultEdited: parts.includes('result') || edit?.resultEdited === true,
    }
    // A part that is entered again is judged again: what Wikipedia was last recorded to say
    // about it no longer counts.
    const forgotten = {
      ...(parts.includes('facts') ? { reportedFacts: null } : {}),
      ...(parts.includes('goals') ? { reportedGoals: null } : {}),
      ...(parts.includes('kickoff') ? { reportedKickoff: null } : {}),
      ...(parts.includes('result') ? { reportedResult: null } : {}),
    }

    if (edit === undefined) {
      await transaction.insert(matchEdits).values({
        ...marks,
        beforeGoals: encodeGoals(goals),
        beforeMatch: encodeMatch(match),
        editedAt: now,
        editedBy: userId,
        matchId: id,
        reason: reason ?? null,
      })
    } else {
      // A part that comes back after Wikipedia took it over is kept as Wikipedia has it now.
      const newly = parts.filter((part) => !markedParts(edit).includes(part))

      await transaction
        .update(matchEdits)
        .set({
          ...marks,
          ...forgotten,
          ...(newly.length === 0 ? {} : refreshSnapshot(edit, match, goals, newly)),
          editedAt: now,
          editedBy: userId,
          reason: reason ?? null,
        })
        .where(eq(matchEdits.matchId, id))
    }

    // A change that waited for Wikipedia's word on this match is stale: the entry replaces it.
    // A difference with the entry is stale for the parts that are entered again only.
    await transaction
      .update(matchChanges)
      .set({ decidedAt: now, resolution: 'replaced', status: 'rejected' })
      .where(
        and(
          eq(matchChanges.matchId, id),
          eq(matchChanges.status, 'pending'),
          or(isNull(matchChanges.part), inArray(matchChanges.part, parts)),
        ),
      )

    await recordAction(
      transaction,
      {
        action: 'match.edit',
        detail: describeChanges(match, goals, entry, parts, await stadiumLabels(transaction, match)),
        itemId: id,
        reason,
        userId,
      },
      now,
    )

    return { parts, status: 'saved' } as const
  })
}

/**
 * The stored goals as the entry of a match holds them. The form of a match with a record has no
 * goals of its own, so its entry keeps these (see `submitMatch`).
 */
export function storedEntryGoals(goals: RecordGoal[]): EntryGoal[] {
  return goals.map((goal) => ({
    appearanceId: goal.appearanceId,
    assistAppearanceId: goal.assistAppearanceId,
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
  }))
}

/**
 * Takes the entry away: the parts the editors hold go back to what they were before the first
 * entry, the row of `match_edits` goes, and `match.undo` with the reason goes in the log. A
 * part that Wikipedia took over has no marker, and stays. The import reads Wikipedia for the
 * match again at its next run.
 */
export async function undoEntry(
  db: Database,
  userId: number,
  id: number,
  reason: string | undefined,
  now = new Date(),
): Promise<RemoveOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction
      .select({ season: matches.season })
      .from(matches)
      .where(eq(matches.id, id))
      .for('update')

    if (match === undefined) {
      return 'missing'
    }

    const [edit] = await transaction.select().from(matchEdits).where(eq(matchEdits.matchId, id)).for('update')

    if (edit === undefined) {
      return 'none'
    }

    // The goals of a match with a record are the record's: taking the entry away puts the
    // kick-off and the result back, and leaves the goals and their marker, which only taking
    // the record away undoes (see `removeRecord`).
    const [record] = await transaction
      .select({ matchId: matchRecords.matchId })
      .from(matchRecords)
      .where(eq(matchRecords.matchId, id))
    const parts = markedParts(edit).filter((part) => record === undefined || part !== 'goals')

    if (parts.length === 0) {
      return 'none'
    }

    await removeEntry(transaction, record === undefined ? edit : { ...edit, goalsEdited: false })

    if (record !== undefined && edit.goalsEdited) {
      await transaction.insert(matchEdits).values({
        ...edit,
        factsEdited: false,
        kickoffEdited: false,
        reportedFacts: null,
        reportedKickoff: null,
        reportedResult: null,
        resultEdited: false,
      })
    }

    // The goals may be back as they were, and with them the scorers of the season (#1675).
    await storeCompleteness(transaction, match.season, undefined, now)
    await updateHalfTimeFromGoals(transaction, { matchId: id })

    // The differences with the entry have nothing left to decide.
    await transaction
      .update(matchChanges)
      .set({ decidedAt: now, resolution: 'replaced', status: 'rejected' })
      .where(and(eq(matchChanges.matchId, id), eq(matchChanges.status, 'pending'), isNotNull(matchChanges.part)))
    await recordAction(
      transaction,
      {
        action: 'match.undo',
        detail: `Teruggezet: ${parts.map((part) => partLabels[part]).join(', ')}`,
        itemId: id,
        reason,
        userId,
      },
      now,
    )

    return 'done'
  })
}

/** The differences of one match that wait, in the order of the parts of a match. */
export async function waitingDifferences(db: Pick<Database, 'select'>, matchId: number): Promise<Difference[]> {
  const found = await db
    .select()
    .from(matchChanges)
    .where(and(eq(matchChanges.matchId, matchId), eq(matchChanges.status, 'pending'), isNotNull(matchChanges.part)))
    .orderBy(asc(matchChanges.id))

  return found.filter((change): change is Difference => change.part !== null)
}

/** The changes of Wikipedia that are held back for one match, oldest first. */
export async function waitingHeldChanges(db: Pick<Database, 'select'>, matchId: number): Promise<HeldChange[]> {
  const found = await db
    .select()
    .from(matchChanges)
    .where(and(eq(matchChanges.matchId, matchId), eq(matchChanges.status, 'pending'), isNull(matchChanges.part)))
    .orderBy(asc(matchChanges.id))

  return found.map((change) => ({ ...change, matchId, part: null }))
}

/** A kick-off to the minute: the form has no seconds, so a stored second is no difference. */
const minuteOf = (moment: Date | null) => (moment === null ? null : Math.floor(moment.getTime() / 60_000))

/** The parts of the entry that differ from what is stored. */
function changedParts(match: Match, goals: RecordGoal[], entry: MatchEntry, stadiumBesideText: boolean): MatchPart[] {
  const parts: MatchPart[] = []
  const { kickoff, result } = entry

  if (
    minuteOf(match.kickoffAt) !== minuteOf(kickoff.kickoffAt) ||
    match.dateText !== kickoff.dateText ||
    match.matchDate !== kickoff.matchDate
  ) {
    parts.push('kickoff')
  }
  if (
    match.status !== result.status ||
    match.goalsFor !== result.goalsFor ||
    match.goalsAgainst !== result.goalsAgainst ||
    match.extraTime !== result.extraTime ||
    match.penaltiesFor !== result.penaltiesFor ||
    match.penaltiesAgainst !== result.penaltiesAgainst ||
    match.afterNinetyFor !== result.afterNinetyFor ||
    match.afterNinetyAgainst !== result.afterNinetyAgainst
  ) {
    parts.push('result')
  }

  if (!sameGoals(goals, entry.goals)) {
    parts.push('goals')
  }
  if (
    match.attendance !== entry.facts.attendance ||
    match.neutral !== entry.facts.neutral ||
    match.referee !== entry.facts.referee ||
    match.stadium !== entry.facts.stadium ||
    stadiumChanged(match, entry, stadiumBesideText) ||
    match.note !== entry.facts.note
  ) {
    parts.push('facts')
  }

  return parts
}

/** What changed, for the log: each part with the value before and after. */
function describeChanges(
  match: Match,
  goals: MatchGoal[],
  entry: MatchEntry,
  parts: MatchPart[],
  labels: { after: null | string; before: null | string },
): string {
  const lines: string[] = []

  if (parts.includes('kickoff')) {
    lines.push(`Aftrap: ${describeEntryKickoff(match)} → ${describeEntryKickoff(entry.kickoff)}`)
  }
  if (parts.includes('result')) {
    const withClub = { home: match.home, opponent: match.opponent }

    lines.push(`Uitslag: ${describeEntryResult(match)} → ${describeEntryResult({ ...entry.result, ...withClub })}`)
  }
  if (parts.includes('goals')) {
    lines.push(`Doelpunten: ${describeEntryGoals(goals.map(goalFieldsOf))} → ${describeEntryGoals(entry.goals)}`)
  }

  if (parts.includes('facts')) {
    const before = describeEntryFacts({ ...match, stadiumLabel: labels.before })
    const after = describeEntryFacts({ ...entry.facts, stadiumLabel: labels.after })
    const neutralChanged = match.neutral !== entry.facts.neutral

    // Neutral ground has its own line (#1855), so the facts line is only for what else changed.
    if (!neutralChanged || before !== after) {
      lines.push(`Details: ${before} → ${after}`)
    }
    if (neutralChanged) {
      lines.push(`Neutraal terrein ${entry.facts.neutral ? 'aan' : 'uit'}`)
    }
  }

  return lines.join('; ')
}

/** Whether a stored goal is the goal of the entry: its scorer, its time and its kind. */
function isSameGoal(
  stored: Pick<
    RecordGoal,
    'minute' | 'name' | 'ours' | 'ownGoal' | 'penalty' | 'playerId' | 'sourceName' | 'stoppageMinutes'
  >,
  entry: EntryGoal,
) {
  return (
    isSameScorer(stored, entry) &&
    stored.minute === entry.minute &&
    (stored.stoppageMinutes ?? null) === (entry.stoppageMinutes ?? null) &&
    stored.penalty === entry.penalty
  )
}

/**
 * Whether a stored goal and a goal of the entry have the same scorer, for the same team. The
 * form can not give back what the import keeps of a goal: the link of the scorer to his page on
 * Wikipedia, and his name as Wikipedia writes it. So a scorer of ours is the same by his
 * player, and any other scorer by his name in any case.
 */
function isSameScorer(
  stored: Pick<RecordGoal, 'name' | 'ours' | 'ownGoal' | 'playerId' | 'sourceName'>,
  entry: EntryGoal,
) {
  return (
    stored.ours === entry.ours &&
    stored.ownGoal === entry.ownGoal &&
    (stored.playerId === null || entry.playerId === null
      ? stored.playerId === entry.playerId &&
        // The form shows the name of the person, so that name is the same scorer too.
        [stored.sourceName, stored.name].some(
          (name) => name.toLocaleLowerCase('nl') === entry.player.toLocaleLowerCase('nl'),
        )
      : stored.playerId === entry.playerId)
  )
}

/**
 * The goals of the entry, where a goal keeps what the import stored of it while its scorer, its
 * team and whether it is an own goal stay: the link to the page of its scorer, his person and
 * his name as Wikipedia writes it, and the players of its match record (`appearance_id` and
 * `assist_appearance_id`), and the choice "Geen assist" of the editors (#2300). The minute, the
 * added time and a penalty may change. A goal that did
 * not change at all gets its own data first, so two goals of one scorer don't swap.
 */
function keepStoredLinks(stored: RecordGoal[], entry: EntryGoal[]): EntryGoal[] {
  const left = [...stored]
  const found = new Map<EntryGoal, RecordGoal>()

  for (const isMatch of [isSameGoal, isSameScorer]) {
    for (const goal of entry) {
      const at = found.has(goal) ? -1 : left.findIndex((candidate) => isMatch(candidate, goal))

      if (at !== -1) {
        found.set(goal, left.splice(at, 1)[0]!)
      }
    }
  }

  return entry.map((goal) => {
    const kept = found.get(goal)

    return kept === undefined
      ? goal
      : {
          ...goal,
          appearanceId: kept.appearanceId,
          assistAppearanceId: kept.assistAppearanceId,
          // A penalty that becomes a normal goal drops the mark: nobody chose it (#2842).
          noAssist: kept.penalty && !goal.penalty ? false : kept.noAssist,
          // The person the import stored, or else the person of the player the editor chose.
          personId: kept.personId ?? goal.personId ?? null,
          player: kept.sourceName,
          wikipediaPage: kept.wikipediaPage,
        }
  })
}

/** Whether the goals of the entry are the stored goals, in the same order. */
function sameGoals(stored: RecordGoal[], entry: EntryGoal[]) {
  return stored.length === entry.length && stored.every((goal, index) => isSameGoal(goal, entry[index]!))
}

/**
 * Whether the entry changes the stadium. No choice follows the text, so it changes nothing
 * by itself, unless the form showed the stadium as a choice (`hasStadiumBesideText`): then
 * clearing the choice is a change.
 */
function stadiumChanged(match: Match, entry: MatchEntry, stadiumBesideText: boolean): boolean {
  const chosen = entry.facts.stadiumId ?? null

  return chosen === null ? stadiumBesideText : chosen !== match.stadiumId
}

/** The name of the stadium linked to the match before and after the entry, for the log. */
async function stadiumLabels(db: Pick<Database, 'select'>, match: Match) {
  // Read again: the link has been made by now, so this is the stadium after the entry.
  const [after] = await db.select({ stadiumId: matches.stadiumId }).from(matches).where(eq(matches.id, match.id))
  const named = async (stadiumId: null | number) => {
    if (stadiumId === null) {
      return null
    }

    const [row] = await db
      .select({ name: stadiumNames.name })
      .from(stadiumNames)
      .where(eq(stadiumNames.stadiumId, stadiumId))
      .orderBy(desc(stadiumNames.position))
      .limit(1)

    return row?.name ?? null
  }

  return { after: await named(after?.stadiumId ?? null), before: await named(match.stadiumId) }
}

/** The goals with "Geen assist" at every penalty and own goal, which have none (#2842). */
function withNoAssists(goals: EntryGoal[]): EntryGoal[] {
  return goals.map((goal) =>
    goal.penalty || goal.ownGoal ? { ...goal, assistAppearanceId: null, noAssist: true } : goal,
  )
}
