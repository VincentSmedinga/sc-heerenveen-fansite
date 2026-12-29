import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'

export type CardRowProps = ComponentPropsWithoutRef<'div'>

/**
 * A few short parts of a card on one line where there is room, and each on a line of its own
 * where there is not, such as a link and a line of small text at the foot of a card. It only
 * works inside a Card, so it is written as Card.Row. card-row.css gives it its look.
 */
export const CardRow = ({ className, ...props }: CardRowProps) => (
  <div className={classNames('hf-card-row', className)} {...props} />
)

// The name in React's developer tools and in the code examples in Storybook.
CardRow.displayName = 'Card.Row'
