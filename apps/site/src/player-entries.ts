// Files of our own that keep something of a player by the slug of his page, such as his
// introduction and the fixed facts about him.
import type { Database } from '@fansite/db/client'

import { personSlugs } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

/** The entry under one of these slugs, the first first. */
export function entryOf<Entry>(slugs: readonly string[], entries: Readonly<Record<string, Entry>>) {
  const slug = slugs.find((candidate) => Object.hasOwn(entries, candidate))

  return slug === undefined ? undefined : entries[slug]
}

/**
 * The entry of a person. It stays with him when his address changes, so without one under his
 * slug of now we look under the slugs he had before (`person_slugs`).
 */
export async function entryOfPerson<Entry>(
  db: Pick<Database, 'select'>,
  personId: number,
  slug: string,
  entries: Readonly<Record<string, Entry>>,
): Promise<Entry | undefined> {
  const now = entryOf([slug], entries)

  if (now !== undefined || Object.keys(entries).length === 0) {
    return now
  }

  const rows = await db.select({ slug: personSlugs.slug }).from(personSlugs).where(eq(personSlugs.personId, personId))

  return entryOf(
    rows.map((row) => row.slug),
    entries,
  )
}
