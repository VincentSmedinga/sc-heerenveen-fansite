import type { ReportedMatch } from '@fansite/db/match-reports'

import { matchForRules, reportForRules } from '@fansite/db/match-reports'
import { checkMatchReport, type HalfTimeScore, halfTimeScore } from '@fansite/shared/match-report'

// The score at half-time that the report form in the admin shows (#2360). The page of a match
// does not show it.

/** Where the score at half-time that a page or the report form shows comes from. */
export type ShownHalfTimeSource = 'doelpunten' | 'oude-fansite' | 'redactie'

/** Whether the report of a match is `klaar` and the rules find no error in it. */
export function isCompleteReport(reported: Pick<ReportedMatch, 'match' | 'stored'>) {
  return (
    reported.stored.report.status === 'klaar' &&
    checkMatchReport(reportForRules(reported.stored), matchForRules(reported.match)).errors.length === 0
  )
}

/**
 * The score at half-time of a match that was played, from the side of sc Heerenveen, with
 * where it comes from, or `null` when it is not known. What the editors filled in wins; then
 * the goals of a complete report decide (`doelpunten`, see `halfTimeScore`), also when the
 * database has not stored that yet; without them the stored score does, with the source it
 * has (the old fansite, or the goals as the import worked them out, #2360). A match that is
 * still being played has none: its goals are not the whole first half yet. `stored` may be
 * missing for a match without a report. The editors' form shows this and saves against it
 * (#2360). The decision is in docs/beslissingen/hosting-en-data.md, under _De ruststand
 * heeft drie bronnen_ and its **Later:** lines.
 */
export function shownHalfTime(reported: {
  match: ReportedMatch['match']
  stored: ReportedMatch['stored'] | undefined
}): null | { score: HalfTimeScore; source: ShownHalfTimeSource } {
  const { match, stored: report } = reported

  if (match.status !== 'played') {
    return null
  }

  const stored =
    match.halfTimeFor !== null && match.halfTimeAgainst !== null && match.halfTimeSource !== null
      ? { against: match.halfTimeAgainst, for: match.halfTimeFor }
      : null

  if (stored !== null && match.halfTimeSource === 'redactie') {
    return { score: stored, source: 'redactie' }
  }

  // The goals of a complete report win over the old fansite, which only fills the rest.
  const derived =
    report !== undefined && isCompleteReport({ match, stored: report }) ? halfTimeScore(reportForRules(report)) : null

  if (derived !== null) {
    return { score: derived, source: 'doelpunten' }
  }

  return stored === null || match.halfTimeSource === null ? null : { score: stored, source: match.halfTimeSource }
}
