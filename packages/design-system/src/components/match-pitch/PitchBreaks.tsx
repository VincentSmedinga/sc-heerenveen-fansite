import type { CSSProperties } from 'react'

import { lineBreakOrder } from './pitch-layout'

/**
 * The breaks between the lines of a formation on an upright pitch, one after each line but the
 * last: each takes a whole row, so the next line starts on a row of its own. Drawing only, also
 * the short line that a narrow pitch shows in it (match-pitch.css): a screen reader doesn't
 * hear them.
 */
export const PitchBreaks = ({ lines }: { lines: number }) =>
  Array.from({ length: lines - 1 }, (_, line) => (
    <li
      aria-hidden="true"
      className="hf-match-pitch-break"
      key={`break-${line}`}
      style={{ '--hf-pitch-order': lineBreakOrder(line) } as CSSProperties}
    />
  ))
