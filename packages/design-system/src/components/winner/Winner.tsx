import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { WinnerMark } from './WinnerMark'
import { WinnerWord } from './WinnerWord'

/**
 * The looks a Winner can have: `default` is a large mark with the label in red above the name,
 * `compact` a smaller one with the name beside it, for a card whose heading already says who
 * it is about.
 */
export const winnerAppearances = ['default', 'compact'] as const

export type WinnerProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * `default` shows the label. `compact` has a smaller mark that stays beside the text, and
   * only a screen reader hears the label.
   */
  appearance?: (typeof winnerAppearances)[number]
  /**
   * The average grade, written the Dutch way, such as `7,8`. It is text, and a screen reader
   * reads "gemiddeld cijfer" before it.
   */
  average: string
  /**
   * Gold beams round the leaf instead of blue ones, for the Útblinker van de útblinkers. The
   * label says so too, so colour isn't the only difference.
   */
  gold?: boolean | undefined
  /** The red label above the name, such as "Uitblinker vorige wedstrijd", shown in capitals. */
  label: string
  /** One small line under the name, such as "Thuis tegen Testclub, 3–1". Without it, none. */
  line?: string | undefined
  /** The name, shown large. */
  name: string
}

/**
 * The player or coach whom the supporters graded highest: the mark of the club's pompeblêd with
 * beams, with the average in white in the leaf, and next to it a red label, the name and one
 * small line. Where the width is tight, the text goes under the mark. The mark is decoration:
 * the average is text, and a screen reader reads it with "gemiddeld cijfer". winner.css gives
 * it its look. `Winner.Mark` is the mark alone, for beside the
 * word or the name, and `Winner.Word` is the mark with the word "uitblinker", for a quiet
 * line behind a name or a match.
 */
const WinnerCard = ({ appearance = 'default', average, className, gold, label, line, name, ...props }: WinnerProps) => (
  <div
    {...props}
    className={classNames(
      'hf-winner',
      appearance === 'compact' && 'hf-winner-compact',
      gold && 'hf-winner-gold',
      className,
    )}
  >
    <div className="hf-winner-body">
      <span className="hf-winner-badge">
        <WinnerMark appearance="large" />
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

WinnerCard.displayName = 'Winner'

export const Winner = Object.assign(WinnerCard, { Mark: WinnerMark, Word: WinnerWord })
