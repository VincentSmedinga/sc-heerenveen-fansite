// Other spellings of the name of a person that sources use (#2398). A spelling counts as the
// name of its person, at every club: every step of the import that links a player on a name
// reads them here. Names are the same when `nameKey` of both is (capitals, accents and
// punctuation aside).
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, isNotNull, isNull, ne, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { persons, personSpellingMaxLength, personSpellings } from './schema.ts'

/** Another person who goes by a spelling, by name or by a spelling of their own. */
export type OtherPerson = { id: number; name: null | string }

/** A spelling of a person, with the other persons it fits too. */
export type PersonSpelling = { key: string; name: string; others: OtherPerson[] }

/**
 * Why a spelling cannot be added: `empty` without a letter or number, `short` for one word
 * while the name of the person has more, `long`, `name` when it is the name of the person and
 * `twice` when the person has it.
 */
export type SpellingRefusal = 'empty' | 'long' | 'name' | 'short' | 'twice'

/** The persons of each spelling, by `nameKey` of the spelling. */
export type Spellings = {
  /** The spellings in use: these make new links. */
  current: Map<string, Set<number>>
  /** Also the spellings the editors took away: a link that one of them made still holds. */
  ever: Map<string, Set<number>>
}

/**
 * Gives a person a spelling, stored as it is typed. A spelling that was taken away comes back.
 * Use the transaction of the change.
 */
export async function addPersonSpelling(
  db: Pick<Database, 'insert' | 'select'>,
  person: { id: number; name: null | string },
  spelling: string,
): Promise<'done' | SpellingRefusal> {
  const name = spelling.trim().replace(/\s+/gu, ' ')
  const refusal = refuseSpelling(name, person.name)

  if (refusal !== null) {
    return refusal
  }

  const [stored] = await db
    .select({ removedAt: personSpellings.removedAt })
    .from(personSpellings)
    .where(and(eq(personSpellings.personId, person.id), eq(personSpellings.nameKey, nameKey(name))))

  if (stored?.removedAt === null) {
    return 'twice'
  }

  await db
    .insert(personSpellings)
    .values({ name, nameKey: nameKey(name), personId: person.id, removedAt: null })
    .onDuplicateKeyUpdate({ set: { name, removedAt: null } })

  return 'done'
}

/**
 * Moves the spellings of a person who is merged into another, and gives the one that stays the
 * name of the one that goes as a spelling, when that is another full name. `keptName` is the
 * name of the person that stays after the merge. Run it before the other person is removed.
 */
export async function moveSpellings(
  db: Pick<Database, 'delete' | 'insert' | 'select'>,
  other: { id: number; name: null | string },
  kept: { id: number; name: null | string },
): Promise<void> {
  const keptKey = nameKey(kept.name ?? '')
  const moved = await db.select().from(personSpellings).where(eq(personSpellings.personId, other.id))

  if (other.name !== null && refuseSpelling(other.name, kept.name) === null) {
    moved.push({ name: other.name, nameKey: nameKey(other.name), personId: other.id, removedAt: null })
  }

  for (const spelling of moved.filter((one) => one.nameKey !== keptKey)) {
    // One in use stays in use, whichever of the two had it.
    await db
      .insert(personSpellings)
      .values({ ...spelling, personId: kept.id })
      .onDuplicateKeyUpdate({
        set: { removedAt: spelling.removedAt === null ? null : sql`${personSpellings.removedAt}` },
      })
  }

  await db.delete(personSpellings).where(eq(personSpellings.personId, other.id))
}

/** The spellings in use of a person, by name, each with the other persons it fits. */
export async function readPersonSpellings(db: Pick<Database, 'select'>, personId: number): Promise<PersonSpelling[]> {
  const own = await db
    .select({ key: personSpellings.nameKey, name: personSpellings.name })
    .from(personSpellings)
    .where(and(eq(personSpellings.personId, personId), isNull(personSpellings.removedAt)))
    .orderBy(asc(personSpellings.name))

  if (own.length === 0) {
    return []
  }

  const others = new Map<string, Map<number, null | string>>()
  const add = (key: string, id: number, name: null | string) =>
    others.set(key, (others.get(key) ?? new Map<number, null | string>()).set(id, name))

  for (const person of await db
    .select({ id: persons.id, name: persons.name })
    .from(persons)
    .where(and(ne(persons.id, personId), isNotNull(persons.name)))) {
    add(nameKey(person.name ?? ''), person.id, person.name)
  }
  for (const spelling of await db
    .select({ id: persons.id, key: personSpellings.nameKey, name: persons.name })
    .from(personSpellings)
    .innerJoin(persons, eq(persons.id, personSpellings.personId))
    .where(and(ne(personSpellings.personId, personId), isNull(personSpellings.removedAt)))) {
    add(spelling.key, spelling.id, spelling.name)
  }

  return own.map((spelling) => ({
    ...spelling,
    others: [...(others.get(spelling.key) ?? [])].map(([id, name]) => ({ id, name })),
  }))
}

