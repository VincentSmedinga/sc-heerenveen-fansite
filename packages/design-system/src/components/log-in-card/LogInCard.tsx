import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { Card } from '../card/Card'
import { classNames } from '../classNames'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { Text } from '../text/Text'

export type LogInCardProps = Omit<ComponentPropsWithoutRef<'div'>, 'aria-labelledby'> & {
  /** The form: the errors, the field for the address, and the row with the button and link. */
  children: ReactNode
  /** The level of the heading, one under the heading above the card. */
  level?: Exclude<HeadingLevel, 1>
  /** What logging in is for here, in one sentence. */
  message: ReactNode
}

/**
 * The card to log in: the heading "Inloggen", one sentence on what it is for, and the form.
 * It is Sand, on its own on a page and inside another card too, where it stands a little
 * further from what is above it. The button fills the card on a phone and is as wide as its
 * text where the card is wider: that follows the width of the card, not of the window, so the
 * same card fits a narrow column and a wide page. Put a Form in it, with a Form.Actions that
 * holds the button and the link to make an account.
 *
 * The card is a `div` and not a landmark: a page can hold one in each card of a match, and
 * landmarks that all have the name Inloggen can't be told apart. The heading names the part.
 */
export const LogInCard = ({ children, className, id = 'inloggen', level = 2, message, ...props }: LogInCardProps) => (
  <Card {...props} as="div" className={classNames('hf-log-in-card', className)} id={id} surface="warm">
    <Heading id={`${id}-kop`} level={level}>
      Inloggen
    </Heading>
    <Text>{message}</Text>
    {children}
  </Card>
)
