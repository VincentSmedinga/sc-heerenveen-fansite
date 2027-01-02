import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { DotLine } from '../dot-line/DotLine'
import { SplitBar } from '../split-bar/SplitBar'

export type OutcomeLineProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The text, such as `9 gewonnen · 15 gelijk · 52 verloren`. It carries the meaning. */
  children: string
  draws: number
  losses: number
  wins: number
}

/** The tones of the first parts of the text, in its order: wins, draws and losses. */
const tones = ['positive', 'neutral', 'negative']

/** The parts of the text between " · ", the first three in the colour of their outcome. */
const colouredParts = (text: string) =>
  text
    .split(' · ')
    .map((part, index) =>
      index < tones.length ? <span className={`hf-chart-tone-${tones[index]} hf-chart-tone-text`}>{part}</span> : part,
    )

/**
 * One line with the results: a bar in the colours of the outcomes, with the letters W, G and V,
 * and the text, which starts with the wins, the draws and the losses, each in its colour. The
 * bar is decoration and hidden from a screen reader; the text says the same.
 */
export const OutcomeLine = ({ children, className, draws, losses, wins, ...props }: OutcomeLineProps) => (
  <div {...props} className={classNames('hf-outcome-line', className)}>
    <SplitBar
      className="hf-outcome-line-bar"
      parts={[
        { count: wins, letter: 'W', tone: 'positive' },
        { count: draws, letter: 'G', tone: 'neutral' },
        { count: losses, letter: 'V', tone: 'negative' },
      ]}
    />
    <span>
      <DotLine parts={colouredParts(children)} />
    </span>
  </div>
)
