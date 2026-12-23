// The editors add and take away the spellings of a person (#2398). A change and its row in the
// log are one transaction. No link changes: the import uses a spelling on its next run.
import type { Database } from '@fansite/db/client'
import type { Person } from '@fansite/db/schema'

import { recordAction } from '@fansite/db/audit-log'
import { addPersonSpelling, removePersonSpelling, type SpellingRefusal } from '@fansite/db/person-spellings'
import { personSpellingMaxLength } from '@fansite/db/schema'

import { personNameOf } from './person-form'

/** What is wrong with a spelling, in the words of the field. */
export const spellingErrors: Record<SpellingRefusal, string> = {
  empty: 'Vul een schrijfwijze in.',
  long: `Schrijf hoogstens ${personSpellingMaxLength} tekens.`,
  name: 'Dat is de naam van het profiel zelf. Vul een andere schrijfwijze in.',
  short: 'Vul een volledige naam in, van minstens twee woorden.',
  twice: 'Het profiel heeft deze schrijfwijze al.',
}

/** Gives a person a spelling and writes `person.edit` with it. */
export async function addSpelling(
  db: Database,
  userId: number,
  person: Person,
  spelling: string,
  now = new Date(),
): Promise<'done' | SpellingRefusal> {
  return db.transaction((tx) => addSpellingIn(tx, userId, person, spelling, now))
}

/** `addSpelling` as a step of a larger change, a choice (#2399). Use its transaction. */
export async function addSpellingIn(
  db: Pick<Database, 'insert' | 'select'>,
  userId: number,
  person: Person,
  spelling: string,
  now: Date,
): Promise<'done' | SpellingRefusal> {
  const outcome = await addPersonSpelling(db, person, spelling)

  if (outcome === 'done') {
    await record(db, userId, person, `toegevoegd: ${spelling.trim().replace(/\s+/gu, ' ')}`, now)
  }

  return outcome
}

/**
 * Takes a spelling away, by its key, and writes `person.edit`. `missing` when the person has no
 * such spelling.
 */
export async function removeSpelling(
  db: Database,
  userId: number,
  person: Person,
  key: string,
  now = new Date(),
): Promise<'done' | 'missing'> {
  return db.transaction(async (tx) => {
    const name = await removePersonSpelling(tx, person.id, key, now)

    if (name === undefined) {
      return 'missing'
    }

    await record(tx, userId, person, `verwijderd: ${name}`, now)

    return 'done'
  })
}

function record(db: Parameters<typeof recordAction>[0], userId: number, person: Person, change: string, now: Date) {
  return recordAction(
    db,
    {
      action: 'person.edit',
      detail: `Aangepast: ${personNameOf(person)}. Schrijfwijze ${change}.`,
      itemId: person.id,
      userId,
    },
    now,
  )
}
