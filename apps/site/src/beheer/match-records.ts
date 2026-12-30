import type { Database } from '@fansite/db/client'
import type { StoredMatchRecord } from '@fansite/db/match-records'
import type { Match, MatchGoal } from '@fansite/db/schema'

import { recordAction } from '@fansite/db/audit-log'
import { updateHalfTimeFromGoals } from '@fansite/db/half-time-from-goals'
import {
  clearParts,
  describeEntryResult,
  encodeGoals,
  encodeMatch,
  type GoalSnapshot,
  insertGoals,
  markedParts,
  refreshSnapshot,
} from '@fansite/db/match-edits'
import {
  mayHaveRecord,
  readMatchRecord,
  readStoredRecords,
  type RecordAppearance,
  type RecordGoal,
  selectRecordGoals,
} from '@fansite/db/match-records'
import { applyOpponentChoices } from '@fansite/db/opponent-choices'
import { linkOpponentPersons } from '@fansite/db/opponent-persons'
import { compareRecordGoals } from '@fansite/db/player-stat-differences'
import {
  clubSquadPlayers,
  matchAppearances,
  matchCards,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  players,
  recordFormationDerived,
  recordPlacesUnknown,
} from '@fansite/db/schema'
import { shownClubPlayerName, shownPlayerName, shownSearchTerm } from '@fansite/db/shown-name'
import { storeCompleteness } from '@fansite/db/store-completeness'
import { homeFirst } from '@fansite/design-system/score'
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, or } from 'drizzle-orm'
import { createHash } from 'node:crypto'

import { shownHalfTime } from '#src/half-time'

import type { RecordContext, RecordPlan } from './record-form'

import {
  dayInWords,
  defaultRole,
  emptyRow,
  emptySide,
  formationValueOf,
  halfTimeValuesOf,
  noAssistChoice,
  otherPlayer,
  playerOf,
  type RecordSquadPlayer,
  type RecordValues,
  type Row,
  type Side,
  unknownAssistChoice,
} from './record-fields'
import { checkRecordForm } from './record-form'

// Reading and writing the match record in the admin: the screen of one match, the record as
// the form fills it, saving it and taking it away. A record and its row in the log of the
// admin are one transaction. The goals of the record are the goals of the match
// (`match_goals`), and saving marks them as the editors' in `match_edits`, so the import
// leaves them alone.

/** Why a record marks the goals as the editors', in `match_edits` and in the log. */
export const recordReason = 'Wedstrijdgegevens'

/** Why the button "Wedstrijd afgelopen" marks the result as the editors', in the log. */
export const finishReason = 'Wedstrijd afgelopen'

/**
 * What the button "Wedstrijd afgelopen" did: the match has its result, or it was not being
 * played any more (`not-live`: the import or an editor was first), or there is no such match.
 */
export type FinishMatchOutcome = 'done' | 'missing' | 'not-live'

/** The match with a record to fill in, with the record and the squad of its season. */
export type RecordScreen = NonNullable<Awaited<ReturnType<typeof findRecordScreen>>>

/** What taking the record away did: it is gone, there was none, or there is no such match. */
export type RemoveRecordOutcome = 'done' | 'missing' | 'none'

/** What saving a record did. */
export type SaveRecordOutcome =
  { status: 'missing' } | { status: 'not-played' } | { status: 'saved' } | { status: 'stale' } | { status: 'unchanged' }

/** A player of the squad of the season, with what the record needs of him. */
type SquadRow = RecordSquadPlayer & { personId: null | number; sourceName: string; wikipediaPage: null | string }

/** A row of `players` as `readSquadRows` reads it, before the number of the day is chosen. */
type StoredSquadRow = SquadRow & { previousShirtNumber: null | number; shirtNumberFrom: null | string }

/**
 * Where the players of a stored record are in the form: the side and the number of the row
 * (`wij-3`), by the id of the row in `match_appearances`.
 */
export function appearancePlaces(stored: Pick<StoredMatchRecord, 'appearances'>): Map<number, string> {
  const counts = { wij: 0, zij: 0 }

  return new Map(
    stored.appearances.map((appearance) => {
      const side = appearance.ours ? 'wij' : 'zij'

      counts[side] += 1

      return [appearance.id, `${side}-${counts[side]}`]
    }),
  )
}

/** The context the checks need for a screen. */
export function contextOf(
  screen: Partial<Pick<RecordScreen, 'record'>> & Pick<RecordContext, 'squad'> & Pick<RecordScreen, 'match'>,
): RecordContext {
  return { match: screen.match, opponentNames: sharedOpponentNames(screen.record), squad: screen.squad }
}

/**
 * The records the editors saved as `klaar` that are no longer right, in all seasons: how many,
 * and the seasons they are in, the newest first. The start page tells the number and links to
 * a season in the list, so a record that lost something is seen without opening the list
 * (issue 1077). A record the import of the old fansite made and nobody saved is not counted:
 * there are hundreds, and each check reads the whole record.
 */
export async function countRecordsToCheck(db: Pick<Database, 'select'>): Promise<{ seasons: string[]; total: number }> {
  const saved = await db
    .select({ id: matchRecords.matchId, recordStatus: matchRecords.status, season: matches.season })
    .from(matchRecords)
    .innerJoin(matches, eq(matchRecords.matchId, matches.id))
    .where(and(eq(matchRecords.status, 'klaar'), isNotNull(matchRecords.savedBy)))
  const wrong = await listRecordsToCheck(db, saved)
  const seasons = new Set(saved.filter((row) => wrong.has(row.id)).map((row) => row.season))

  return { seasons: [...seasons].sort().reverse(), total: wrong.size }
}

/**
 * The line-up of ours in the previous match, for the button that takes it over: the most recent
 * match before this one, by the date of the kick-off and in any season and competition, that
 * has a record with players of ours. On the same day it only counts when its kick-off is
 * earlier. `undefined` when there is none. `label` says which match it was, as the notice does:
 * `Opponent, 3 november 2025`. The squad is the one of this match's season, so a player not
 * in it comes back as Andere speler with his name. A player who left the squad since
 * (`inSquad` off) does not come back: his row keeps its role, without a player or a number, so
 * the editor chooses who took his place (issue 1997).
 */
