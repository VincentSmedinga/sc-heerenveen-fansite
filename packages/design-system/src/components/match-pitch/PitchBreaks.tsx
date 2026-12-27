import type { CSSProperties } from 'react'

import { lineBreakOrder, type PitchSpot } from './pitch-layout'

/**
 * The breaks of an upright pitch, one after each line of the formation: each takes a whole row,
 * so the next line starts on a row of its own. A line is at least as high as the pitch gives
 * it, whether it takes one row or more: its break takes what one row leaves of that height
 * (match-pitch.css). The last one only does that. Drawing only, also the short line that a
 * narrow pitch shows in a break: a screen reader doesn't hear them.
 */
export const PitchBreaks = ({ spots }: { spots: readonly PitchSpot[] }) => {
  const rooms = new Map(spots.map((spot) => [spot.portrait.line, spot.portrait.room]))

  return [...rooms]
    .toSorted(([a], [b]) => a - b)
    .map(([line, room]) => (
      <li
        aria-hidden="true"
        className={line === rooms.size - 1 ? 'hf-match-pitch-break hf-match-pitch-tail' : 'hf-match-pitch-break'}
        key={`break-${line}`}
        style={{ '--hf-pitch-line-room': room, '--hf-pitch-order': lineBreakOrder(line) } as CSSProperties}
      />
    ))
}
