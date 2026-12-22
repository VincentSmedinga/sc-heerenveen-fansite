// An editor gives a player of an opponent their person (#2356). The rows of the line-up, the
// choices and what they do to other matches are in `@fansite/db/opponent-choices` and
// `@fansite/db/opponent-persons`; this file reads what the screen shows and writes a choice
// in one transaction.
import type { Database } from '@fansite/db/client'

import { choiceKey, findRowsWithName, readOpponentChoices, saveOpponentChoice } from '@fansite/db/opponent-choices'
import { removeOpponentChoice } from '@fansite/db/opponent-persons'
import { clubs, matchAppearances, matches, matchGoals, persons, players } from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, inArray, isNotNull, or } from 'drizzle-orm'

import { birthDateText } from './person-merge'

/** The most persons a search lists: a longer list asks for a longer name. */
export const searchLimit = 10

/** What the screen sends for "nobody we know". */
export const nobodyValue = 'geen'

/** A person as a result of the search, with what tells namesakes apart. */
export type FoundPerson = {
  birthDate: null | string
  /** The clubs the person played for against us, by name. */
  clubs: string[]
  id: number
  name: string
  /** The seasons at sc Heerenveen. */
  seasons: string[]
}

export type OpponentRowView = {
  /** Whether an editor chose what the row has. */
  chosen: boolean
  id: number
  /** The name as the line-up has it. */
  name: string
  /** Whether the editor chose "nobody we know", which is more than having no person. */
  nobody: boolean
  personId: null | number
  personName: null | string
}

export type OpponentScreen = {
  match: typeof matches.$inferSelect
  rows: OpponentRowView[]
}

/**
 * Keeps the choice of an editor for the row of the opponent: `personId` is `null` for nobody
 * we know. `missing` when the row is not one of the opponent in this match, or the person is
 * gone.
 */
export async function chooseOpponentPerson(
  db: Pick<Database, 'transaction'>,
  userId: number,
  { matchId, personId, rowId }: { matchId: number; personId: null | number; rowId: number },
  now = new Date(),
): Promise<'done' | 'missing'> {
  return db.transaction(async (tx) => {
    const row = await findRow(tx, matchId, rowId)

    if (row === undefined) {
      return 'missing'
    }
    if (personId !== null) {
      const [person] = await tx.select({ id: persons.id }).from(persons).where(eq(persons.id, personId))

      if (person === undefined) {
        return 'missing'
      }
    }

    await saveOpponentChoice(tx, { clubId: row.clubId, name: row.name, personId, userId }, now)

    return 'done'
  })
}

/** The other matches of the club in which a player of the opponent has this name. */
export async function findOtherMatches(
  db: Pick<Database, 'select'>,
  match: { clubId: number; id: number },
  name: string,
) {
  const ids = [
    ...new Set(
      (await findRowsWithName(db, match.clubId, name)).map((row) => row.matchId).filter((id) => id !== match.id),
    ),
  ]

  return ids.length === 0
    ? []
    : db.select().from(matches).where(inArray(matches.id, ids)).orderBy(asc(matches.matchDate), asc(matches.id))
}

/** Lets the import choose again for the row: the choice for its club and name goes. */
export async function letImportChoose(
  db: Pick<Database, 'transaction'>,
  { matchId, rowId }: { matchId: number; rowId: number },
): Promise<'done' | 'missing'> {
  return db.transaction(async (tx) => {
    const row = await findRow(tx, matchId, rowId)

    if (row === undefined) {
      return 'missing'
    }

    await removeOpponentChoice(tx, row)

    return 'done'
  })
}

/**
 * The match and its opponent's players in line-up order, or nothing for a match that is not
 * there. A match without a report has no players.
 */
export async function readOpponentScreen(
  db: Pick<Database, 'select'>,
  matchId: number,
): Promise<OpponentScreen | undefined> {
  const [found] = await db.select({ match: matches }).from(matches).where(eq(matches.id, matchId))

  if (found === undefined) {
    return undefined
  }

  const rows = await db
    .select({
      id: matchAppearances.id,
      name: matchAppearances.sourceName,
      personId: matchAppearances.personId,
      personName: persons.name,
    })
    .from(matchAppearances)
    .leftJoin(persons, eq(persons.id, matchAppearances.personId))
    .where(and(eq(matchAppearances.matchId, matchId), eq(matchAppearances.ours, false)))
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))
  const choices = await readOpponentChoices(db)

  return {
    match: found.match,
    rows: rows.map((row) => {
      const choice = choices.get(choiceKey(found.match.clubId, row.name))

      return { ...row, chosen: choice !== undefined, nobody: choice?.personId === null }
    }),
  }
}

/**
 * The persons whose name holds the search, capitals, accents and punctuation aside, by name,
 * with how many there are in all. `include` is a person who is listed first whether or not the
 * search finds them: the one that is chosen now.
 */
export async function searchPersons(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  search: string,
  include?: null | number,
): Promise<{ persons: FoundPerson[]; total: number }> {
  const key = nameKey(search)
  const all = await db
    .select({
      birthDate: persons.birthDate,
      birthDatePrecision: persons.birthDatePrecision,
      id: persons.id,
      name: persons.name,
    })
    .from(persons)
    .where(isNotNull(persons.name))
  const matching =
    key === ''
      ? []
      : all
          .filter((person) => nameKey(person.name ?? '').includes(key))
          .toSorted((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'nl') || a.id - b.id)
  const first = all.filter((person) => person.id === include)
  const shown = [...first, ...matching.filter((person) => person.id !== include).slice(0, searchLimit)]
  const ids = shown.map((person) => person.id)

  if (ids.length === 0) {
    return { persons: [], total: matching.length }
  }

  const [rows, goals, seasons] = await Promise.all([
    db
      .selectDistinct({ club: clubs.name, personId: matchAppearances.personId })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(inArray(matchAppearances.personId, ids), eq(matchAppearances.ours, false))),
    db
      .selectDistinct({ club: clubs.name, personId: matchGoals.personId })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(
        and(
          inArray(matchGoals.personId, ids),
          // A goal against us, or an own goal of theirs that counts for us.
          or(
            and(eq(matchGoals.ours, false), eq(matchGoals.ownGoal, false)),
            and(eq(matchGoals.ours, true), eq(matchGoals.ownGoal, true)),
          ),
        ),
      ),
    db
      .selectDistinct({ personId: players.personId, season: players.season })
      .from(players)
      .where(inArray(players.personId, ids))
      .orderBy(asc(players.season)),
  ])

  return {
    persons: shown.map((person) => ({
      birthDate: person.birthDate === null ? null : birthDateText(person),
      clubs: [
        ...new Set([...rows, ...goals].filter((row) => row.personId === person.id).map((row) => row.club)),
      ].toSorted((a, b) => a.localeCompare(b, 'nl')),
      id: person.id,
      name: person.name ?? '',
      seasons: seasons.filter((row) => row.personId === person.id).map((row) => row.season),
    })),
    total: matching.length,
  }
}

/** The name and club of a row of the opponent in a match. */
async function findRow(db: Pick<Database, 'select'>, matchId: number, rowId: number) {
  const [row] = await db
    .select({ clubId: matches.clubId, name: matchAppearances.sourceName })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(and(eq(matchAppearances.id, rowId), eq(matchAppearances.matchId, matchId), eq(matchAppearances.ours, false)))

  return row
}