export async function findPreviousLineUp(
  db: Pick<Database, 'select'>,
  match: Pick<Match, 'id' | 'kickoffAt' | 'matchDate'>,
  squad: readonly RecordSquadPlayer[],
): Promise<undefined | { formatie: RecordValues['formatie']['wij']; label: string; speler: Row[] }> {
  const earlier = or(
    lt(matches.matchDate, match.matchDate),
    match.kickoffAt === null
      ? undefined
      : and(
          eq(matches.matchDate, match.matchDate),
          isNotNull(matches.kickoffAt),
          lt(matches.kickoffAt, match.kickoffAt),
        ),
  )
  const [previous] = await db
    .select({ id: matches.id, matchDate: matches.matchDate, opponent: matches.opponent })
    .from(matches)
    .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(
      and(
        earlier,
        inArray(
          matches.id,
          db.select({ id: matchAppearances.matchId }).from(matchAppearances).where(eq(matchAppearances.ours, true)),
        ),
      ),
    )
    .orderBy(desc(matches.matchDate), desc(matches.kickoffAt), desc(matches.id))
    .limit(1)

  const stored = previous === undefined ? undefined : await readMatchRecord(db, previous.id)

  if (previous === undefined || stored === undefined) {
    return undefined
  }

  // The form's own reading of a stored record: our rows and formation, nothing else.
  const values = valuesOfRecord(stored, [], squad)
  const date = dayInWords(previous.matchDate)

  // The numbers are those of the day of this match, from the squad (`readSquad`,
  // `shirtNumberOn`), not the ones the previous match had: a player whose number changed in
  // between gets the number he wears on this day. A player of the squad without a number, and
  // one who is not in the squad, keep what the previous match had.
  const speler = values.wij.speler.map((row, index) => {
    const own = squad.find((player) => String(player.id) === row.keuze)

    if (own?.inSquad === false) {
      return { ...emptyRow('speler', index), rol: row.rol ?? defaultRole(index) }
    }

    return own === undefined || own.shirtNumber === null ? row : { ...row, rugnummer: String(own.shirtNumber) }
  })

  return { formatie: values.formatie.wij, label: `${previous.opponent}, ${date}`, speler }
}

/**
 * The first season whose meetings still count for the line-up of the opponent: two seasons
 * before the one of the match, as `2024/25` for `2026/27`. `undefined` for a season that is
 * not written as a season.
 */
function firstSeasonOfPrediction(season: string): string | undefined {
  const found = /^(\d{4})\/\d{2}$/u.exec(season)

  if (found === null) {
    return undefined
  }

  const start = Number(found[1]) - 2

  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

/**
 * The names that more than one player of the opponent has in a stored record, with how often:
 * two persons with one name, whose lines had different names of the source (#1697). The checks
 * let such a name stand that often, so saving the record as it is stays possible.
 */
function sharedOpponentNames(stored: StoredMatchRecord | undefined): Map<string, number> {
  const sources = new Map<string, string[]>()

  for (const line of stored?.appearances.filter((one) => !one.ours) ?? []) {
    const name = line.name.toLocaleLowerCase('nl')

    sources.set(name, [...(sources.get(name) ?? []), line.sourceName.toLocaleLowerCase('nl')])
  }

  return new Map(
    [...sources].flatMap(([name, written]) =>
      written.length > 1 && new Set(written).size === written.length ? [[name, written.length] as const] : [],
    ),
  )
}

/** A name as the squad and the record write it, for comparing: no capitals, one space. */
const nameKey = (name: string) => name.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('nl')

/**
 * The line-up of the opponent in the previous meeting with this club, for the button that takes
 * it over (#1543): the most recent earlier match against the club, in any competition, that has
 * a record with players of the opponent, and not more than two seasons before the season of
 * this match. `undefined` when there is none. Where the squad of the club is known (#1541), a
 * player who is not in it any more leaves his place empty, and the place keeps its role as a
 * starter or a substitute, so the editors fill it in. `label` is as in `findPreviousLineUp`.
 */
export async function findPreviousOpponentLineUp(
  db: Pick<Database, 'select'>,
  match: Pick<Match, 'clubId' | 'id' | 'kickoffAt' | 'matchDate' | 'season'>,
): Promise<undefined | { formatie: RecordValues['formatie']['zij']; label: string; speler: Row[] }> {
  const first = firstSeasonOfPrediction(match.season)

  if (match.clubId === null || first === undefined) {
    return undefined
  }

  const earlier = or(
    lt(matches.matchDate, match.matchDate),
    match.kickoffAt === null
      ? undefined
      : and(
          eq(matches.matchDate, match.matchDate),
          isNotNull(matches.kickoffAt),
          lt(matches.kickoffAt, match.kickoffAt),
        ),
  )
  const [previous] = await db
    .select({ id: matches.id, matchDate: matches.matchDate, opponent: matches.opponent })
    .from(matches)
    .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(
      and(
        eq(matches.clubId, match.clubId),
        gte(matches.season, first),
        earlier,
        inArray(
          matches.id,
          db.select({ id: matchAppearances.matchId }).from(matchAppearances).where(eq(matchAppearances.ours, false)),
        ),
      ),
    )
    .orderBy(desc(matches.matchDate), desc(matches.kickoffAt), desc(matches.id))
    .limit(1)

  const stored = previous === undefined ? undefined : await readMatchRecord(db, previous.id)

  if (previous === undefined || stored === undefined) {
    return undefined
  }

  const values = valuesOfRecord(stored, [], [])
  const known = await db
    .select({ name: shownClubPlayerName(), sourceName: clubSquadPlayers.sourceName })
    .from(clubSquadPlayers)
    .where(eq(clubSquadPlayers.clubId, match.clubId))
  const inSquad = new Set(known.flatMap((player) => [nameKey(player.name), nameKey(player.sourceName)]))
  const speler = values.zij.speler.map((row) =>
    inSquad.size === 0 || inSquad.has(nameKey(row.naam ?? ''))
      ? row
      : { ...emptyRow('speler'), rol: row.rol === 'bank' ? 'bank' : 'basis' },
  )

  return { formatie: values.formatie.zij, label: `${previous.opponent}, ${dayInWords(previous.matchDate)}`, speler }
}

/**
 * The match with this number for the record screen: a match that was played has one, and so
 * does a match that is still `scheduled` from the day it is played (`mayHaveRecord`). Any other
 * gives `undefined`, as a match that does not exist. `record` is empty for a match without a
 * record.
 */
export async function findRecordScreen(db: Pick<Database, 'select'>, id: number, now = new Date()) {
  const [match] = await db.select().from(matches).where(eq(matches.id, id))

  if (match === undefined || !mayHaveRecord(match, now)) {
    return undefined
  }

  return {
    goals: await selectRecordGoals(db).where(eq(matchGoals.matchId, id)).orderBy(asc(matchGoals.id)),
    match,
    record: await readMatchRecord(db, id),
    squad: await readSquad(db, match.season, match.matchDate),
  }
}

/**
 * Ends a match that is still being played: the match gets the result the editor confirmed, as
 * an entry of the editors (`match_edits`, like a result they enter in the form of the match),
 * and the log gets `match.edit` with the reason. The match becomes `played`, so the page stops
 * saying "Live" and the usual rules of a record apply. The record itself stays as it is: it is
 * still `bezig` and the editor finishes it. A change of Wikipedia that waited for this match is
 * stale, since the entry is a newer word. If the match is not `scheduled` any more, such as
 * when the import was first, nothing is written.
 */
export async function finishMatch(
  db: Database,
  userId: number,
  id: number,
  result: { goalsAgainst: number; goalsFor: number },
  now = new Date(),
): Promise<FinishMatchOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction.select().from(matches).where(eq(matches.id, id)).for('update')

    if (match === undefined) {
      return 'missing'
    }

    const [record] = await transaction.select().from(matchRecords).where(eq(matchRecords.matchId, id)).for('update')

    if (match.status !== 'scheduled' || record === undefined) {
      return 'not-live'
    }

    const goals = await transaction
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.matchId, id))
      .orderBy(asc(matchGoals.id))
    const [edit] = await transaction.select().from(matchEdits).where(eq(matchEdits.matchId, id)).for('update')

    await transaction
      .update(matches)
      .set({ goalsAgainst: result.goalsAgainst, goalsFor: result.goalsFor, resultSetAt: now, status: 'played' })
      .where(eq(matches.id, id))
    // The goals of the live record and the result are there: the score at half-time follows.
    await updateHalfTimeFromGoals(transaction, { matchId: id })

    if (edit === undefined) {
      await transaction.insert(matchEdits).values({
        beforeGoals: encodeGoals(goals),
        beforeMatch: encodeMatch(match),
        editedAt: now,
        editedBy: userId,
        matchId: id,
        reason: finishReason,
        resultEdited: true,
      })
    } else {
      await transaction
        .update(matchEdits)
        .set({
          editedAt: now,
          editedBy: userId,
          reason: finishReason,
          reportedResult: null,
          resultEdited: true,
          // A part that comes back after Wikipedia took it over is kept as Wikipedia has it.
          ...(markedParts(edit).includes('result') ? {} : refreshSnapshot(edit, match, goals, ['result'])),
        })
        .where(eq(matchEdits.matchId, id))
    }

    await rejectPending(transaction, id, now, ['result'])
    await recordAction(
      transaction,
      {
        action: 'match.edit',
        detail: `Uitslag: ${describeEntryResult({ ...match, ...result, status: 'played' })}`,
        itemId: id,
        reason: finishReason,
        userId,
      },
      now,
    )

    return 'done'
  })
}

