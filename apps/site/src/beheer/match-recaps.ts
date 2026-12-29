import type { Database } from '@fansite/db/client'

import { matchRecaps } from '@fansite/db/schema'
import { and, eq, isNull } from 'drizzle-orm'

// The written report of a match ("recap" in code, issue 2873): the text from the archive of the
// Fansite. The editors read it in the admin and hide it or show it again. They don't change
// the text, and the import never touches `hidden_at`.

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
 * Takes the recap of a match off the site. One that is hidden already keeps the moment it was
 * hidden. Returns whether the match has a recap.
 */
export async function hideRecap(db: Pick<Database, 'select' | 'update'>, matchId: number, now = new Date()) {
  await db
    .update(matchRecaps)
    .set({ hiddenAt: now })
    .where(and(eq(matchRecaps.matchId, matchId), isNull(matchRecaps.hiddenAt)))

  return (await findRecap(db, matchId)) !== undefined
}

/** Puts the recap of a match on the site again. Returns whether the match has a recap. */
export async function showRecap(db: Pick<Database, 'select' | 'update'>, matchId: number) {
  await db.update(matchRecaps).set({ hiddenAt: null }).where(eq(matchRecaps.matchId, matchId))

  return (await findRecap(db, matchId)) !== undefined
}
