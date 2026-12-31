// A match as it was before the centenary book, in `match_book_originals`: everything of it that
// the step `jubileumboek` (`centenary-book.ts`) writes over. The list of what the book
// replaces (`centenary-book-list.ts`) compares with it, and taking the book out again needs
// every part of it.
import {
  type Match,
  matchAppearances,
  matchBookOriginals,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  matchUnrecordedCards,
  oldSiteRecordSource,
  type PlayerPosition,
  playerRatings,
  type PreviousMatchSource,
  previousMatchSources,
  statsApiRecordSource,
  wikipediaRecordSource,
} from '@fansite/db/schema'
import { asc, eq, inArray, like } from 'drizzle-orm'

import type { OldSiteDatabase } from './old-site-step.ts'

import { chosenName } from './old-site-names.ts'

/**
 * One match with everything the book can write over, as the rows of the database. The fan
 * grades of a player (`ratings`) are in it because they hang on a row of the record, so they
 * would go with it.
 */
export type MatchState = {
  appearances: (typeof matchAppearances.$inferSelect)[]
  cards: (typeof matchCards.$inferSelect)[]
  edit: null | typeof matchEdits.$inferSelect
  goals: (typeof matchGoals.$inferSelect)[]
  incidents: (typeof matchIncidents.$inferSelect)[]
  match: Match
  ratings: (typeof playerRatings.$inferSelect)[]
  record: null | typeof matchRecords.$inferSelect
  shootoutKicks: (typeof matchShootoutKicks.$inferSelect)[]
  substitutions: (typeof matchSubstitutions.$inferSelect)[]
  /**
   * The cards of Wikipedia of a match without a counting record. The step leaves them, but the
   * next import of the season takes them away once the record of the book counts.
   */
  unrecordedCards: (typeof matchUnrecordedCards.$inferSelect)[]
}

/** The moments in a state, which JSON keeps as text. */
const moments: ReadonlySet<string> = new Set([
  'createdAt',
  'editedAt',
  'kickoffAt',
  'resultSetAt',
  'savedAt',
  'updatedAt',
])

/**
 * A row the book added to `players`, as it wrote it, so that taking the book out again knows
 * which rows and persons are its own. `madePerson` says the book made the person too, in this
 * run or in an earlier one.
 */
export type AddedPlayer = {
  country: null | string
  madePerson: boolean
  name: string
  personId: number
  playerId: number
  position: null | PlayerPosition
  wikipediaPage: null | string
}

export const encodeMatchState = (state: MatchState): string => JSON.stringify(state)

/** The match of a kept row, of a match the book changed. */
export const decodeMatchState = (json: string): MatchState => decodeOriginal(json).state!

/**
 * What `match_book_originals.original` holds: the match as it was before the book (null for one
 * the book added) and the players the book added for this match, in `bookPlayers`.
 */
export function decodeOriginal(json: null | string): { players: AddedPlayer[]; state: MatchState | null } {
  if (json === null) {
    return { players: [], state: null }
  }

  const { bookPlayers = [], ...state } = JSON.parse(json, (key, value: unknown) =>
    moments.has(key) && typeof value === 'string' ? new Date(value) : value,
  ) as Partial<MatchState> & { bookPlayers?: AddedPlayer[] }

  return { players: bookPlayers, state: 'match' in state ? withChosenNames(state as MatchState) : null }
}

/** Notes that the book added this match, so there is nothing to put back. */
export async function keepAddedMatch(db: Pick<OldSiteDatabase, 'insert'>, matchId: number): Promise<void> {
  await db.insert(matchBookOriginals).values({ matchId, original: null })
}

/** Keeps these added players with the kept row of a match of the book. */
export async function keepAddedPlayers(
  db: Pick<OldSiteDatabase, 'select' | 'update'>,
  matchId: number,
  added: readonly AddedPlayer[],
): Promise<void> {
  const [row] = await db.select().from(matchBookOriginals).where(eq(matchBookOriginals.matchId, matchId))

  if (row === undefined) {
    throw new Error(`Match ${matchId} of the centenary book has no kept row for the players it added`)
  }

  const before = decodeOriginal(row.original)

  await db
    .update(matchBookOriginals)
    .set({ original: JSON.stringify({ ...before.state, bookPlayers: [...before.players, ...added] }) })
    .where(eq(matchBookOriginals.matchId, matchId))
}

/**
 * Keeps each of these matches that the book changes for the first time, before it does: the
 * state in `match_book_originals` and where the match came from in `previous_sources`. A match
 * that has a row keeps it, and a match that is the book's already without one is left alone:
 * what it holds now is not what it was before the book.
 */
export async function keepOriginals(
  db: Pick<OldSiteDatabase, 'insert' | 'select' | 'update'>,
  states: ReadonlyMap<number, MatchState>,
  bookSource: Match['dataSource'],
): Promise<void> {
  const kept = await readOriginals(db, [...states.keys()])

  for (const [matchId, state] of states) {
    if (state.match.dataSource === bookSource || kept.has(matchId)) {
      continue
    }

    await db.insert(matchBookOriginals).values({ matchId, original: encodeMatchState(state) })
    await db
      .update(matches)
      .set({ previousSources: previousSourcesOf(state) })
      .where(eq(matches.id, matchId))
  }
}

