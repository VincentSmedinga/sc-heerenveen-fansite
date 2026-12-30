import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Text } from '../text/Text'

export type CardNoteProps = Omit<ComponentPropsWithoutRef<'p'>, 'children'> & {
  /** The sentences of the line, as running text. */
  children: React.ReactNode
}

/**
 * The line at the foot of a card that says what limits or explains its figures: a paragraph in
 * Meta whose lines are about as long as each other (`hf-text-remark`, see text.css). A card
 * has at most one, after its content and legend and before its credit, link and strip. It is
 * written as a property of the card, `Card.Note`, and a line that also shows outside a card
 * uses it too.
 */
export const CardNote = ({ children, className, ...props }: CardNoteProps) => (
  <Text appearance="meta" className={classNames('hf-text-remark', className)} {...props}>
    {children}
  </Text>
)

CardNote.displayName = 'Card.Note'