/**
 * The pasted values with the kicks of the shoot-out that the record holds: the paste does not
 * read a series (#852), so what is stored stays. A kick points to its player by team and shirt
 * number (or by name for a player without one), since the pasted line-up has other rows; a
 * player who is not in it any more leaves the kick without a player, which the rules say.
 */
export function keepShootout(
  pasted: RecordValues,
  stored: StoredMatchRecord | undefined,
  squad: readonly RecordSquadPlayer[],
): RecordValues {
  if (stored === undefined || stored.shootout.length === 0) {
    return pasted
  }

  const held = valuesOfRecord(stored, [], squad)
  const identityOf = (row: Row | undefined, side: Side) => {
    const player = row === undefined ? undefined : playerOf(row, side, squad)

    return player === undefined
      ? undefined
      : player.shirtNumber === null
        ? `naam:${player.name}`
        : `nummer:${player.shirtNumber}`
  }
  const shirtOf = (values: RecordValues, side: Side, place: string | undefined) =>
    identityOf(place === undefined || place === '' ? undefined : values[side].speler[Number(place) - 1], side)
  const kept = (side: Side): Row[] =>
    held[side].serie.map((kick) => {
      const shirt = shirtOf(held, side, kick.speler)
      const index = shirt === undefined ? -1 : pasted[side].speler.findIndex((row) => identityOf(row, side) === shirt)

      return { ...kick, speler: index === -1 ? '' : String(index + 1) }
    })

  return { ...pasted, wij: { ...pasted.wij, serie: kept('wij') }, zij: { ...pasted.zij, serie: kept('zij') } }
}

/**
 * The matches of a season with a record that is `klaar` but no longer right, such as after
 * Wikipedia changed the result: the list shows them as "Controleer". The records of all the
 * rows are read together, so the number of queries doesn't grow with their number (#2406).
 * Each is checked as the screen of its match reads it (`findRecordScreen`).
 */
export async function listRecordsToCheck(
  db: Pick<Database, 'select'>,
  rows: readonly { id: number; recordStatus: null | string }[],
): Promise<Set<number>> {
  const ids = rows.filter((row) => row.recordStatus === 'klaar').map((row) => row.id)

  if (ids.length === 0) {
    return new Set()
  }

  const [found, goals, stored] = await Promise.all([
    db.select().from(matches).where(inArray(matches.id, ids)),
    selectRecordGoals(db).where(inArray(matchGoals.matchId, ids)).orderBy(asc(matchGoals.id)),
    readStoredRecords(db, ids),
  ])
  const now = new Date()
  const readable = new Map(found.filter((match) => mayHaveRecord(match, now)).map((match) => [match.id, match]))
  const squads = await readSquadRows(db, [...new Set([...readable.values()].map((match) => match.season))])

  return new Set(
    ids.filter((id) => {
      const match = readable.get(id)

      // A record of a match that is no longer played can not be right.
      if (match === undefined) {
        return true
      }

      const squad = squadOn(squads.get(match.season) ?? [], match.matchDate)

      return recordErrors(
        match,
        stored.get(id),
        goals.filter((goal) => goal.matchId === id),
        squad,
      )
    }),
  )
}

