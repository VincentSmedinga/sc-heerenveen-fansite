import type { Database } from '@fansite/db/client'

import { matchRecaps } from '@fansite/db/schema'
import { and, eq, isNull } from 'drizzle-orm'

import type { MatchRecapText } from '#src/MatchRecapCard'

import { getDatabase } from '#src/database'

// The written report of a match from the archive of the old fansite, the "recap" (#2871), for
// the page of the match (#2872). The card is in `MatchRecapCard.tsx`.

/**
 * The text of a match, or undefined when there is none or an editor hid it: then the page has
 * no card. The reading is not cached, so a text that is hidden is gone from the page at once.
 */
export async function loadMatchRecap(
  db: Pick<Database, 'select'>,
  matchId: number,
): Promise<MatchRecapText | undefined> {
  const [recap] = await db
    .select({
      conclusion: matchRecaps.conclusion,
      firstHalf: matchRecaps.firstHalf,
      reactions: matchRecaps.reactions,
      secondHalf: matchRecaps.secondHalf,
      summary: matchRecaps.summary,
    })
    .from(matchRecaps)
    .where(and(eq(matchRecaps.matchId, matchId), isNull(matchRecaps.hiddenAt)))

  return recap
}

/** The text for the page of a match. It throws when it can't be read: the page then fails. */
export const readMatchRecap = (matchId: number) => loadMatchRecap(getDatabase().db, matchId)
