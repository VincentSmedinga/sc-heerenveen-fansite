// The staff of a season as the editors keep it (issue 3050): what the page Staf of the admin
// shows and the three changes, adding, changing and removing a member. The head coaches are
// not one of them: they come from the periods in `staff`.
//
// The command `import:staff-list` leaves every row with the source `redactie` as it is (see
// `seasonStaff` in the schema), so every change here takes that source, and a line that goes
// away stays with `removed` on. Each change locks the functions and then the lines of the
// season, in the order the command does, and writes its row in the log in the same
// transaction.
import type { Database } from '@fansite/db/client'
import type { SeasonStaffRow, StaffFunction } from '@fansite/db/schema'

import { seasonStaff, seasonStaffLimits, staffFunctions } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq } from 'drizzle-orm'

import { recordAction } from './audit-log'
import { listPlayerSeasons } from './players'
import {
  emptyStaffValues,
  newFunctionChoice,
  type StaffErrors,
  type StaffFieldName,
  staffFieldNames,
  type StaffValues,
} from './staff-fields'

/** A checked form: a function we have, or the words of a new one. */
export type StaffEntry = {
  function: { id: number } | { plural: string; singular: string }
  name: string
}

/** The members of one function, with the word for the number of them. */
export type StaffGroup = { functionId: number; members: StaffLine[]; title: string }

/** A member of the staff of a season, with the words of the function. */
export type StaffLine = { functionId: number; id: number; name: string; singular: string }

export type StaffOutcome =
  { errors: StaffErrors; status: 'refused' } | { id: number; status: 'changed' | 'unchanged' } | { status: 'missing' }

/** The word for the head coach: never a function of the staff (see the command). */
const headCoach = 'hoofdtrainer'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Thrown inside a transaction, so nothing of a refused change stays, no new function. */
class Refusal extends Error {
  readonly errors: StaffErrors

  constructor(errors: StaffErrors) {
    super('refused')
    this.errors = errors
  }
}

/** Adds a member to a season. The same person who was removed comes back. */
export function addStaffMember(
  db: Database,
  userId: number,
  season: string,
  entry: StaffEntry,
  now = new Date(),
): Promise<StaffOutcome> {
  return refusable(() =>
    db.transaction(async (transaction) => {
      const functions = await lockFunctions(transaction)
      const rows = await lockSeason(transaction, season)
      const target = await functionOf(transaction, functions, entry)
      const same = findSame(rows, target.id, entry.name)

      if (same !== undefined && !same.removed) {
        throw new Refusal({ naam: duplicate(entry.name, season, target.singular) })
      }

      const id = await put(transaction, same, { functionId: target.id, name: entry.name, season })

      await recordAction(
        transaction,
        {
          action: 'staff.add',
          detail: `Toegevoegd: ${entry.name}, ${target.singular}, ${season}${target.created ? ' (nieuwe functie)' : ''}`,
          itemId: id,
          userId,
        },
        now,
      )

      return { id, status: 'changed' }
    }),
  )
}

/**
 * Changes the name or the function of a member. A change that is more than capitals or accents
 * leaves a removed line with the old values behind, so the command doesn't put those back.
 */
export function changeStaffMember(
  db: Database,
  userId: number,
  id: number,
  entry: StaffEntry,
  now = new Date(),
): Promise<StaffOutcome> {
  return refusable(async () => {
    const found = await findStaffMember(db, id)

    if (found === undefined) {
      return { status: 'missing' }
    }

    const { season } = found

    return db.transaction(async (transaction) => {
      const functions = await lockFunctions(transaction)
      const rows = await lockSeason(transaction, season)
      const row = rows.find((one) => one.id === id && !one.removed)

      if (row === undefined) {
        return { status: 'missing' }
      }

      const old = functions.find((one) => one.id === row.functionId)!
      const target = await functionOf(transaction, functions, entry)

      if (target.id === row.functionId && entry.name === row.name) {
        return { id, status: 'unchanged' }
      }

      const same = findSame(rows, target.id, entry.name)
      let stored = id

      if (same !== undefined && same.id !== id && !same.removed) {
        throw new Refusal({ naam: duplicate(entry.name, season, target.singular) })
      }
      if (same?.id === id) {
        await transaction
          .update(seasonStaff)
          .set({ name: entry.name, source: 'redactie' })
          .where(eq(seasonStaff.id, id))
      } else {
        await takeAway(transaction, id)
        stored = await put(transaction, same, { functionId: target.id, name: entry.name, season })
      }

      await recordAction(
        transaction,
        {
          action: 'staff.edit',
          detail: `Gewijzigd: ${row.name}, ${old.singular} → ${entry.name}, ${target.singular}, ${season}${target.created ? ' (nieuwe functie)' : ''}`,
          itemId: stored,
          userId,
        },
        now,
      )

      return { id: stored, status: 'changed' }
    })
  })
}

