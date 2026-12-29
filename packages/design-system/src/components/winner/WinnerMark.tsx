import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { pompebledPath, pompebledRotation } from '../logo/Pompebled'
import { winnerMarks, winnerRimWidth } from './winnerMarkPaths'

/** The two drawings of the mark: with twelve beams, or with eleven dots. */
export const winnerMarkAppearances = ['small', 'large'] as const

export type WinnerMarkProps = Omit<ComponentPropsWithoutRef<'svg'>, 'children' | 'viewBox'> & {
  /**
   * `small` (default) has dots and stands beside a word or a name. `large` has beams and is
   * drawn as large as its box, as under the grade of a Winner.
   */
  appearance?: (typeof winnerMarkAppearances)[number]
}

/**
 * The mark of an Uitblinker: the pompeblêd of the crest, red with a white rim, with blue beams
 * round it, or gold ones on a Winner with `gold`. It is decoration, hidden from a screen
 * reader, so it never stands without a word or a name beside it that says the same. winner.css
 * gives it its colours and its size.
 */
export function WinnerMark({ appearance = 'small', className, ...props }: WinnerMarkProps) {
  const { beams, beamWidth, viewBox } = winnerMarks[appearance]

  return (
    <svg
      height="1.25em"
      width="1.25em"
      {...props}
      aria-hidden="true"
      className={classNames('hf-winner-mark', `hf-winner-mark-${appearance}`, className)}
      focusable="false"
      viewBox={viewBox}
    >
      <path className="hf-winner-mark-beams" d={beams} strokeWidth={beamWidth} />
      <g transform={`rotate(${pompebledRotation})`}>
        <path className="hf-winner-mark-rim" d={pompebledPath} strokeWidth={winnerRimWidth} />
        <path className="hf-winner-mark-leaf" d={pompebledPath} />
      </g>
    </svg>
  )
}

WinnerMark.displayName = 'Winner.Mark'
