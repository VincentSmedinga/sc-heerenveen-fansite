import { lt } from 'drizzle-orm'

import type { Database } from './client.ts'

import { readerMessages } from './schema.ts'

/**
 * Removes the messages of visitors that were sent more than a year before `now`, open or
 * handled (issue 2579). It is a step of the first import of the day and gives their number.
 */
export async function cleanUpReaderMessages(db: Pick<Database, 'delete'>, now: Date) {
  const cutoff = new Date(now)

  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1)

  const [result] = await db.delete(readerMessages).where(lt(readerMessages.sentAt, cutoff))

  return result.affectedRows
}