/** A member that is on the staff, with its season; undefined for a line that is gone. */
export async function findStaffMember(db: Database, id: number) {
  const [found] = await db
    .select({
      functionId: seasonStaff.functionId,
      id: seasonStaff.id,
      name: seasonStaff.name,
      season: seasonStaff.season,
      singular: staffFunctions.singular,
    })
    .from(seasonStaff)
    .innerJoin(staffFunctions, eq(staffFunctions.id, seasonStaff.functionId))
    .where(and(eq(seasonStaff.id, id), eq(seasonStaff.removed, false)))

  return found
}

/** The staff of a season by function, in the order of the functions and then by name. */
export async function listSeasonStaff(db: Database, season: string): Promise<StaffGroup[]> {
  const functions = await listStaffFunctions(db)
  const rows = await db
    .select()
    .from(seasonStaff)
    .where(and(eq(seasonStaff.season, season), eq(seasonStaff.removed, false)))

  return functions.flatMap((one) => {
    const members = rows
      .filter((row) => row.functionId === one.id)
      .toSorted((a, b) => a.name.localeCompare(b.name, 'nl') || a.id - b.id)
      .map(({ id, name }) => ({ functionId: one.id, id, name, singular: one.singular }))

    return members.length === 0
      ? []
      : [{ functionId: one.id, members, title: members.length === 1 ? one.singular : one.plural }]
  })
}

/** The functions, in the order the site shows them in. */
export function listStaffFunctions(db: Pick<Database, 'select'>): Promise<StaffFunction[]> {
  return db.select().from(staffFunctions).orderBy(asc(staffFunctions.position), asc(staffFunctions.id))
}

/**
 * The seasons the page offers, the newest first: every season of the players and every season
 * that has staff.
 */
export async function listStaffSeasons(db: Database, now = new Date()): Promise<string[]> {
  const [known, stored] = await Promise.all([
    listPlayerSeasons(db, now),
    db.selectDistinct({ season: seasonStaff.season }).from(seasonStaff).where(eq(seasonStaff.removed, false)),
  ])
  const current = seasonOf(now)

  return [...new Set([...known, ...stored.map((row) => row.season).filter((season) => season <= current)])]
    .sort()
    .reverse()
}

export function readStaffValues(formData: FormData): StaffValues {
  const values = { ...emptyStaffValues }

  for (const name of staffFieldNames) {
    const value = formData.get(name)

    values[name] = typeof value === 'string' ? value.replaceAll(/[\p{Cc}\s]+/gu, ' ').trim() : ''
  }

  return values
}

/** Takes a member off the staff. The line stays, removed, so the command leaves it away. */
export async function removeStaffMember(
  db: Database,
  userId: number,
  id: number,
  now = new Date(),
): Promise<'done' | 'missing'> {
  const found = await findStaffMember(db, id)

  if (found === undefined) {
    return 'missing'
  }

  return db.transaction(async (transaction) => {
    await lockFunctions(transaction)
    const row = (await lockSeason(transaction, found.season)).find((one) => one.id === id && !one.removed)

    if (row === undefined) {
      return 'missing'
    }

    await takeAway(transaction, id)
    await recordAction(
      transaction,
      {
        action: 'staff.remove',
        detail: `Weggehaald: ${found.name}, ${found.singular}, ${found.season}`,
        itemId: id,
        userId,
      },
      now,
    )

    return 'done'
  })
}