/**
 * Marks the goals of a match as the editors' (`match_edits`), so the import leaves them alone.
 * The first time it keeps what the goals were before, so taking the record away can put them
 * back. Call it inside the transaction that holds the lock on the match.
 */
export async function markGoalsEdited(
  db: Pick<Database, 'insert' | 'select' | 'update'>,
  match: Match,
  oldGoals: MatchGoal[],
  userId: number,
  now: Date,
) {
  const [edit] = await db.select().from(matchEdits).where(eq(matchEdits.matchId, match.id)).for('update')

  if (edit === undefined) {
    await db.insert(matchEdits).values({
      beforeGoals: encodeGoals(oldGoals),
      beforeMatch: encodeMatch(match),
      editedAt: now,
      editedBy: userId,
      goalsEdited: true,
      matchId: match.id,
      reason: recordReason,
    })
  } else {
    await db
      .update(matchEdits)
      .set({
        editedAt: now,
        editedBy: userId,
        goalsEdited: true,
        reason: recordReason,
        reportedGoals: null,
        // A part that comes back after Wikipedia took it over is kept as Wikipedia has it.
        ...(edit.goalsEdited ? {} : refreshSnapshot(edit, match, oldGoals, ['goals'])),
      })
      .where(eq(matchEdits.matchId, match.id))
  }
}

/**
 * The squad of a season, as the record needs it: the numbers and the pages of the players.
 * With the day of the match, a player whose number changed in the season
 * (`previous_shirt_number` and `shirt_number_from`, issue 1076) has the number he wore that
 * day: the previous one before the day from which the new one counts, the current one on and
 * after it. The list is in the order of those numbers, players without one last.
 */
export async function readSquad(db: Pick<Database, 'select'>, season: string, matchDate?: string): Promise<SquadRow[]> {
  return squadOn((await readSquadRows(db, [season])).get(season) ?? [], matchDate)
}

/**
 * A short text that says what a stored record holds and which names of the opponent the form
 * shows, which the form carries to the save. A save whose text differs from that of the stored
 * record was opened before someone else saved, or before a player of the opponent got another
 * person (#2356): saving the old name would rename the row. It is refused (see `saveRecord`).
 * A match without a record has `leeg`.
 */
export function recordBasis(stored: StoredMatchRecord | undefined): string {
  if (stored === undefined) {
    return 'leeg'
  }

  const shown = [
    ...stored.appearances.filter((appearance) => !appearance.ours).map((appearance) => appearance.name),
    // The scorers of the opponent: an editor can give one another person too (#2392).
    ...stored.goals.filter((goal) => goal.ours === goal.ownGoal).map((goal) => goal.name),
  ]

  return createHash('sha256')
    .update(storedSignature(stored) + JSON.stringify(shown))
    .digest('hex')
    .slice(0, 24)
}

/**
 * Lets a change of Wikipedia go that waited for these parts of the match or for the match as a
 * whole: the record is a newer word than that change.
 */
export async function rejectPending(
  db: Pick<Database, 'update'>,
  matchId: number,
  now: Date,
  parts: ('goals' | 'kickoff' | 'result')[],
) {
  await db
    .update(matchChanges)
    .set({ decidedAt: now, resolution: 'replaced', status: 'rejected' })
    .where(
      and(
        eq(matchChanges.matchId, matchId),
        eq(matchChanges.status, 'pending'),
        or(isNull(matchChanges.part), inArray(matchChanges.part, parts)),
      ),
    )
}

/**
 * Takes the record away: the rows of the record go, and the goals go back to what they were
 * before the first entry of the goals, so the import follows Wikipedia for them again. It
 * writes `match.undo` with the reason in the log. A player who was added for the record stays
 * in the squad of the season.
 */
export async function removeRecord(
  db: Database,
  userId: number,
  id: number,
  reason: string | undefined,
  now = new Date(),
): Promise<RemoveRecordOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction
      .select({ season: matches.season })
      .from(matches)
      .where(eq(matches.id, id))
      .for('update')

    if (match === undefined) {
      return 'missing'
    }

    const [record] = await transaction.select().from(matchRecords).where(eq(matchRecords.matchId, id)).for('update')

    if (record === undefined) {
      return 'none'
    }

    // The players, their events and the links of the goals go with the record.
    await transaction.delete(matchRecords).where(eq(matchRecords.matchId, id))

    const [edit] = await transaction.select().from(matchEdits).where(eq(matchEdits.matchId, id)).for('update')
    let restored = false

    if (edit?.goalsEdited === true) {
      await transaction.delete(matchGoals).where(eq(matchGoals.matchId, id))
      await insertGoals(transaction, id, JSON.parse(edit.beforeGoals) as GoalSnapshot[])
      await clearParts(transaction, edit, ['goals'])
      restored = true
      // The scorers decide whether the squad of the season can be complete (#1675).
      await storeCompleteness(transaction, match.season, undefined, now)
      await updateHalfTimeFromGoals(transaction, { matchId: id })
    }

    // Without the rows of the record, a choice for a scorer of the opponent counts for his
    // goals again, also where the choice of a row went before it (#2392).
    await applyOpponentChoices(transaction, { matchId: id })
    await rejectPending(transaction, id, now, ['goals'])
    await recordAction(
      transaction,
      {
        action: 'match.undo',
        detail: `Wedstrijdgegevens weggehaald${restored ? '; doelpunten teruggezet' : ''}`,
        itemId: id,
        reason,
        userId,
      },
      now,
    )

    return 'done'
  })
}

