import type { Database } from '@fansite/db/client'

import { matches, refereeLimits, referees, refereeSpellings } from '@fansite/db/schema'
import { isCountryCode } from '@fansite/shared/countries'
import { asc, count, eq, inArray } from 'drizzle-orm'

import type { RefereeFormState, RefereeValues } from './referee-fields'

import { recordAction } from './audit-log'
import { regionName } from './countries'
import { refereeName } from './referee-fields'

// The referees in the admin (#2242): the list, a change of the name and the country, and the
// merge of two that are one man. A change and its row in the log of the admin are one
// transaction, and so is a merge.

const collator = new Intl.Collator('nl', { sensitivity: 'base' })

export type AdminReferee = {
  country: null | string
  familyName: string
  familyNamePrefix: null | string
  givenName: null | string
  id: number
  matches: number
  name: string
}

export type MergeRefereesOutcome = { status: 'done' } | { status: 'missing' | 'same' }

export type RefereeDetails = NonNullable<Awaited<ReturnType<typeof findAdminReferee>>>

export type SaveRefereeOutcome = { other: string; status: 'taken' } | { status: 'done' | 'missing' | 'unchanged' }

type Reader = Pick<Database, 'select'>

/** One referee with his spellings, or undefined when there is no such referee. */
export async function findAdminReferee(db: Reader, id: number) {
  const [row] = await db.select().from(referees).where(eq(referees.id, id))

  if (row === undefined) {
    return undefined
  }

  const spellings = await db
    .select({ spelling: refereeSpellings.spelling })
    .from(refereeSpellings)
    .where(eq(refereeSpellings.refereeId, id))
    .orderBy(asc(refereeSpellings.spelling))
  const [counted] = await db.select({ matches: count() }).from(matches).where(eq(matches.refereeId, id))

  return {
    ...row,
    matches: counted?.matches ?? 0,
    name: refereeName(row),
    spellings: spellings.map(({ spelling }) => spelling),
  }
}

/** Every referee with the number of his matches, in the order of the family names. */
export async function listAdminReferees(db: Reader): Promise<AdminReferee[]> {
  const rows = await db.select().from(referees)
  const counted = await db.select({ id: matches.refereeId, matches: count() }).from(matches).groupBy(matches.refereeId)
  const matchesOf = new Map(counted.map((row) => [row.id, row.matches]))

  return rows
    .map((row) => ({ ...row, matches: matchesOf.get(row.id) ?? 0, name: refereeName(row) }))
    .sort((a, b) => collator.compare(sortName(a), sortName(b)) || a.id - b.id)
}

/**
 * Merges two referees that are one man: the matches and the spellings of `otherId` go to
 * `keptId`, so an import with an old spelling ends up with him. The country of the other stays
 * when the one that is kept has none. It writes `referee.merge` in the log.
 */
export async function mergeReferees(
  db: Database,
  userId: number,
  { keptId, otherId }: { keptId: number; otherId: number },
  now = new Date(),
): Promise<MergeRefereesOutcome> {
  if (keptId === otherId) {
    return { status: 'same' }
  }

  return db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(referees)
      .where(inArray(referees.id, [keptId, otherId]))
      .orderBy(referees.id)
      .for('update')
    const kept = found.find((referee) => referee.id === keptId)
    const other = found.find((referee) => referee.id === otherId)

    if (kept === undefined || other === undefined) {
      return { status: 'missing' }
    }

    const spellings = await tx
      .select({ spelling: refereeSpellings.spelling })
      .from(refereeSpellings)
      .where(eq(refereeSpellings.refereeId, otherId))
      .orderBy(asc(refereeSpellings.spelling))
    const [counted] = await tx.select({ matches: count() }).from(matches).where(eq(matches.refereeId, otherId))

    await tx.update(matches).set({ refereeId: keptId }).where(eq(matches.refereeId, otherId))
    await tx.update(refereeSpellings).set({ refereeId: keptId }).where(eq(refereeSpellings.refereeId, otherId))
    if (kept.country === null && other.country !== null) {
      await tx.update(referees).set({ country: other.country }).where(eq(referees.id, keptId))
    }
    await tx.delete(referees).where(eq(referees.id, otherId))
    await recordAction(
      tx,
      {
        action: 'referee.merge',
        detail: `scheidsrechter ${describe(other)} samengevoegd met ${describe(kept)}: ${counted?.matches ?? 0} wedstrijden, schrijfwijzen ${spellings.map(({ spelling }) => spelling).join(', ')}`,
        itemId: keptId,
        userId,
      },
      now,
    )

    return { status: 'done' }
  })
}

