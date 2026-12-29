import type { Database } from '@fansite/db/client'

import { matchReports } from '@fansite/db/schema'
import { and, eq, isNull } from 'drizzle-orm'

import type { MatchReportText } from '#src/MatchReportCard'

import { getDatabase } from '#src/database'

// The written report of a match from the archive of the old fansite (#2871), for
// the page of the match (#2872). The card is in `MatchReportCard.tsx`.

/**
 * The text of a match, or undefined when there is none or an editor hid it: then the page has
 * no card. The reading is not cached, so a text that is hidden is gone from the page at once.
 */
export async function loadMatchReport(
  db: Pick<Database, 'select'>,
  matchId: number,
): Promise<MatchReportText | undefined> {
  const [report] = await db
    .select({
      conclusion: matchReports.conclusion,
      firstHalf: matchReports.firstHalf,
      reactions: matchReports.reactions,
      secondHalf: matchReports.secondHalf,
      summary: matchReports.summary,
    })
    .from(matchReports)
    .where(and(eq(matchReports.matchId, matchId), isNull(matchReports.hiddenAt)))

  return report
}

/** The text for the page of a match. It throws when it can't be read: the page then fails. */
export const readMatchReport = (matchId: number) => loadMatchReport(getDatabase().db, matchId)
