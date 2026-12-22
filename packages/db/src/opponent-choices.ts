import { nameKey } from '@fansite/shared/player-name'
import { and, eq, inArray } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matchAppearances, matches, matchGoals, opponentPersonChoices } from './schema.ts'

/** A row of the opponent whose club and name have a choice. */
export type ChosenRow = { choice: OpponentChoice; id: number; matchId: number; personId: null | number }

/** A row of the opponent with a name at a club, whether or not there is a choice for it. */
export type NamedRow = { id: number; matchId: number; name: string; personId: null | number }

/**
 * What an editor chose for a name of a player of an opponent (#2356): the person, or `null`
 * for nobody we know.
 */
export type OpponentChoice = { clubId: number; nameKey: string; personId: null | number }

/**
 * Gives every row of the opponent with a choice the person of that choice, also when it has
 * another one, and the goals that point to such a row the same person. So a choice goes before
 * whatever wrote the row: a rule, the search on Wikipedia or an import that made the rows
 * again. It only writes rows and goals, never the report, so it does not change who saved the
 * report last.
 */
export async function applyOpponentChoices(
  db: Pick<Database, 'select' | 'update'>,
  { matchId }: { matchId?: number } = {},
): Promise<void> {
  const rows = await findChosenRows(db, await readOpponentChoices(db), matchId)
  const byPerson = new Map<null | number, ChosenRow[]>()

  for (const row of rows) {
    byPerson.set(row.choice.personId, [...(byPerson.get(row.choice.personId) ?? []), row])
  }

  for (const [personId, group] of byPerson) {
    const ids = group.map((row) => row.id)
    const other = group.filter((row) => row.personId !== personId).map((row) => row.id)

    if (other.length > 0) {
      await db.update(matchAppearances).set({ personId }).where(inArray(matchAppearances.id, other))
    }

    // Also the goals of rows that had the person: an import can have stored the goals again.
    await db.update(matchGoals).set({ personId }).where(inArray(matchGoals.appearanceId, ids))
  }
}

/** The key of a choice in a map: its club and name. */
export function choiceKey(clubId: number, name: string): string {
  return `${clubId}|${nameKey(name)}`
}

/** The rows of the opponent that have a choice, in all matches or in one. */
export async function findChosenRows(
  db: Pick<Database, 'select'>,
  choices: ReadonlyMap<string, OpponentChoice>,
  matchId?: number,
): Promise<ChosenRow[]> {
  if (choices.size === 0) {
    return []
  }

  const rows = await db
    .select({
      clubId: matches.clubId,
      id: matchAppearances.id,
      matchId: matchAppearances.matchId,
      name: matchAppearances.sourceName,
      personId: matchAppearances.personId,
    })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(
      and(
        eq(matchAppearances.ours, false),
        inArray(matches.clubId, [...new Set([...choices.values()].map((one) => one.clubId))]),
        matchId === undefined ? undefined : eq(matchAppearances.matchId, matchId),
      ),
    )

  return rows.flatMap(({ clubId, name, ...row }) => {
    const choice = choices.get(choiceKey(clubId, name))

    return choice === undefined ? [] : [{ ...row, choice }]
  })
}

/**
 * The rows of the opponent with this name at this club, in every match: the names count as
 * the same when `nameKey` of both is (capitals, accents and punctuation aside).
 */
export async function findRowsWithName(
  db: Pick<Database, 'select'>,
  clubId: number,
  name: string,
): Promise<NamedRow[]> {
  const rows = await db
    .select({
      id: matchAppearances.id,
      matchId: matchAppearances.matchId,
      name: matchAppearances.sourceName,
      personId: matchAppearances.personId,
    })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(and(eq(matches.clubId, clubId), eq(matchAppearances.ours, false)))
  const key = nameKey(name)

  return rows.filter((row) => nameKey(row.name) === key)
}

/** Every choice of the editors, by `choiceKey`. */
export async function readOpponentChoices(db: Pick<Database, 'select'>): Promise<Map<string, OpponentChoice>> {
  const choices = await db
    .select({
      clubId: opponentPersonChoices.clubId,
      nameKey: opponentPersonChoices.nameKey,
      personId: opponentPersonChoices.personId,
    })
    .from(opponentPersonChoices)

  return new Map(choices.map((one) => [`${one.clubId}|${one.nameKey}`, one]))
}

/**
 * Keeps what an editor chose for this name at this club (the person, or `null` for nobody we
 * know), with who chose it and when, and gives it to every row with that name at once. Use the
 * transaction of the step.
 */
export async function saveOpponentChoice(
  db: Pick<Database, 'insert' | 'select' | 'update'>,
  { clubId, name, personId, userId }: { clubId: number; name: string; personId: null | number; userId: null | number },
  now = new Date(),
): Promise<void> {
  const chosen = { chosenAt: now, chosenBy: userId, personId }

  await db
    .insert(opponentPersonChoices)
    .values({ ...chosen, clubId, nameKey: nameKey(name) })
    .onDuplicateKeyUpdate({ set: chosen })
  await applyOpponentChoices(db)
}
