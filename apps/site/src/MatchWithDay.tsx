import { ShortMatch, Time } from '@fansite/design-system'

import { formatShortDay } from './match-format'
import { shortMatchProps } from './short-match-props'

/**
 * A match of a record: the short line of the match, a link when it has a page (`href`), and
 * its day after it, outside the link. The day goes to the next line where it does not fit.
 */
export function MatchWithDay({
  href,
  match,
}: {
  href: string | undefined
  match: Parameters<typeof shortMatchProps>[0] & { matchDate: string }
}) {
  return (
    <>
      <ShortMatch {...shortMatchProps(match)} href={href} />{' '}
      <Time dateTime={match.matchDate} style={{ whiteSpace: 'nowrap' }}>
        {formatShortDay(match.matchDate)}
      </Time>
    </>
  )
}
