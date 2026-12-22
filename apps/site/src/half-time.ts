import type { ReportedMatch } from '@fansite/db/match-reports'

import { matchForRules, reportForRules } from '@fansite/db/match-reports'
import { checkMatchReport, type HalfTimeScore, halfTimeScore } from '@fansite/shared/match-report'

// The score at half-time that the match page and the report form in the admin show (#2360).

/** Where the score at half-time that a page or the report form shows comes from. */
export type ShownHalfTimeSource = 'doelpunten' | 'oude-fansite' | 'redactie'

/**
 * The score at half-time of a match that was played, from the side of sc Heerenveen, or `null`
 * when it is not known. What the editors filled in wins; then the goals of a complete report
 * decide (see `halfTimeScore`); without them the stored score does, whatever its source (the
 * old fansite, or the goals as the import worked them out, #2360). A match that is still being
 * played has none: its goals are not the whole first half yet. The decision is in
 * docs/beslissingen/hosting-en-data.md, under _De ruststand heeft drie bronnen_ and its
 * **Later:** line.
 */
export function halfTimeOf(reported: Pick<ReportedMatch, 'match' | 'stored'>): HalfTimeScore | null {
  return shownHalfTime(reported)?.score ?? null
}

/** Whether the report of a match is `klaar` and the rules find no error in it. */
export function isCompleteReport(reported: Pick<ReportedMatch, 'match' | 'stored'>) {
  return (
    reported.stored.report.status === 'klaar' &&
    checkMatchReport(reportForRules(reported.stored), matchForRules(reported.match)).errors.length === 0
  )
}

/**
 * The score at half-time as `halfTimeOf` gives it, with where it comes from, for the report
 * form in the admin: the score of the editors, the goals of a complete report (`doelpunten`,
 * also when the match page works it out and the database has not stored it yet), or else the
 * score that is stored with the source it has. `stored` may be missing for a match without a
 * report. The editors' form shows this and saves against it (#2360).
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