/** Checks the form; each field that is wrong has its own error. */
export function validateStaff(values: StaffValues): { entry: StaffEntry } | { errors: StaffErrors } {
  const errors: StaffErrors = {}
  const text = (field: StaffFieldName, missing: string, limit: number) => {
    const value = values[field]

    if (value === '') {
      errors[field] = missing
    } else if ([...value].length > limit) {
      errors[field] = `Hoogstens ${limit} tekens.`
    }

    return value
  }
  const name = text('naam', 'Vul een naam in.', seasonStaffLimits.name)
  const adds = values.functie === newFunctionChoice
  const id = /^[1-9]\d{0,9}$/u.test(values.functie) ? Number(values.functie) : undefined
  let chosen: StaffEntry['function'] | undefined

  if (adds) {
    const singular = text('enkelvoud', 'Vul het enkelvoud van de nieuwe functie in.', seasonStaffLimits.function)
    const plural = text('meervoud', 'Vul het meervoud van de nieuwe functie in.', seasonStaffLimits.function)

    if (nameKey(singular) === headCoach) {
      errors.enkelvoud = 'De hoofdtrainers staan hier niet bij de staf. Kies een andere functie.'
    }
    chosen = { plural, singular }
  } else {
    if (id === undefined) {
      errors.functie = 'Kies een functie.'
    } else {
      chosen = { id }
    }
    for (const field of ['enkelvoud', 'meervoud'] as const) {
      if (values[field] !== '') {
        errors[field] = 'Alleen voor een nieuwe functie. Kies "Een nieuwe functie" of maak dit veld leeg.'
      }
    }
  }

  return Object.keys(errors).length > 0 || chosen === undefined ? { errors } : { entry: { function: chosen, name } }
}

function duplicate(name: string, season: string, singular: string) {
  return `${name} staat in ${season} al bij de functie ${singular}.`
}

function findSame(rows: SeasonStaffRow[], functionId: number, name: string) {
  return rows.find((row) => row.functionId === functionId && nameKey(row.name) === nameKey(name))
}

/** The chosen function, or a new one of the editors at the end of the order. */
async function functionOf(db: Transaction, functions: StaffFunction[], { function: chosen }: StaffEntry) {
  if ('id' in chosen) {
    const found = functions.find((one) => one.id === chosen.id)

    if (found === undefined) {
      throw new Refusal({ functie: 'Deze functie bestaat niet meer. Kies een andere.' })
    }

    return { created: false, id: found.id, singular: found.singular }
  }

  const { plural, singular } = chosen

  if (functions.some((one) => nameKey(one.singular) === nameKey(singular))) {
    throw new Refusal({ enkelvoud: 'Deze functie bestaat al. Kies haar in de lijst Functie.' })
  }

  const position = Math.max(0, ...functions.map((one) => one.position)) + 1
  const [{ insertId }] = await db.insert(staffFunctions).values({ plural, position, singular, source: 'redactie' })

  return { created: true, id: insertId, singular }
}

function lockFunctions(db: Transaction): Promise<StaffFunction[]> {
  return db.select().from(staffFunctions).orderBy(asc(staffFunctions.position), asc(staffFunctions.id)).for('update')
}

function lockSeason(db: Transaction, season: string): Promise<SeasonStaffRow[]> {
  return db.select().from(seasonStaff).where(eq(seasonStaff.season, season)).orderBy(asc(seasonStaff.id)).for('update')
}

/** Stores a line of the editors: a removed one with the same person comes back. */
async function put(
  db: Transaction,
  removed: SeasonStaffRow | undefined,
  values: { functionId: number; name: string; season: string },
) {
  if (removed !== undefined) {
    await db
      .update(seasonStaff)
      .set({ name: values.name, removed: false, source: 'redactie' })
      .where(eq(seasonStaff.id, removed.id))

    return removed.id
  }

  const [{ insertId }] = await db.insert(seasonStaff).values({ ...values, source: 'redactie' })

  return insertId
}

async function refusable(write: () => Promise<StaffOutcome>): Promise<StaffOutcome> {
  try {
    return await write()
  } catch (error) {
    if (error instanceof Refusal) {
      return { errors: error.errors, status: 'refused' }
    }

    throw error
  }
}

function takeAway(db: Transaction, id: number) {
  return db.update(seasonStaff).set({ removed: true, source: 'redactie' }).where(eq(seasonStaff.id, id))
}
