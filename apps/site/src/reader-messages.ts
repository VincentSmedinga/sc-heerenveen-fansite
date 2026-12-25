import type { Database } from '@fansite/db/client'

import { problemCode } from '@fansite/db/doubtful-mail'
import { readerMessages } from '@fansite/db/schema'

import { getDatabase } from './database'

/** A message of the form Help mee or Contact, as it goes into the database (issue 2579). */
export type ReaderMessageInput = Omit<typeof readerMessages.$inferInsert, 'handledAt' | 'id' | 'note' | 'sentAt'>

/**
 * Keeps a message for the editors and says whether that worked. It never throws, so saving
 * never holds up the mail, and it logs the code of an error only: the message of the database
 * can quote what the visitor wrote.
 */
export async function saveReaderMessage(
  message: ReaderMessageInput,
  form: string,
  database: () => Database = () => getDatabase().db,
  now = new Date(),
): Promise<boolean> {
  try {
    await database()
      .insert(readerMessages)
      .values({ ...message, sentAt: now })

    return true
  } catch (error) {
    console.error(`${form} could not save its message (${problemCode(error)})`)

    return false
  }
}