/**
 * Saves a record that passed the checks (`checkRecordForm`): the record, its players, events
 * and goals in one transaction, the goals marked as the editors', and a line in the log. A
 * player of ours who is not in the squad of the season gets a row in `players` with the source
 * `wedstrijdgegevens`, or the row with the same name that is there. A save that changes nothing
 * stores and logs nothing, unless the places of the stored record are still to be checked
 * (`recordPlacesUnknown`, `recordFormationDerived`): the save then confirms them (#2201). A
 * change of Wikipedia that waited for the goals is stale: the record replaces it. With `basis`,
 * the text of `recordBasis` of the record the form was opened on, a record that changed since
 * is not overwritten: the outcome is `stale`.
 */
export async function saveRecord(
  db: Database,
  userId: number,
  id: number,
  plan: RecordPlan,
  now = new Date(),
  basis?: string,
): Promise<SaveRecordOutcome> {
  return db.transaction(async (transaction) => {
    const [match] = await transaction.select().from(matches).where(eq(matches.id, id)).for('update')

    if (match === undefined) {
      return { status: 'missing' } as const
    }
    if (!mayHaveRecord(match, now)) {
      return { status: 'not-played' } as const
    }

    const squad = await readSquad(transaction, match.season, match.matchDate)
    const known = plan.appearances.map((player) =>
      player.ours
        ? squad.find((row) =>
            player.squadId === null
              ? [row.name, row.sourceName].some((name) => isSameName(name, player.name))
              : row.id === player.squadId,
          )
        : undefined,
    )
    const stored = await readMatchRecord(transaction, id)

    // The form was opened on an older record: someone else saved since. Saving it would
    // replace what they wrote, without anyone noticing.
    if (basis !== undefined && basis !== recordBasis(stored)) {
      return { status: 'stale' } as const
    }
    // The score at half-time is stored with the match, so it is compared here and not in the
    // signature of the record. The form showed the score the match page shows
    // (`shownHalfTime`), also where nothing is stored: a score that is saved as it was shown
    // changes nothing, so the stored value and its source stay; any other becomes the editors'
    // (#2360).
    const halfTimeFor = plan.halfTime?.for ?? null
    const halfTimeAgainst = plan.halfTime?.against ?? null
    const shown = shownHalfTime({ match, stored: stored })
    const halfTimeChanged =
      (shown?.score.for ?? null) !== halfTimeFor || (shown?.score.against ?? null) !== halfTimeAgainst

    const oldGoals = await selectRecordGoals(transaction).where(eq(matchGoals.matchId, id)).orderBy(asc(matchGoals.id))
    // The form shows the names of the persons; what is stored keeps the names of the sources.
    const sourced = withSourceNames(plan, known, stored, oldGoals)

    // Saving a record whose places are still to check is the check, also without a change.
    const toConfirm =
      stored !== undefined && (recordPlacesUnknown(stored.record) || recordFormationDerived(stored.record))

    if (
      stored !== undefined &&
      !halfTimeChanged &&
      !toConfirm &&
      planSignature(sourced, known) === storedSignature(stored)
    ) {
      return { status: 'unchanged' } as const
    }

    const row = {
      formationOpponent: plan.formations.opponent,
      formationOurs: plan.formations.ours,
      opponentComplete: plan.opponentComplete,
      savedAt: now,
      savedBy: userId,
      source: plan.source,
      status: plan.status,
    }

    if (halfTimeChanged) {
      await transaction
        .update(matches)
        .set({ halfTimeAgainst, halfTimeFor, halfTimeSource: plan.halfTime === null ? null : 'redactie' })
        .where(eq(matches.id, id))
    }

    if (stored === undefined) {
      await transaction.insert(matchRecords).values({ ...row, matchId: id })
    } else {
      await transaction.update(matchRecords).set(row).where(eq(matchRecords.matchId, id))
      // The players of the old record go, with their events. The kicks go too, since a kick
      // without a player would stay behind; the form holds the kicks that stay.
      await transaction.delete(matchShootoutKicks).where(eq(matchShootoutKicks.matchId, id))
      await transaction.delete(matchAppearances).where(eq(matchAppearances.matchId, id))
    }

    const playerIds: (null | number)[] = []
    const appearanceIds: number[] = []
    // The place of each player is the order of the form within his team (#1937).
    const places = { opponent: 0, ours: 0 }

    for (const [index, player] of sourced.appearances.entries()) {
      let playerId = known[index]?.id ?? null

      if (player.ours && playerId === null) {
        const [added] = await transaction
          .insert(players)
          .values({
            searchTerm: searchTermOf(player.sourceName),
            season: match.season,
            shirtNumber: player.shirtNumber,
            source: 'wedstrijdgegevens',
            sourceName: player.sourceName,
          })
          .$returningId()

        playerId = added?.id ?? null
      }

      const [appearance] = await transaction
        .insert(matchAppearances)
        .values({
          captain: player.captain,
          matchId: id,
          ours: player.ours,
          personId: player.personId,
          place: player.ours ? ++places.ours : ++places.opponent,
          playerId,
          shirtNumber: player.shirtNumber,
          sourceName: player.sourceName,
          starter: player.starter,
        })
        .$returningId()

      playerIds.push(playerId)
      appearanceIds.push(appearance?.id ?? 0)
    }

    const appearance = (index: number) => appearanceIds[index] ?? 0

    if (plan.substitutions.length > 0) {
      await transaction.insert(matchSubstitutions).values(
        plan.substitutions.map((substitution) => ({
          appearanceInId: appearance(substitution.in),
          appearanceOutId: appearance(substitution.out),
          matchId: id,
          minute: substitution.minute,
          ours: substitution.ours,
          stoppageMinutes: substitution.stoppageMinutes,
        })),
      )
    }
    if (plan.cards.length > 0) {
      await transaction.insert(matchCards).values(
        plan.cards.map((card) => ({
          appearanceId: appearance(card.appearance),
          kind: card.kind,
          matchId: id,
          minute: card.minute,
          ours: card.ours,
          stoppageMinutes: card.stoppageMinutes,
        })),
      )
    }
    if (plan.incidents.length > 0) {
      await transaction.insert(matchIncidents).values(
        plan.incidents.map((incident) => ({
          appearanceId: appearance(incident.appearance),
          kind: incident.kind,
          matchId: id,
          minute: incident.minute,
          ours: incident.ours,
          stoppageMinutes: incident.stoppageMinutes,
        })),
      )
    }

    if (plan.shootout.length > 0) {
      await transaction.insert(matchShootoutKicks).values(
        plan.shootout.map((kick) => ({
          appearanceId: kick.appearance === null ? null : appearance(kick.appearance),
          matchId: id,
          ours: kick.ours,
          outcome: kick.outcome,
          round: kick.round,
        })),
      )
    }

    // The goals of the match are the goals of the record. A goal that was there keeps the page
    // of its scorer, which the record can not give.
    await transaction.delete(matchGoals).where(eq(matchGoals.matchId, id))

    if (plan.goals.length > 0) {
      await transaction.insert(matchGoals).values(
        sourced.goals.map((goal) => {
          const scorer = goal.appearance === null ? undefined : plan.appearances[goal.appearance]
          const squadRow = goal.appearance === null ? undefined : known[goal.appearance]
          const before = goal.before

          return {
            appearanceId: goal.appearance === null ? null : appearance(goal.appearance),
            assistAppearanceId: goal.assist === null ? null : appearance(goal.assist),
            matchId: id,
            minute: goal.minute,
            noAssist: goal.noAssist,
            ours: goal.ours,
            ownGoal: goal.ownGoal,
            penalty: goal.penalty,
            personId: squadRow?.personId ?? before?.personId ?? null,
            // Only a player of ours has a row in `players`.
            playerId: scorer?.ours === true && goal.appearance !== null ? (playerIds[goal.appearance] ?? null) : null,
            sourceName: goal.sourceName,
            stoppageMinutes: goal.stoppageMinutes,
            wikipediaPage: squadRow?.wikipediaPage ?? before?.wikipediaPage ?? null,
          }
        }),
      )
    }

    // The rows of the opponent were made again, so they get their person again (#1544): by
    // the goal of the record, or by the name.
    await linkOpponentPersons(transaction, { matchId: id })
    // The scorers decide whether the squad of the season can be complete (#1675).
    await storeCompleteness(transaction, match.season, undefined, now)
    // The goals may have changed: the score at half-time from the goals follows (#2360).
    await updateHalfTimeFromGoals(transaction, { matchId: id })
    await markGoalsEdited(transaction, match, oldGoals, userId, now)
    await rejectPending(transaction, id, now, ['goals'])
    await recordAction(
      transaction,
      { action: 'match.edit', detail: describeRecord(plan, match.home), itemId: id, reason: recordReason, userId },
      now,
    )

    // A record that is klaar can show that the goals differ from the squad table of Wikipedia:
    // each difference is kept for the editors, once, until they decide or it is gone (#974).
    if (plan.status === 'klaar') {
      await compareRecordGoals(transaction, match.season, now)
    }

    return { status: 'saved' } as const
  })
}

