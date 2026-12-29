import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'

/**
 * The looks a Winner can have: `default` is a large star with the label in red above the name,
 * `compact` a small star with the name beside it, for a card whose heading already says who
 * it is about.
 */
export const winnerAppearances = ['default', 'compact'] as const

export type WinnerProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * `default` shows the label. `compact` has a small star that stays beside the text, and
   * only a screen reader hears the label.
   */
  appearance?: (typeof winnerAppearances)[number]
  /**
   * The average grade, written the Dutch way, such as `7,8`. It is text, and a screen reader
   * reads "gemiddeld cijfer" before it.
   */
  average: string
  /** The red label above the name, such as "Uitblinker vorige wedstrijd", shown in capitals. */
  label: string
  /** One small line under the name, such as "Thuis tegen Testclub, 3–1". Without it, none. */
  line?: string | undefined
  /** The name, shown large. */
  name: string
}

/**
 * The star for the player whom the supporters graded highest: a faceted star in two blues,
 * with the average in white, and next to it a red label, the name and one small line. Where
 * the width is tight, the text goes under the star. The star itself is decoration, drawn with
 * CSS: the average is text, and a screen reader reads it with "gemiddeld cijfer". winner.css
 * gives it its look.
 */
export const Winner = ({ appearance = 'default', average, className, label, line, name, ...props }: WinnerProps) => (
  <div {...props} className={classNames('hf-winner', appearance === 'compact' && 'hf-winner-compact', className)}>
    <div className="hf-winner-body">
      <span className="hf-winner-star">
        <span className="hf-visually-hidden">Gemiddeld cijfer </span>
        <span className="hf-winner-average">{average}</span>
      </span>
      <span className="hf-winner-text">
        <span className={appearance === 'compact' ? 'hf-visually-hidden' : 'hf-winner-label'}>{label}</span>
        <span className="hf-winner-name">{name}</span>
        {line ? <span className="hf-meta hf-winner-line">{line}</span> : null}
      </span>
    </div>
  </div>
)
