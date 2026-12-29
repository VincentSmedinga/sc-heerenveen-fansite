import type { RecordedMatch } from '@fansite/db/match-records'

import { matchForRules, recordForRules } from '@fansite/db/match-records'
import { checkMatchRecord, type HalfTimeScore, halfTimeScore } from '@fansite/shared/match-record'

// The score at half-time that the record form in the admin shows (#2360). The page of a match
// does not show it.

/** Where the score at half-time that a page or the record form shows comes from. */
export type ShownHalfTimeSource = 'doelpunten' | 'oude-fansite' | 'redactie'

/** Whether the record of a match is `klaar` and the rules find no error in it. */
export function isCompleteRecord(recorded: Pick<RecordedMatch, 'match' | 'stored'>) {
  return (
    recorded.stored.record.status === 'klaar' &&
    checkMatchRecord(recordForRules(recorded.stored), matchForRules(recorded.match)).errors.length === 0
  )
}

/**
 * The score at half-time of a match that was played, from the side of sc Heerenveen, with
 * where it comes from, or `null` when it is not known. What the editors filled in wins; then
 * the goals of a complete record decide (`doelpunten`, see `halfTimeScore`), also when the
 * database has not stored that yet; without them the stored score does, with the source it
 * has (the old fansite, or the goals as the import worked them out, #2360). A match that is
 * still being played has none: its goals are not the whole first half yet. `stored` may be
 * missing for a match without a record. The editors' form shows this and saves against it
 * (#2360). The decision is in docs/beslissingen/hosting-en-data/, under _De ruststand
 * heeft drie bronnen_ and its **Later:** lines.
 */
export function shownHalfTime(recorded: {
  match: RecordedMatch['match']
  stored: RecordedMatch['stored'] | undefined
}): null | { score: HalfTimeScore; source: ShownHalfTimeSource } {
  const { match, stored: record } = recorded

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

  // The goals of a complete record win over the old fansite, which only fills the rest.
  const derived =
    record !== undefined && isCompleteRecord({ match, stored: record }) ? halfTimeScore(recordForRules(record)) : null

  if (derived !== null) {
    return { score: derived, source: 'doelpunten' }
  }

  return stored === null || match.halfTimeSource === null ? null : { score: stored, source: match.halfTimeSource }
}