/** The result of the shoot-out of a match, or `null` when it has none. */
export function seriesOf(match: Pick<Match, 'penaltiesAgainst' | 'penaltiesFor'>) {
  return match.penaltiesFor === null || match.penaltiesAgainst === null
    ? null
    : { against: match.penaltiesAgainst, for: match.penaltiesFor }
}

/**
 * The number a player wore on a day: his previous number before the day from which the current
 * one counts, and the current one on that day and after it, and always when the day is not
 * known or the player has no previous number.
 */
export function shirtNumberOn(
  day: string | undefined,
  player: { previousShirtNumber: null | number; shirtNumber: null | number; shirtNumberFrom: null | string },
): null | number {
  return day !== undefined &&
    player.previousShirtNumber !== null &&
    player.shirtNumberFrom !== null &&
    day < player.shirtNumberFrom
    ? player.previousShirtNumber
    : player.shirtNumber
}

/**
 * The values of the form for the record as it is stored, for the first view of the page. A
 * match without a record gets a line-up of eleven empty rows for us and the goals of the match
 * with the name of their scorers, so the editor only has to choose who played.
 */
export function valuesOfRecord(
  stored: StoredMatchRecord | undefined,
  goals: readonly RecordGoal[],
  squad: readonly RecordSquadPlayer[],
  match?: Match,
): RecordValues {
  // The score the match page shows, also where the database holds none (#2360).
  const shown = match === undefined ? null : shownHalfTime({ match, stored })

  const values: RecordValues = {
    bron: stored?.record.source ?? '',
    formatie: {
      wij: formationValueOf(stored?.record.formationOurs ?? null),
      zij: formationValueOf(stored?.record.formationOpponent ?? null),
    },
    ruststand: halfTimeValuesOf(
      shown === null ? undefined : { halfTimeAgainst: shown.score.against, halfTimeFor: shown.score.for },
    ),
    status: stored?.record.status ?? 'bezig',
    tegenstander: stored?.record.opponentComplete === true ? 'ja' : 'nee',
    wij: emptySide(),
    zij: emptySide(),
  }
  const sideOf = (ours: boolean): Side => (ours ? 'wij' : 'zij')
  const number = (value: null | number) => (value === null ? '' : String(value))
  // Where a stored player is in the form: the side and the number of the row.
  const place = new Map<number, string>()

  if (stored === undefined) {
    values.wij.speler = Array.from({ length: 11 }, () => emptyRow('speler'))
  } else {
    for (const appearance of stored.appearances) {
      const side = sideOf(appearance.ours)
      const own = side === 'wij' ? squad.find((player) => player.id === appearance.playerId) : undefined
      const inSquad = own !== undefined

      values[side].speler.push({
        keuze: side === 'wij' ? (inSquad ? String(appearance.playerId) : otherPlayer) : '',
        naam: inSquad ? '' : appearance.name,
        rol: appearance.captain ? 'aanvoerder' : appearance.starter ? 'basis' : 'bank',
        // A player of the squad with a number on the day has no field Nr., so the form
        // sends none: the value is empty, as the form has it, and a save gives him that number
        // (issue 1996).
        rugnummer:
          appearance.shirtNumber === null || (own !== undefined && own.shirtNumber !== null)
            ? ''
            : String(appearance.shirtNumber),
      })
      place.set(appearance.id, `${side}-${values[side].speler.length}`)
    }
  }

  const ref = (id: null | number) => (id === null ? '' : (place.get(id)?.split('-')[1] ?? ''))
  const refWithSide = (id: null | number) => (id === null ? '' : (place.get(id) ?? ''))
  const moment = (event: { minute: null | number; stoppageMinutes: null | number }): Row => ({
    extra: number(event.stoppageMinutes),
    minuut: event.minute === null ? '' : String(event.minute),
  })

  for (const substitution of stored?.substitutions ?? []) {
    values[sideOf(substitution.ours)].wissel.push({
      ...moment(substitution),
      erin: ref(substitution.appearanceInId),
      eruit: ref(substitution.appearanceOutId),
    })
  }
  for (const card of stored?.cards ?? []) {
    values[sideOf(card.ours)].kaart.push({ ...moment(card), soort: card.kind, speler: ref(card.appearanceId) })
  }
  for (const incident of stored?.incidents ?? []) {
    values[sideOf(incident.ours)].strafschop.push({
      ...moment(incident),
      soort: incident.kind,
      speler: ref(incident.appearanceId),
    })
  }
  // The rounds of each team, in the order they were kicked.
  for (const kick of stored?.shootout ?? []) {
    values[sideOf(kick.ours)].serie.push({ speler: ref(kick.appearanceId), uitkomst: kick.outcome })
  }
  for (const goal of goals) {
    values[sideOf(goal.ours)].doelpunt.push({
      ...moment(goal),
      // A goal without an assist that the editors did not mark is "Onbekend" (#2300). A penalty
      // and an own goal never have one (#2842).
      assist:
        goal.noAssist || goal.penalty || goal.ownGoal
          ? noAssistChoice
          : refWithSide(goal.assistAppearanceId) || unknownAssistChoice,
      naam: goal.appearanceId === null ? goal.name : '',
      soort: goal.ownGoal ? 'eigen' : goal.penalty ? 'strafschop' : 'gewoon',
      speler: refWithSide(goal.appearanceId),
    })
  }

  return values
}

