import { Time } from '@fansite/design-system'

import type { matchMeta } from './match-format'

/** The line above the result of a match, with the day as a `time` element. See `matchMeta`. */
export function MatchMetaLine({ meta }: { meta: ReturnType<typeof matchMeta> }) {
  return (
    <>
      <Time dateTime={meta.dateTime}>{meta.date}</Time>
      {meta.rest}
    </>
  )
}
