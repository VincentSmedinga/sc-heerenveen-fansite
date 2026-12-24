// The editors write down hints for the biography of a person (#2507). A change and its row in
// the log are one transaction. The log says who and when, never the text.
import type { Database } from '@fansite/db/client'
import type { Person } from '@fansite/db/schema'

import { recordAction } from '@fansite/db/audit-log'
import { biographyHintsMaxLength, persons } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import { personNameOf } from './person-form'

export const hintsTooLong = `Schrijf hoogstens ${biographyHintsMaxLength} tekens.`

/**
 * Stores the text of the box as it is typed, with `\n` for a new line and without the space
 * around it; an empty box takes the hints away. `long` writes nothing.
 */
export async function saveBiographyHints(
  db: Database,
  userId: number,
  person: Person,
  typed: string,
  now = new Date(),
): Promise<'done' | 'long' | 'same'> {
  // A browser sends a new line as two characters, which would count double.
  const text = typed.replaceAll(/\r\n?/gu, '\n').trim()

  if (text.length > biographyHintsMaxLength) {
    return 'long'
  }

  const next = text === '' ? null : text

  return db.transaction(async (tx) => {
    const [stored] = await tx
      .select({ text: persons.biographyHints })
      .from(persons)
      .where(eq(persons.id, person.id))
      .for('update')

    if (stored === undefined || stored.text === next) {
      return 'same'
    }

    await tx.update(persons).set({ biographyHints: next }).where(eq(persons.id, person.id))
    await recordAction(
      tx,
      {
        action: 'person.edit',
        detail: `Aangepast: ${personNameOf(person)}. Steekwoorden biografie gewijzigd.`,
        itemId: person.id,
        userId,
      },
      now,
    )

    return 'done'
  })
}
