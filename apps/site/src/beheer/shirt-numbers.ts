// The shirt numbers of all seasons of a person, on the form of a person (issue 2401). A number
// belongs to a season, so it is a column of the row of a player. A number that is in a saved
// line-up of its season, or that has a previous number, is changed on the form of that season
// only, which asks what happened to it (issue 1930).
import type { Database } from '@fansite/db/client'

import { recordAction } from '@fansite/db/audit-log'
import { matchAppearances, players } from '@fansite/db/schema'
import { shownPlayerName, shownSearchTerm } from '@fansite/db/shown-name'
import { tookPart } from '@fansite/db/took-part'
import { and, asc, count, desc, eq, inArray, isNotNull } from 'drizzle-orm'

import type { PersonErrors, ShirtNumberInput, ShirtSeason } from './person-fields'

/** A player without a number, in a season in which we know the numbers of most players. */
export type MissingShirtNumber = { id: number; name: string; personId: null | number }

/** A season that counts for the list of missing numbers, with its players without one. */
export type SeasonWithMissingNumbers = { missing: MissingShirtNumber[]; season: string }

/** A number the editor changed: the new one, and what the field held when the form opened. */
export type ShirtNumberEntry = { number: null | number; playerId: number; was: string }

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * The players without a number, by season, the newest first (issue 2402). Who did not take part
 * in a season is left out, of the list and of the count (`tookPart`, issue 2411). A season
 * counts when at least half of its players have a number, also those who left the squad and
 * did take part: in a season where we know few, a missing number says little. A season with
 * nothing missing is left out. One query, whatever the number of seasons.
 */
export async function listMissingShirtNumbers(db: Pick<Database, 'select'>): Promise<SeasonWithMissingNumbers[]> {
  const rows = await db
    .select({
      id: players.id,
      name: shownPlayerName(),
      personId: players.personId,
      season: players.season,
      shirtNumber: players.shirtNumber,
    })
    .from(players)
    .where(tookPart(db))
    .orderBy(desc(players.season), asc(shownSearchTerm()), asc(shownPlayerName()), asc(players.id))
  const seasons = new Map<string, typeof rows>()

  for (const row of rows) {
    seasons.set(row.season, [...(seasons.get(row.season) ?? []), row])
  }

  return [...seasons].flatMap(([season, squad]) => {
    const missing = squad.filter((row) => row.shirtNumber === null)

    return missing.length === 0 || missing.length * 2 > squad.length
      ? []
      : [{ missing: missing.map(({ id, name, personId }) => ({ id, name, personId })), season }]
  })
}

/** Every season of a person with its number, the newest first. */
export async function readShirtSeasons(db: Pick<Database, 'select'>, personId: number): Promise<ShirtSeason[]> {
  const rows = await db
    .select({
      id: players.id,
      inSquad: players.inSquad,
      previous: players.previousShirtNumber,
      season: players.season,
      shirtNumber: players.shirtNumber,
    })
    .from(players)
    .where(eq(players.personId, personId))
    .orderBy(desc(players.season), asc(players.id))

  if (rows.length === 0) {
    return []
  }

  const inLineUps = await rowsInLineUps(
    db,
    rows.map((row) => row.id),
  )
  const others = await db
    .select({ id: players.id, name: shownPlayerName(), season: players.season, shirtNumber: players.shirtNumber })
    .from(players)
    .where(
      and(
        inArray(
          players.season,
          rows.map((row) => row.season),
        ),
        eq(players.inSquad, true),
        isNotNull(players.shirtNumber),
      ),
    )
    .orderBy(asc(shownPlayerName()))
  const own = new Set(rows.map((row) => row.id))

  return rows.map((row) => ({
    doubles: others
      .filter((other) => !own.has(other.id) && other.season === row.season && other.shirtNumber === row.shirtNumber)
      .map((other) => other.name),
    id: row.id,
    inSquad: row.inSquad,
    locked: row.previous !== null ? 'vorig' : inLineUps.has(row.id) ? 'opstelling' : null,
    number: row.shirtNumber,
    season: row.season,
  }))
}

