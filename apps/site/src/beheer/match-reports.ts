import type { Database } from '@fansite/db/client'

import { matchReports } from '@fansite/db/schema'
import { and, eq, isNotNull, isNull } from 'drizzle-orm'

import { recordAction } from './audit-log'

// The written report of a match (issue 2873): the text from the archive of the
// Fansite. The editors read it in the admin and hide it or show it again. They don't change
// the text, and the import never touches `hidden_at`. A change and its row in the log of the
// admin are one transaction, and the row holds nothing of the text (issue 2881).

/** The parts of a report, in the order in which they are read, with their headings. */
const reportParts = [
  ['summary', 'Samenvatting'],
  ['firstHalf', 'Eerste helft'],
  ['secondHalf', 'Tweede helft'],
  ['reactions', 'Reacties'],
  ['conclusion', 'Conclusie'],
] as const

/** The report of a match: the parts that have text, and whether the editors hid it. */
export async function findReport(db: Pick<Database, 'select'>, matchId: number) {
  const [report] = await db.select().from(matchReports).where(eq(matchReports.matchId, matchId))

  if (report === undefined) {
    return undefined
  }

  return {
    hidden: report.hiddenAt !== null,
    parts: reportParts.flatMap(([key, heading]) => {
      const text = report[key]

      return text === null ? [] : [{ heading, paragraphs: text.split('\n').filter((line) => line.trim() !== '') }]
    }),
  }
}

/**
 * Takes the report of a match off the site and writes `report.hide` in the log. One that is
 * hidden already keeps the moment it was hidden and writes nothing. Returns whether the match
 * has a report.
 */
export async function hideReport(db: Pick<Database, 'transaction'>, userId: number, matchId: number, now = new Date()) {
  return db.transaction(async (transaction) => {
    const [result] = await transaction
      .update(matchReports)
      .set({ hiddenAt: now })
      .where(and(eq(matchReports.matchId, matchId), isNull(matchReports.hiddenAt)))

    if (result.affectedRows === 1) {
      await recordAction(transaction, { action: 'report.hide', itemId: matchId, userId }, now)

      return true
    }

    return (await findReport(transaction, matchId)) !== undefined
  })
}

/**
 * Puts the report of a match on the site again and writes `report.show` in the log. One that is
 * on the site already writes nothing. Returns whether the match has a report.
 */
export async function showReport(db: Pick<Database, 'transaction'>, userId: number, matchId: number, now = new Date()) {
  return db.transaction(async (transaction) => {
    const [result] = await transaction
      .update(matchReports)
      .set({ hiddenAt: null })
      .where(and(eq(matchReports.matchId, matchId), isNotNull(matchReports.hiddenAt)))

    if (result.affectedRows === 1) {
      await recordAction(transaction, { action: 'report.show', itemId: matchId, userId }, now)

      return true
    }

    return (await findReport(transaction, matchId)) !== undefined
  })
}