/**
 * Every person each spelling in use fits, by a spelling or by name: a spelling that fits two
 * persons links neither. A key that is no spelling is not in it, so for such a name the rules
 * on names stay as they are. `ever` also reads the spellings the editors took away, for a
 * link that is there already.
 */
export async function readSpelledPersons(
  db: Pick<Database, 'select'>,
  which: keyof Spellings = 'current',
): Promise<Map<string, Set<number>>> {
  const spelled = (await readSpellings(db))[which]

  if (spelled.size === 0) {
    return spelled
  }

  for (const person of await db
    .select({ id: persons.id, name: persons.name })
    .from(persons)
    .where(isNotNull(persons.name))) {
    spelled.get(nameKey(person.name ?? ''))?.add(person.id)
  }

  return spelled
}

/** Reads every spelling, for one run of a step of the import. */
export async function readSpellings(db: Pick<Database, 'select'>): Promise<Spellings> {
  const spellings: Spellings = { current: new Map(), ever: new Map() }

  for (const row of await db.select().from(personSpellings)) {
    for (const map of row.removedAt === null ? [spellings.current, spellings.ever] : [spellings.ever]) {
      map.set(row.nameKey, (map.get(row.nameKey) ?? new Set()).add(row.personId))
    }
  }

  return spellings
}

/** The spellings in use of every person that has one, for a search. */
export async function readSpellingsByPerson(db: Pick<Database, 'select'>): Promise<Map<number, string[]>> {
  const spellings = new Map<number, string[]>()

  for (const row of await db
    .select({ name: personSpellings.name, personId: personSpellings.personId })
    .from(personSpellings)
    .where(isNull(personSpellings.removedAt))
    .orderBy(asc(personSpellings.name))) {
    spellings.set(row.personId, [...(spellings.get(row.personId) ?? []), row.name])
  }

  return spellings
}

/**
 * Whether a spelling is a full name: two words or more, unless the name of the person is one
 * word. Only full names link.
 */
export function refuseSpelling(
  spelling: string,
  personName: null | string,
): 'empty' | 'long' | 'name' | 'short' | null {
  const key = nameKey(spelling)
  const own = nameKey(personName ?? '')

  if (key === '') {
    return 'empty'
  }
  if (spelling.length > personSpellingMaxLength) {
    return 'long'
  }
  if (key === own) {
    return 'name'
  }

  return !key.includes(' ') && (own === '' || own.includes(' ')) ? 'short' : null
}

/**
 * Takes a spelling of a person away, and returns it, or `undefined` when the person has no such
 * spelling. No link changes. Use the transaction of the change.
 */
export async function removePersonSpelling(
  db: Pick<Database, 'select' | 'update'>,
  personId: number,
  key: string,
  now: Date,
): Promise<string | undefined> {
  const where = and(
    eq(personSpellings.personId, personId),
    eq(personSpellings.nameKey, key),
    isNull(personSpellings.removedAt),
  )
  const [stored] = await db.select({ name: personSpellings.name }).from(personSpellings).where(where)

  if (stored !== undefined) {
    await db.update(personSpellings).set({ removedAt: now }).where(where)
  }

  return stored?.name
}

/**
 * The row of a squad for a name that is a spelling: the one row of its person. Nothing when the
 * name is no spelling, fits two persons, or the person has no row or two. `pagePerson` is the
 * person of the page the source links, when it has one: another person than that is never
 * chosen.
 */
export function rowOfSpelling<Row extends { personId?: null | number }>(
  rows: readonly Row[],
  spelled: ReadonlyMap<string, ReadonlySet<number>>,
  name: string,
  pagePerson?: null | number,
): Row | undefined {
  const personId = spelledPerson(spelled, name)

  if (personId === undefined || personId === null || (pagePerson ?? personId) !== personId) {
    return undefined
  }

  const own = rows.filter((row) => row.personId === personId)

  return own.length === 1 ? own[0] : undefined
}

/**
 * The person a name stands for because of a spelling: `undefined` when the name is nobody's
 * spelling, and `null` when it fits two persons or more.
 */
export function spelledPerson(
  spelled: ReadonlyMap<string, ReadonlySet<number>>,
  name: string,
): null | number | undefined {
  const fits = spelled.get(nameKey(name))

  if (fits === undefined) {
    return undefined
  }

  const [first] = fits

  return fits.size === 1 ? (first ?? null) : null
}
