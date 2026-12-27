import { DotLine, Time } from '@fansite/design-system'

import type { matchMeta } from './match-format'

/** The line above the result of a match, with the day as a `time` element. See `matchMeta`. */
export function MatchMetaLine({ meta }: { meta: ReturnType<typeof matchMeta> }) {
  return (
    <DotLine
      parts={[
        <Time dateTime={meta.dateTime} key="day">
          {meta.date}
        </Time>,
        // `rest` begins with a dot, after the day.
        ...meta.rest.split(' · ').filter((part) => part !== ''),
      ]}
    />
  )
}
