import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'

/**
 * The colours a strip can have: `game` follows the game of the card it is in (and is blue in a
 * card that belongs to no game), `blue` is the strip of the site, and `red` is for a link that
 * takes something away.
 */
export const cardStripTones = ['game', 'blue', 'red'] as const

export type CardStripProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * One or two `CardLink`s. A second link that does not fit stands under the first.
   */
  children: React.ReactNode
  /** `game` (default), `blue` or `red`. */
  tone?: CardStripTone
}

export type CardStripTone = (typeof cardStripTones)[number]

/**
 * The strip at the foot of a card, with the link of the card in it (see card-strip.css): a bar
 * from edge to edge of the card, in the colour of its game, or in blue or red. It is the
 * last child of the card, and it stays at the bottom when the cards of a row differ in height.
 * Only the text of a link is the link, never the bar around it. It is written as a property
 * of the card, `Card.Strip`. The admin (Beheer) doesn't use it: its links are plain
 * `CardLink`s.
 */
export const CardStrip = ({ children, className, tone = 'game', ...props }: CardStripProps) => (
  <div className={classNames('hf-card-strip', tone !== 'game' && `hf-card-strip-${tone}`, className)} {...props}>
    {children}
  </div>
)

CardStrip.displayName = 'Card.Strip'
