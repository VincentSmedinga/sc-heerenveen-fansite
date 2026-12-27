import { ShortMatch, Time } from '@fansite/design-system'

import { formatShortDay } from './match-format'
import { shortMatchProps } from './short-match-props'

/**
 * A match of a record: the short line of the match, a link when it has a page (`href`), and
 * its day after it, outside the link. The day goes to the next line where it does not fit. The
 * name of a link ends on the day, so two matches with the same result are not called the same;
 * a screen reader then does not hear the day a second time.
 */
export function MatchWithDay({
  href,
  match,
}: {
  href: string | undefined
  match: Parameters<typeof shortMatchProps>[0] & { matchDate: string }
}) {
  const day = formatShortDay(match.matchDate)

  return (
    <>
      <ShortMatch {...shortMatchProps(match)} href={href} linkContext={href === undefined ? undefined : day} />{' '}
      <Time
        aria-hidden={href === undefined ? undefined : true}
        dateTime={match.matchDate}
        style={{ whiteSpace: 'nowrap' }}
      >
        {day}
      </Time>
    </>
  )
}