/** What the fields of the numbers open with. */
export function shirtValuesOf(seasons: readonly ShirtSeason[]): Record<number, ShirtNumberInput> {
  return Object.fromEntries(
    seasons.map((season) => {
      const value = season.number === null ? '' : String(season.number)

      return [season.id, { value, was: value }]
    }),
  )
}

/**
 * Keeps the changed numbers, inside the transaction of the save of the person. Returns how
 * many changed, or the errors of every number that is refused, with the numbers stored now for
 * those that changed since the form was opened. A number that is already what the editor sends
 * changes nothing. Each changed season is the editors' from then on, also when it is emptied,
 * and has a row of its own in the log.
 */
export async function storeShirtNumbers(
  transaction: Transaction,
  {
    entries,
    name,
    now,
    personId,
    reason,
    userId,
  }: {
    entries: readonly ShirtNumberEntry[]
    /** The name of the person, for the log. */
    name: string
    now: Date
    personId: number
    reason: string | undefined
    userId: number
  },
): Promise<{ changed: number; current: Record<number, string>; errors: PersonErrors }> {
  const errors: PersonErrors = {}
  const current: Record<number, string> = {}

  if (entries.length === 0) {
    return { changed: 0, current, errors }
  }

  const ids = entries.map((entry) => entry.playerId)
  const rows = await transaction
    .select({
      editorsFields: players.editorsFields,
      id: players.id,
      previous: players.previousShirtNumber,
      season: players.season,
      shirtNumber: players.shirtNumber,
    })
    .from(players)
    .where(and(eq(players.personId, personId), inArray(players.id, ids)))
    .for('update')
  const inLineUps = await rowsInLineUps(transaction, ids)
  const changes: { number: null | number; row: (typeof rows)[number] }[] = []

  for (const entry of entries) {
    const row = rows.find((found) => found.id === entry.playerId)

    if (row === undefined) {
      errors.algemeen = 'Een seizoen hoort niet meer bij dit profiel. Open het formulier opnieuw.'
      continue
    }
    if (row.shirtNumber === entry.number) {
      continue
    }

    const stored = row.shirtNumber === null ? '' : String(row.shirtNumber)
    const field = `rugnummer-${row.id}` as const

    if (row.previous !== null || inLineUps.has(row.id)) {
      errors[field] =
        `Het rugnummer van ${row.season} wijzig je bij het seizoen, want ${row.previous === null ? 'het staat in een opstelling' : 'er is een vorig rugnummer'}.`
    } else if (stored !== entry.was) {
      current[row.id] = stored
      errors[field] =
        `Het rugnummer van ${row.season} is intussen veranderd: er staat nu ${stored === '' ? 'geen nummer' : stored}. Sla nog eens op om jouw invoer te bewaren.`
    } else {
      changes.push({ number: entry.number, row })
    }
  }

  if (Object.keys(errors).length > 0) {
    return { changed: 0, current, errors }
  }

  for (const { number, row } of changes) {
    await transaction
      .update(players)
      .set({ editorsFields: [...new Set([...row.editorsFields, 'shirt_number' as const])], shirtNumber: number })
      .where(eq(players.id, row.id))
    await recordAction(
      transaction,
      {
        action: 'player.edit',
        detail: `Aangepast: ${name}, ${row.season}. rugnummer: ${row.shirtNumber ?? 'geen'} → ${number ?? 'geen'}${reason === undefined ? '' : `. Reden: ${reason}`}`,
        itemId: row.id,
        userId,
      },
      now,
    )
  }

  return { changed: changes.length, current, errors }
}

/** The rows whose stored number is in a saved line-up of their season. */
async function rowsInLineUps(db: Pick<Database, 'select'>, ids: number[]): Promise<Set<number>> {
  const held = await db
    .select({ id: players.id, n: count() })
    .from(matchAppearances)
    .innerJoin(
      players,
      and(eq(players.id, matchAppearances.playerId), eq(players.shirtNumber, matchAppearances.shirtNumber)),
    )
    .where(inArray(players.id, ids))
    .groupBy(players.id)

  return new Set(held.map((row) => row.id))
}
