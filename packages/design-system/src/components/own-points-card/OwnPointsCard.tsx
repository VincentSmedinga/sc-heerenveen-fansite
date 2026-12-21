import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { Card, type CardGame } from '../card/Card'
import { classNames } from '../classNames'

export type OwnPointsCardProps = Omit<ComponentPropsWithoutRef<'section'>, 'aria-labelledby' | 'children'> & {
  /** What stands under the figures, such as a link to the fan's own entries. */
  children?: ReactNode
  /** The figures: the points of the season first, large, then smaller ones like the place. */
  figures: readonly OwnPointsFigure[]
  /** The game the card belongs to: its heading and drawing get the colour of the game. */
  game?: CardGame
  /** The id of the heading. */
  id?: string
}

/** A figure of the card: the number as it is shown and the words under it. */
export type OwnPointsFigure = {
  /** The number as it is shown, such as `165` or `3e`. */
  figure: string
  /** What the number is, such as `dit seizoen` or `in de stand`. */
  label: string
}

/**
 * The card "Je punten": the score of the fan who is logged in, small and in the strong blue of
 * the visitor's own figures, at the top of the column beside a game. The first figure is the
 * large one. The rest of the column is in the soft blue, so this card is the one that is about
 * the fan.
 */
export const OwnPointsCard = ({ children, className, figures, id = 'je-punten', ...props }: OwnPointsCardProps) => (
  <Card {...props} aria-labelledby={id} className={classNames('hf-own-points-card', className)} surface="strong">
    <h2 className="hf-own-points-heading" id={id}>
      Je punten
    </h2>
    <ul className="hf-own-points-figures" role="list">
      {figures.map(({ figure, label }, index) => (
        <li className="hf-own-points-figure" key={`${figure} ${label}`}>
          <span className={index === 0 ? 'hf-own-points-main' : 'hf-own-points-other'}>{figure}</span>{' '}
          <span className="hf-own-points-label">{label}</span>
        </li>
      ))}
    </ul>
    {children}
  </Card>
)
