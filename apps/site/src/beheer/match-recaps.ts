import type { Database } from '@fansite/db/client'

import { matchRecaps } from '@fansite/db/schema'
import { and, eq, isNotNull, isNull } from 'drizzle-orm'

import { recordAction } from './audit-log'

// The written record of a match ("recap" in code, issue 2873): the text from the archive of the
// Fansite. The editors read it in the admin and hide it or show it again. They don't change
// the text, and the import never touches `hidden_at`. A change and its row in the log of the
// admin are one transaction, and the row holds nothing of the text (issue 2881).

/** The parts of a recap, in the order in which they are read, with their headings. */
const recapParts = [
  ['summary', 'Samenvatting'],
  ['firstHalf', 'Eerste helft'],
  ['secondHalf', 'Tweede helft'],
  ['reactions', 'Reacties'],
  ['conclusion', 'Conclusie'],
] as const

/** The recap of a match: the parts that have text, and whether the editors hid it. */
export async function findRecap(db: Pick<Database, 'select'>, matchId: number) {
  const [recap] = await db.select().from(matchRecaps).where(eq(matchRecaps.matchId, matchId))

  if (recap === undefined) {
    return undefined
  }

  return {
    hidden: recap.hiddenAt !== null,
    parts: recapParts.flatMap(([key, heading]) => {
      const text = recap[key]

      return text === null ? [] : [{ heading, paragraphs: text.split('\n').filter((line) => line.trim() !== '') }]
    }),
  }
}

/**
 * Takes the recap of a match off the site and writes `recap.hide` in the log. One that is
 * hidden already keeps the moment it was hidden and writes nothing. Returns whether the match
 * has a recap.
 */
export async function hideRecap(db: Pick<Database, 'transaction'>, userId: number, matchId: number, now = new Date()) {
  return db.transaction(async (transaction) => {
    const [result] = await transaction
      .update(matchRecaps)
      .set({ hiddenAt: now })
      .where(and(eq(matchRecaps.matchId, matchId), isNull(matchRecaps.hiddenAt)))

    if (result.affectedRows === 1) {
      await recordAction(transaction, { action: 'recap.hide', itemId: matchId, userId }, now)

      return true
    }

    return (await findRecap(transaction, matchId)) !== undefined
  })
}

/**
 * Puts the recap of a match on the site again and writes `recap.show` in the log. One that is
 * on the site already writes nothing. Returns whether the match has a recap.
 */
export async function showRecap(db: Pick<Database, 'transaction'>, userId: number, matchId: number, now = new Date()) {
  return db.transaction(async (transaction) => {
    const [result] = await transaction
      .update(matchRecaps)
      .set({ hiddenAt: null })
      .where(and(eq(matchRecaps.matchId, matchId), isNotNull(matchRecaps.hiddenAt)))

    if (result.affectedRows === 1) {
      await recordAction(transaction, { action: 'recap.show', itemId: matchId, userId }, now)

      return true
    }

    return (await findRecap(transaction, matchId)) !== undefined
  })
}
