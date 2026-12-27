import { ShortMatch, Time } from '@fansite/design-system'

import { matchKey, type RecordEntry } from './all-time-players'
import { formatShortDay } from './match-format'
import { shortMatchProps } from './short-match-props'

/**
 * What stands under the name of a holder of a record that was made in a match: the match in one
 * short line, with a link when it has a page (`reportHrefs`, by season, competition and round),
 * and the day after it.
 */
export function recordMatch(match: NonNullable<RecordEntry['match']>, reportHrefs: ReadonlyMap<string, string>) {
  return (
    <>
      <ShortMatch
        {...shortMatchProps(match)}
        href={reportHrefs.get(matchKey(match.season, match.competition, match.round))}
      />
      <Time dateTime={match.date} style={{ whiteSpace: 'nowrap' }}>
        {formatShortDay(match.date)}
      </Time>
    </>
  )
}
