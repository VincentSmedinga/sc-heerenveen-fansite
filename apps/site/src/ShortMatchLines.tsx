import { ShortMatch, Text, Time } from '@fansite/design-system'

import { formatShortDay } from './match-format'
import { MetaLine } from './MetaLine'
import { shortMatchProps } from './short-match-props'

/**
 * A played match where the card is about something else (#2830): the match as a `ShortMatch`
 * and, with `details`, a small line with the day and what `details` adds. A link names the day
 * for a screen reader, so two like results have different names, and "verslag", or "wedstrijd"
 * for the page of a match without a report. A screen reader then does not hear the day twice.
 */
export function ShortMatchLines({
  details,
  href,
  match,
  withoutReport = false,
}: {
  /** What follows the day in the small line. Without it there is no line. */
  details?: readonly string[] | undefined
  /** The address of the page of the match, when it has one. */
  href: string | undefined
  match: Parameters<typeof shortMatchProps>[0] & { matchDate: string }
  withoutReport?: boolean
}) {
  const day = formatShortDay(match.matchDate)
  const kind = withoutReport ? 'wedstrijd' : 'verslag'

  return (
    <>
      <Text>
        <ShortMatch
          {...shortMatchProps(match)}
          href={href}
          linkContext={href === undefined ? undefined : `${kind}, ${day}`}
        />
      </Text>
      {details === undefined ? null : (
        <MetaLine
          parts={[
            <Time aria-hidden={href === undefined ? undefined : true} dateTime={match.matchDate} key="day">
              {day}
            </Time>,
            ...details,
          ]}
        />
      )}
    </>
  )
}
