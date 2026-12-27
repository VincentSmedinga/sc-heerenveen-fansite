import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { dotted } from '../dot-line/DotLine'
import { SplitBar } from '../split-bar/SplitBar'

export type OutcomeLineProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The text, such as `9 gewonnen · 15 gelijk · 52 verloren`. It carries the meaning. */
  children: string
  draws: number
  losses: number
  wins: number
}

/**
 * One line with the results: a thin bar in the colours of the outcomes, and the text. The
 * bar is decoration and hidden from a screen reader; the text says the same.
 */
export const OutcomeLine = ({ children, className, draws, losses, wins, ...props }: OutcomeLineProps) => (
  <div {...props} className={classNames('hf-outcome-line', className)}>
    <SplitBar
      className="hf-outcome-line-bar"
      parts={[
        { count: wins, tone: 'positive' },
        { count: draws, tone: 'neutral' },
        { count: losses, tone: 'negative' },
      ]}
    />
    <span>{dotted(children)}</span>
  </div>
)
