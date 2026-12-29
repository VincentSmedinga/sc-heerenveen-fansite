import type { ReactNode } from 'react'

import { DotLine, Time } from '@fansite/design-system'

/**
 * A match with its day after it, on one line with a middle dot between them: "Ajax thuis 2–0 ·
 * 24 okt 2009" (#2722). The match is what a reader looks for and the day its context. A day
 * that doesn't fit goes to the next line as a whole, without the dot (see `DotLine`). A screen
 * reader hears a comma and no dot. With `named` the name of the link to the match has the day
 * already, so a screen reader doesn't hear it a second time (#2747). With `quiet` the day is
 * small and in secondary text, as other data beside a match (#2859). A `mark` is a part of its
 * own after the day, such as `Winner.Word` (#2928).
 */
export const MatchThenDay = ({
  children,
  date,
  day,
  mark,
  named = false,
  quiet = false,
}: {
  children: ReactNode
  date: string
  day: string
  mark?: ReactNode
  named?: boolean
  quiet?: boolean
}) => (
  <DotLine
    parts={[
      children,
      // Also in a table, whose cells break a word that doesn't fit, the day stays whole.
      <Time
        aria-hidden={named || undefined}
        className={quiet ? 'hf-meta' : undefined}
        dateTime={date}
        key="day"
        style={{ whiteSpace: 'nowrap' }}
      >
        {day}
      </Time>,
      ...(mark === undefined ? [] : [mark]),
    ]}
    spoken={named ? undefined : ','}
  />
)