export function readRefereeValues(formData: FormData): RefereeValues {
  const read = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : ''
  }

  return {
    achternaam: read('achternaam'),
    land: read('land'),
    tussenvoegsel: read('tussenvoegsel'),
    voornaam: read('voornaam'),
  }
}

/**
 * Saves the name and the country of a referee. The new full name becomes a spelling of his and
 * the old ones stay, so an import finds him under both. A name that means another referee is
 * refused: those two should be merged. It writes `referee.edit` in the log.
 */
export async function saveReferee(
  db: Database,
  userId: number,
  id: number,
  values: RefereeValues,
  now = new Date(),
): Promise<SaveRefereeOutcome> {
  const next = columnsOf(values)

  return db.transaction(async (tx) => {
    const [referee] = await tx.select().from(referees).where(eq(referees.id, id)).for('update')

    if (referee === undefined) {
      return { status: 'missing' }
    }
    if (
      referee.givenName === next.givenName &&
      referee.familyNamePrefix === next.familyNamePrefix &&
      referee.familyName === next.familyName &&
      referee.country === next.country
    ) {
      return { status: 'unchanged' }
    }

    const name = refereeName(next)
    const [known] = await tx
      .select({ refereeId: refereeSpellings.refereeId })
      .from(refereeSpellings)
      .where(eq(refereeSpellings.spelling, name))

    if (known !== undefined && known.refereeId !== id) {
      const other = await findAdminReferee(tx, known.refereeId)

      return { other: other?.name ?? name, status: 'taken' }
    }
    if (known === undefined) {
      await tx.insert(refereeSpellings).values({ refereeId: id, spelling: name })
    }

    await tx.update(referees).set(next).where(eq(referees.id, id))
    await recordAction(
      tx,
      {
        action: 'referee.edit',
        detail: `scheidsrechter ${describe(referee)} → ${describe(next)}`,
        itemId: id,
        userId,
      },
      now,
    )

    return { status: 'done' }
  })
}

/** The referees whose name holds the search, without minding capitals and accents. */
export function searchReferees<Referee extends { name: string }>(found: readonly Referee[], search: string): Referee[] {
  const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('nl')

  return found.filter((referee) => plain(referee.name).includes(plain(search)))
}

/** A name to sort on: the family name first, so "van Dongen" stands with the D. */
export function sortName({ familyName, familyNamePrefix, givenName }: Parameters<typeof refereeName>[0]) {
  return [familyName, givenName, familyNamePrefix].filter(Boolean).join(' ')
}

/** What is wrong with the form, per field. Nothing wrong is an empty object. */
export function validateReferee(values: RefereeValues): RefereeFormState['errors'] {
  const errors: RefereeFormState['errors'] = {}
  const max = refereeLimits.name

  for (const field of ['voornaam', 'tussenvoegsel', 'achternaam'] as const) {
    if (/[()]/u.test(values[field])) {
      errors[field] = 'Haakjes kunnen niet in een naam. Het land kies je bij Land.'
    } else if (values[field].length > max) {
      errors[field] = `Maak het korter: hoogstens ${max} tekens.`
    }
  }
  if (values.achternaam === '') {
    errors.achternaam = 'Vul een achternaam in.'
  } else if (errors.achternaam === undefined && refereeName(columnsOf(values)).length > max) {
    errors.achternaam = `De hele naam is te lang: hoogstens ${max} tekens.`
  }
  if (values.land !== '' && !isCountryCode(values.land)) {
    errors.land = 'Kies een land uit de lijst.'
  }

  return errors
}

function columnsOf(values: RefereeValues) {
  return {
    country: values.land || null,
    familyName: values.achternaam,
    familyNamePrefix: values.tussenvoegsel || null,
    givenName: values.voornaam || null,
  }
}

/** A name and a country as a line of the log: "Jan Voorbeeld (Nederland)". */
function describe(referee: Parameters<typeof refereeName>[0] & { country: null | string }) {
  return `${refereeName(referee)} (${referee.country === null ? 'geen land' : regionName(referee.country)})`
}
