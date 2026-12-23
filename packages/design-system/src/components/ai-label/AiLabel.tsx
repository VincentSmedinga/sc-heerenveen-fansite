import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Icon } from '../icon/Icon'

export type AiLabelProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  /** The label has no children: it always says the same. */
  children?: never
}

/**
 * The label "Gegenereerd door AI" with a spark, right after a text that a language model wrote.
 * It stands on the line of the last sentence. When it doesn't fit there, the whole label goes
 * to the next line; it only breaks when it is wider than a line. The spark is decoration, so a
 * screen reader reads the words only.
 */
export const AiLabel = ({ className, ...props }: AiLabelProps) => (
  <span {...props} className={classNames('hf-meta', 'hf-ai-label', className)}>
    <Icon name="spark" />
    Gegenereerd door AI
  </span>
)
