import { ShortMatch, Time } from '@fansite/design-system'

import { matchKey, type RecordEntry } from './all-time-players'
import { formatShortDay } from './match-format'
import { shortMatchProps } from './short-match-props'

/**
 * What stands under the name of a holder of a record that was made in a match: the match in one
 * short line, with a link when it has a page (`reportHrefs`, by season, competition and round),
 * and the day after it. The name of a link ends on the day, so two matches against the same
 * club are not called the same; a screen reader then does not hear the day a second time.
 */
export function recordMatch(match: NonNullable<RecordEntry['match']>, reportHrefs: ReadonlyMap<string, string>) {
  const href = reportHrefs.get(matchKey(match.season, match.competition, match.round))
  const day = formatShortDay(match.date)

  return (
    <>
      <ShortMatch {...shortMatchProps(match)} href={href} linkContext={href === undefined ? undefined : day} />
      <Time aria-hidden={href === undefined ? undefined : true} dateTime={match.date} style={{ whiteSpace: 'nowrap' }}>
        {day}
      </Time>
    </>
  )
}
