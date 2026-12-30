// The step `reports` of the import of the old fansite (issue 2871): the written report of a
// match, in `match_reports`. It is apart from the match record with line-ups and events
// (`match_records`), which this file never touches.
import type { Match } from '@fansite/db/schema'

import { findMatchByDate } from '@fansite/db/match-lookup'
import { matches, matchReports } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import type { OldSiteData, OldSiteMatchReportOfSeason } from './old-site-file.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { bookMatchIds } from './centenary-book.ts'
import { oldSiteClubIds } from './old-site-clubs.ts'
import { deriveOldSiteMatches, matchKey, oldSiteSeason, oldSiteSource } from './old-site-matches.ts'

const textFields = ['summary', 'firstHalf', 'secondHalf', 'reactions', 'conclusion'] as const

type ReportTexts = Record<(typeof textFields)[number], null | string>

/** The five parts of a report as the database holds them: a part that is not there is null. */
const textsOf = (matchReport: OldSiteMatchReportOfSeason): ReportTexts => ({
  conclusion: matchReport.conclusion ?? null,
  firstHalf: matchReport.firstHalf ?? null,
  reactions: matchReport.reactions ?? null,
  secondHalf: matchReport.secondHalf ?? null,
  summary: matchReport.summary ?? null,
})

/** The reports of the files by their match in the database, and those that have none. */
export type PlacedOldSiteMatchReports = {
  placed: Map<number, OldSiteMatchReportOfSeason>
  /** Lines for the log: each report that no match takes, with the reason. */
  skipped: { matchReport: OldSiteMatchReportOfSeason; reason: 'no-match' | 'taken' }[]
}

/**
 * Writes the reports of the files onto their matches: what differs, and nothing that is the
 * same, so a second run changes nothing. `hidden_at` is the editors' (#2873) and is never
 * touched. A row whose report is no longer in the files is removed. A report without a match
 * is a line of the step's outcome.
 */
export async function importOldSiteMatchReports(db: OldSiteDatabase, data: OldSiteData): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const { placed, skipped } = await placeOldSiteMatchReports(db, data)

  for (const { matchReport, reason } of skipped) {
    report.skipped += 1
    report.lines.push(
      `skipped the report of ${oldSiteSeason(matchReport.season)} ${matchReport.matchCode}: ${
        reason === 'no-match'
          ? 'there is no match for it in the database'
          : 'its match has the report of another match of the files'
      }`,
    )
  }

  const stored = new Map((await db.select().from(matchReports)).map((row) => [row.matchId, row]))

  for (const [matchId, matchReport] of placed) {
    const texts = textsOf(matchReport)
    const row = stored.get(matchId)

    stored.delete(matchId)

    if (row === undefined) {
      await db.insert(matchReports).values({ ...texts, matchId })
      report.created += 1
    } else if (textFields.some((field) => row[field] !== texts[field])) {
      await db.update(matchReports).set(texts).where(eq(matchReports.matchId, matchId))
      report.changed += 1
    } else {
      report.unchanged += 1
    }
  }

  for (const matchId of stored.keys()) {
    await db.delete(matchReports).where(eq(matchReports.matchId, matchId))
    report.changed += 1
    report.lines.push(`removed a report that the files no longer have (match ${matchId})`)
  }

  return report
}

/**
 * Finds the match of each report. It is the one the centenary book took over, if it did; else
 * the one against the same club within a day, of whatever source; failing that, the match of
 * the old fansite in the same competition and round.
 */
export async function placeOldSiteMatchReports(
  db: Pick<OldSiteDatabase, 'select'>,
  data: OldSiteData,
): Promise<PlacedOldSiteMatchReports> {
  const derived = new Map(
    deriveOldSiteMatches(data.matches).map((one) => [`${one.match.season}/${one.match.code}`, one]),
  )
  const clubIds = await oldSiteClubIds(db, data.clubs)
  const own = new Map<string, Match>()

  for (const row of await db.select().from(matches).where(eq(matches.dataSource, oldSiteSource))) {
    own.set(matchKey(row), row)
  }

  // A match the centenary book took over: its date can be another one now.
  const taken = await bookMatchIds(db, data.matches, data.clubs)
  const result: PlacedOldSiteMatchReports = { placed: new Map(), skipped: [] }

  for (const matchReport of data.reports) {
    const one = derived.get(`${matchReport.season}/${matchReport.matchCode}`)
    const values = one?.values ?? null
    const clubId = one === undefined ? undefined : clubIds.get(one.clubCode)
    let matchId: number | undefined

    if (values !== null && clubId !== undefined) {
      const found = await findMatchByDate(db, {
        clubId,
        competition: values.competition,
        date: values.matchDate,
        season: values.season,
      })
      const inRound = own.get(matchKey(values))

      matchId =
        taken.get(matchKey(values)) ??
        (found.kind === 'found' ? found.match.id : inRound?.clubId === clubId ? inRound.id : undefined)
    }

    if (matchId === undefined) {
      result.skipped.push({ matchReport, reason: 'no-match' })
    } else if (result.placed.has(matchId)) {
      result.skipped.push({ matchReport, reason: 'taken' })
    } else {
      result.placed.set(matchId, matchReport)
    }
  }

  return result
}
