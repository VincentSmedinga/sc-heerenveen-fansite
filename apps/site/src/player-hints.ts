// The hints an editor writes down for the introduction of a player (#2507), one on each line.
// They are information for the session that writes the text, and are never public: only the
// admin and the introductions commands read them.
import type { Database } from '@fansite/db/client'

import { persons } from '@fansite/db/schema'
import { asc, eq, isNotNull } from 'drizzle-orm'

import { introductionOfPerson, playerIntroductions } from './player-introductions'

/** The lines of a stored text that hold a hint, without the spaces around them. */
export const hintsOf = (text: null | string) =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')

/** The hints of a person; none for a person without. */
export async function readBiographyHints(db: Pick<Database, 'select'>, personId: number): Promise<string[]> {
  const [row] = await db.select({ text: persons.biographyHints }).from(persons).where(eq(persons.id, personId))

  return hintsOf(row?.text ?? null)
}

/** The slugs of the players with hints and without a text, for the next round. */
export async function readHintedWithoutText(
  db: Pick<Database, 'select'>,
  introductions = playerIntroductions,
): Promise<string[]> {
  const rows = await db
    .select({ hints: persons.biographyHints, id: persons.id, slug: persons.slug })
    .from(persons)
    .where(isNotNull(persons.biographyHints))
    .orderBy(asc(persons.slug))
  const waiting: string[] = []

  for (const { hints, id, slug } of rows) {
    if (
      slug !== null &&
      hintsOf(hints).length > 0 &&
      (await introductionOfPerson(db, id, slug, introductions)) === undefined
    ) {
      waiting.push(slug)
    }
  }

  return waiting
}