/**
 * Where a match came from: the source of the match, of its record and of its half-time score,
 * and the editors when they entered something.
 */
export function previousSourcesOf({ edit, match, record }: MatchState): PreviousMatchSource[] {
  const found = new Set<string>([match.dataSource])

  if (record?.source === wikipediaRecordSource) {
    found.add('wikipedia')
  } else if (record?.source === oldSiteRecordSource) {
    found.add('oude-fansite')
  } else if (record !== null && record.source !== null && record.source !== statsApiRecordSource) {
    // Any other source is one the editors typed. TheStatsAPI is none of the three.
    found.add('redactie')
  }
  if (match.halfTimeSource === 'oude-fansite') {
    found.add('oude-fansite')
  }
  if (edit !== null || match.halfTimeSource === 'redactie' || (record !== null && record.savedBy !== null)) {
    found.add('redactie')
  }

  return previousMatchSources.filter((source) => found.has(source))
}

/** Every player the book added, from all the kept matches. */
export async function readAddedPlayers(db: Pick<OldSiteDatabase, 'select'>): Promise<AddedPlayer[]> {
  const rows = await db
    .select({ original: matchBookOriginals.original })
    .from(matchBookOriginals)
    .where(like(matchBookOriginals.original, '%"bookPlayers":%'))

  return rows.flatMap((row) => decodeOriginal(row.original).players)
}

/** The state of each of these matches as the database has it now, by the id of the match. */
export async function readMatchStates(
  db: Pick<OldSiteDatabase, 'select'>,
  matchIds: readonly number[],
): Promise<Map<number, MatchState>> {
  if (matchIds.length === 0) {
    return new Map()
  }

  const ids = [...matchIds]
  const rows = await db.select().from(matches).where(inArray(matches.id, ids))
  const records = await db.select().from(matchRecords).where(inArray(matchRecords.matchId, ids))
  const edits = await db.select().from(matchEdits).where(inArray(matchEdits.matchId, ids))
  const appearances = await db
    .select()
    .from(matchAppearances)
    .where(inArray(matchAppearances.matchId, ids))
    .orderBy(asc(matchAppearances.id))
  const substitutions = await db
    .select()
    .from(matchSubstitutions)
    .where(inArray(matchSubstitutions.matchId, ids))
    .orderBy(asc(matchSubstitutions.id))
  const cards = await db.select().from(matchCards).where(inArray(matchCards.matchId, ids)).orderBy(asc(matchCards.id))
  const incidents = await db
    .select()
    .from(matchIncidents)
    .where(inArray(matchIncidents.matchId, ids))
    .orderBy(asc(matchIncidents.id))
  const shootoutKicks = await db
    .select()
    .from(matchShootoutKicks)
    .where(inArray(matchShootoutKicks.matchId, ids))
    .orderBy(asc(matchShootoutKicks.id))
  const goals = await db.select().from(matchGoals).where(inArray(matchGoals.matchId, ids)).orderBy(asc(matchGoals.id))
  const unrecordedCards = await db
    .select()
    .from(matchUnrecordedCards)
    .where(inArray(matchUnrecordedCards.matchId, ids))
    .orderBy(asc(matchUnrecordedCards.id))
  const ratings =
    appearances.length === 0
      ? []
      : await db
          .select()
          .from(playerRatings)
          .where(
            inArray(
              playerRatings.appearanceId,
              appearances.map((row) => row.id),
            ),
          )
          .orderBy(asc(playerRatings.id))
  const of = <Row extends { matchId: number }>(all: readonly Row[], id: number) =>
    all.filter((row) => row.matchId === id)

  return new Map(
    rows.map((match) => [
      match.id,
      {
        appearances: of(appearances, match.id),
        cards: of(cards, match.id),
        edit: of(edits, match.id)[0] ?? null,
        goals: of(goals, match.id),
        incidents: of(incidents, match.id),
        match,
        ratings: ratings.filter((rating) =>
          appearances.some((row) => row.id === rating.appearanceId && row.matchId === match.id),
        ),
        record: of(records, match.id)[0] ?? null,
        shootoutKicks: of(shootoutKicks, match.id),
        substitutions: of(substitutions, match.id),
        unrecordedCards: of(unrecordedCards, match.id),
      },
    ]),
  )
}

/** The kept matches among these, by the id of the match: null for one the book added. */
export async function readOriginals(
  db: Pick<OldSiteDatabase, 'select'>,
  matchIds: readonly number[],
): Promise<Map<number, MatchState | null>> {
  if (matchIds.length === 0) {
    return new Map()
  }

  const rows = await db
    .select()
    .from(matchBookOriginals)
    .where(inArray(matchBookOriginals.matchId, [...matchIds]))

  return new Map(rows.map((row) => [row.matchId, decodeOriginal(row.original).state]))
}

/** A kept match with a renamed player's new spelling, so putting it back brings no old one. */
function withChosenNames(state: MatchState): MatchState {
  const renamed = <Row extends { sourceName: string }>(rows: Row[]) =>
    rows.map((row) => ({ ...row, sourceName: chosenName(row.sourceName) }))

  return { ...state, appearances: renamed(state.appearances), goals: renamed(state.goals) }
}
