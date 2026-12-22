// Profiles with the same name (#2397): the check before an editor makes a new one, and the list
// of Kwaliteit that leads to the page that merges two.
import type { Database } from '@fansite/db/client'

import { personsWhoDiffer } from '@fansite/db/persons'
import { persons } from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { asc } from 'drizzle-orm'

import { groupBy, type PersonDetails, readPersonDetails } from './person-details'

export type Namesake = { details: PersonDetails; id: number; name: string }

/** The profiles with this name: capitals, accents and punctuation aside. */
export async function findNamesakes(db: Pick<Database, 'select' | 'selectDistinct'>, name: string) {
  const key = nameKey(name)

  return withDetails(
    db,
    (await readProfiles(db)).filter((person) => nameKey(person.name) === key),
  )
}

/**
 * The groups of two or more profiles with the same name, by name. A group whose profiles all
 * have a title of one group of `differ` (`personsWhoDiffer`) is left out: the owner said they
 * are different people. A third profile with the name brings the whole group back.
 */
export async function findSameNames(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  differ: readonly (readonly string[])[] = personsWhoDiffer,
): Promise<Namesake[][]> {
  const groups = [...groupBy(await readProfiles(db), (person) => nameKey(person.name)).values()]
    .filter((group) => group.length > 1)
    .filter((group) => !differ.some((titles) => group.every(({ page }) => page !== null && titles.includes(page))))
    .toSorted((a, b) => a[0]!.name.localeCompare(b[0]!.name, 'nl'))
  const read = await withDetails(db, groups.flat())
  const byId = new Map(read.map((one) => [one.id, one]))

  return groups.map((group) => group.map(({ id }) => byId.get(id)!))
}

/** Every profile with a name, in the order of their number: the name, or else the title. */
async function readProfiles(db: Pick<Database, 'select'>) {
  const rows = await db
    .select({ id: persons.id, name: persons.name, page: persons.wikipediaPage })
    .from(persons)
    .orderBy(asc(persons.id))

  return rows.flatMap(({ id, name, page }) => {
    const shown = name ?? page?.replace(/\s*\([^)]*\)$/u, '')

    return shown === undefined ? [] : [{ id, name: shown, page }]
  })
}

async function withDetails(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  found: readonly { id: number; name: string }[],
): Promise<Namesake[]> {
  const details = await readPersonDetails(
    db,
    found.map(({ id }) => id),
  )

  return found.map(({ id, name }) => ({ details: details.get(id)!, id, name }))
}