/** The order of the kicks in a signature: the rounds, and in a round our kick first. */
function byKick(a: readonly [boolean, number, ...unknown[]], b: readonly [boolean, number, ...unknown[]]) {
  return a[1] - b[1] || Number(b[0]) - Number(a[0])
}

/** Describes what the record holds for the log: the numbers of each list. */
function describeRecord(plan: RecordPlan, home: boolean) {
  const count = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`

  return [
    `Wedstrijdgegevens (${plan.status})`,
    count(plan.appearances.length, 'speler', 'spelers'),
    count(plan.substitutions.length, 'wissel', 'wissels'),
    count(plan.goals.length, 'doelpunt', 'doelpunten'),
    count(plan.cards.length, 'kaart', 'kaarten'),
    count(plan.incidents.length, 'strafschop', 'strafschoppen'),
    ...(plan.shootout.length === 0 ? [] : [count(plan.shootout.length, 'schot in de serie', 'schoten in de serie')]),
    ...(plan.halfTime === null
      ? []
      : [`ruststand ${homeFirst(home, plan.halfTime.for, plan.halfTime.against).join('-')}`]),
  ].join(', ')
}

/** The plan as a text that two plans share when they store the same rows. */
function planSignature(plan: SourcedPlan, known: readonly (undefined | { id: number })[]) {
  return JSON.stringify({
    appearances: plan.appearances.map((player, index) => [
      player.ours,
      player.ours ? (known[index]?.id ?? `nieuw:${player.sourceName}`) : null,
      player.sourceName,
      player.shirtNumber,
      player.starter,
      player.captain,
    ]),
    cards: plan.cards.map((card) => [card.ours, card.appearance, card.kind, card.minute, card.stoppageMinutes]),
    formations: [plan.formations.ours, plan.formations.opponent],
    goals: plan.goals.map((goal) => [
      goal.ours,
      goal.appearance,
      goal.assist,
      goal.noAssist,
      goal.minute,
      goal.stoppageMinutes,
      goal.sourceName,
      goal.ownGoal,
      goal.penalty,
    ]),
    incidents: plan.incidents.map((incident) => [
      incident.ours,
      incident.appearance,
      incident.kind,
      incident.minute,
      incident.stoppageMinutes,
    ]),
    opponentComplete: plan.opponentComplete,
    shootout: plan.shootout
      .map((kick) => [kick.ours, kick.round, kick.appearance, kick.outcome] as const)
      .toSorted(byKick),
    source: plan.source,
    status: plan.status,
    substitutions: plan.substitutions.map((substitution) => [
      substitution.ours,
      substitution.out,
      substitution.in,
      substitution.minute,
      substitution.stoppageMinutes,
    ]),
  })
}

/** The rows of the squads of some seasons, by season, for `squadOn`. */
async function readSquadRows(db: Pick<Database, 'select'>, seasons: string[]) {
  if (seasons.length === 0) {
    return new Map<string, StoredSquadRow[]>()
  }

  const rows = await db
    .select({
      id: players.id,
      inSquad: players.inSquad,
      name: shownPlayerName(),
      personId: players.personId,
      previousShirtNumber: players.previousShirtNumber,
      searchTerm: shownSearchTerm(),
      season: players.season,
      shirtNumber: players.shirtNumber,
      shirtNumberFrom: players.shirtNumberFrom,
      sourceName: players.sourceName,
      wikipediaPage: players.wikipediaPage,
    })
    .from(players)
    .where(inArray(players.season, seasons))

  const bySeason = new Map<string, StoredSquadRow[]>()

  for (const { season, ...row } of rows) {
    const own = bySeason.get(season) ?? []

    own.push(row)
    bySeason.set(season, own)
  }

  return bySeason
}

/** Whether a stored record has an error: it was `klaar`, and the rules no longer agree. */
function recordErrors(
  match: Match,
  record: StoredMatchRecord | undefined,
  goals: readonly RecordGoal[],
  squad: readonly RecordSquadPlayer[],
) {
  const values = valuesOfRecord(record, goals, squad)

  return Object.keys(checkRecordForm(values, contextOf({ match, record, squad })).errors).length > 0
}

/**
 * The search term of a name, the name without the first given name, as the importer works it
 * out for a player of the squad table (`Joost van Aken` gives `van Aken`).
 */
function searchTermOf(name: string) {
  const words = name.split(/\s+/u).filter((word) => word !== '')

  return words.length < 2 ? words.join(' ') : words.slice(1).join(' ')
}

/** A squad with the numbers of a day, in the order of those numbers (see `readSquad`). */
function squadOn(rows: readonly StoredSquadRow[], matchDate?: string): SquadRow[] {
  return rows
    .map(({ previousShirtNumber, shirtNumberFrom, ...row }) => ({
      ...row,
      shirtNumber: shirtNumberOn(matchDate, { previousShirtNumber, shirtNumber: row.shirtNumber, shirtNumberFrom }),
    }))
    .sort(
      (a, b) =>
        (a.shirtNumber ?? Number.POSITIVE_INFINITY) - (b.shirtNumber ?? Number.POSITIVE_INFINITY) ||
        a.name.localeCompare(b.name, 'nl'),
    )
}

/** Whether two names are one name, whatever the capitals. */
const isSameName = (a: string, b: string) => a.toLocaleLowerCase('nl') === b.toLocaleLowerCase('nl')

/** A plan with, for each line and goal, the name of the source that is stored (#1697). */
type SourcedPlan = Omit<RecordPlan, 'appearances' | 'goals'> & {
  appearances: (RecordPlan['appearances'][number] & { personId: null | number; sourceName: string })[]
  goals: (RecordPlan['goals'][number] & { before: RecordGoal | undefined; sourceName: string })[]
}

/** The stored record as the same text, so a save that changes nothing can be seen. */
function storedSignature(stored: StoredMatchRecord) {
  const place = new Map(stored.appearances.map((appearance, index) => [appearance.id, index]))
  const at = (id: null | number) => (id === null ? null : (place.get(id) ?? null))

  return JSON.stringify({
    appearances: stored.appearances.map((appearance) => [
      appearance.ours,
      appearance.ours ? appearance.playerId : null,
      appearance.sourceName,
      appearance.shirtNumber,
      appearance.starter,
      appearance.captain,
    ]),
    cards: stored.cards.map((card) => [card.ours, at(card.appearanceId), card.kind, card.minute, card.stoppageMinutes]),
    formations: [stored.record.formationOurs, stored.record.formationOpponent],
    goals: stored.goals.map((goal) => [
      goal.ours,
      at(goal.appearanceId),
      at(goal.assistAppearanceId),
      goal.noAssist,
      goal.minute,
      goal.stoppageMinutes,
      goal.sourceName,
      goal.ownGoal,
      goal.penalty,
    ]),
    incidents: stored.incidents.map((incident) => [
      incident.ours,
      at(incident.appearanceId),
      incident.kind,
      incident.minute,
      incident.stoppageMinutes,
    ]),
    opponentComplete: stored.record.opponentComplete,
    shootout: stored.shootout
      .map((kick) => [kick.ours, kick.round, at(kick.appearanceId), kick.outcome] as const)
      .toSorted(byKick),
    source: stored.record.source,
    status: stored.record.status,
    substitutions: stored.substitutions.map((substitution) => [
      substitution.ours,
      at(substitution.appearanceOutId),
      at(substitution.appearanceInId),
      substitution.minute,
      substitution.stoppageMinutes,
    ]),
  })
}

/**
 * The plan with the names the rows keep. The form shows the name of the person, so a line that
 * was stored keeps its name of the source and its person: a line of ours is found by its
 * player, every other line by a name (that of the source or the one shown), first with the
 * same shirt number. A new line of a player of the squad takes the name of the source of his
 * row, and any other new line the name that was typed. A goal that was there keeps its name of
 * the source too: it is the stored goal of the same side, minute and kind with the same name
 * or the same scorer, and else the stored goal of that side with that name or scorer.
 */
function withSourceNames(
  plan: RecordPlan,
  known: readonly (SquadRow | undefined)[],
  stored: StoredMatchRecord | undefined,
  oldGoals: readonly RecordGoal[],
): SourcedPlan {
  const left = [...(stored?.appearances ?? [])]
  const was: (RecordAppearance | undefined)[] = []
  const appearances = plan.appearances.map((player, index) => {
    const row = known[index]
    const fits = left.filter(
      (one) =>
        one.ours === player.ours &&
        (player.ours && row !== undefined
          ? one.playerId === row.id
          : isSameName(one.name, player.name) || isSameName(one.sourceName, player.name)),
    )
    const found = fits.find((one) => one.shirtNumber === player.shirtNumber) ?? fits[0]

    if (found !== undefined) {
      left.splice(left.indexOf(found), 1)
    }
    was.push(found)

    return {
      ...player,
      personId: found?.personId ?? null,
      sourceName: found?.sourceName ?? row?.sourceName ?? player.name,
    }
  })
  const goalsLeft = [...oldGoals]
  const found = new Map<number, RecordGoal>()

  // First every goal at its own moment, so two goals of one scorer don't swap. Then a goal
  // whose minute or penalty changed: it is still the goal of that scorer (#2392).
  for (const sameMoment of [true, false]) {
    for (const [index, goal] of plan.goals.entries()) {
      if (found.has(index)) {
        continue
      }

      const scorer = goal.appearance === null ? undefined : was[goal.appearance]
      const candidates = goalsLeft.filter(
        (old) =>
          old.ours === goal.ours &&
          old.ownGoal === goal.ownGoal &&
          (!sameMoment ||
            (old.minute === goal.minute &&
              old.stoppageMinutes === goal.stoppageMinutes &&
              old.penalty === goal.penalty)),
      )
      const before =
        candidates.find((old) => isSameName(old.name, goal.name) || isSameName(old.sourceName, goal.name)) ??
        candidates.find((old) => scorer !== undefined && old.appearanceId === scorer.id)

      if (before !== undefined) {
        found.set(index, before)
        goalsLeft.splice(goalsLeft.indexOf(before), 1)
      }
    }
  }

  const goals = plan.goals.map((goal, index) => {
    const before = found.get(index)
    const named = goal.appearance === null ? undefined : appearances[goal.appearance]

    return { ...goal, before, sourceName: before?.sourceName ?? named?.sourceName ?? goal.name }
  })

  return { ...plan, appearances, goals }
}
