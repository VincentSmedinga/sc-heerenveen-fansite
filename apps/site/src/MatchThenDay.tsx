import type { ReactNode } from 'react'

import { Text, Time } from '@fansite/design-system'

/**
 * A match with its day after it, on one line with a middle dot between them: "Ajax thuis 2–0 ·
 * 24 okt 2009" (#2722). The match is what a reader looks for and the day its context. A day
 * that doesn't fit goes to the next line as a whole, and the dot stays behind the match, so no
 * line starts with it. A screen reader hears a comma and no dot. With `named` the name of the
 * link to the match has the day already, so a screen reader doesn't hear it a second time
 * (#2747).
 */
export const MatchThenDay = ({
  children,
  date,
  day,
  named = false,
}: {
  children: ReactNode
  date: string
  day: string
  named?: boolean
}) => (
  <>
    {children}
    {'\u00a0'}
    <Text aria-hidden="true" as="span">
      ·
    </Text>
    {named ? null : (
      <Text as="span" className="hf-visually-hidden">
        ,
      </Text>
    )}{' '}
    {/* Also in a table, whose cells break a word that doesn't fit, the day stays whole. */}
    <Time aria-hidden={named || undefined} dateTime={date} style={{ whiteSpace: 'nowrap' }}>
      {day}
    </Time>
  </>
)
