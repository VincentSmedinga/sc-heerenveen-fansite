import type { ComponentPropsWithoutRef } from 'react'

import { Card, type CardGame } from '../card/Card'
import { classNames } from '../classNames'

export type StatisticsCardProps = Omit<ComponentPropsWithoutRef<'section'>, 'aria-labelledby' | 'children'> & {
  /** The figures, the one of this season first and then the one of the archive. */
  figures: readonly StatisticsFigure[]
  /** The game the card belongs to: its heading and drawing get the colour of the game. */
  game?: CardGame
  /**
   * The words of the hidden heading, which name the card. A page with more than one card of
   * this kind says to which game each belongs: `In cijfers van Foarsizzing`.
   */
  heading?: string
  /** The id of the hidden heading. A page with two cards of this kind gives each its own. */
  id?: string
}

/** One figure of the card: the number as it is shown and what it counts. */
export type StatisticsFigure = {
  /** The number as it is shown, such as `6` or `17.119`. */
  figure: string
  /** What the number counts, in a short phrase, such as `fans voorspelden dit seizoen`. */
  label: string
}

/**
 * The card "In cijfers": a few small figures with the words that say what they count, beside
 * the game of a visitor who is not logged in. The heading stays in the document for a screen
 * reader and is out of sight. The card is in the soft surface of the column beside the main
 * content. Each figure reads as one sentence: "6 fans voorspelden dit seizoen".
 */
export const StatisticsCard = ({
  className,
  figures,
  heading = 'In cijfers',
  id = 'in-cijfers',
  ...props
}: StatisticsCardProps) => (
  <Card {...props} aria-labelledby={id} className={classNames('hf-statistics-card', className)} surface="soft">
    <h2 className="hf-visually-hidden" id={id}>
      {heading}
    </h2>
    <ul className="hf-statistics-figures" role="list">
      {figures.map(({ figure, label }) => (
        <li className="hf-statistics-figure" key={`${figure} ${label}`}>
          <span className="hf-statistics-number">{figure}</span> <span className="hf-meta">{label}</span>
        </li>
      ))}
    </ul>
  </Card>
)
