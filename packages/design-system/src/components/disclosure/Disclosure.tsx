import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'
import { Icon } from '../icon/Icon'

/**
 * The looks a Disclosure can have: `default` is a block in a border, `plain` is the summary
 * alone, for a button in a cell or a line.
 */
export const disclosureAppearances = ['default', 'plain'] as const

export type DisclosureProps = Omit<ComponentPropsWithoutRef<'details'>, 'children'> & {
  /**
   * `default` is a block in a border with the arrow at the end of the line. `plain` has no
   * border and no room at the sides, and the arrow stands right after the text: for a button in
   * a table cell or under a line of text, such as "De 9 wedstrijden".
   */
  appearance?: (typeof disclosureAppearances)[number]
  /** What is behind the summary. */
  children: ReactNode
  /**
   * The line that opens and closes the block. It says what is behind it, such as "Invoer
   * weghalen".
   */
  summary: ReactNode
  /**
   * What is chosen or set inside, shown on the right of the summary, such as `Ajax`. A screen
   * reader hears it after the summary: "Tegenstander, Ajax". Leave it out when nothing is.
   */
  value?: ReactNode
}

/**
 * A block that opens and closes: a `details` with a summary. It works without JavaScript, and
 * the browser makes it reachable with the keyboard (Enter and Space) and announces whether it
 * is open. disclosure.css gives it its look: the summary is a target of at least 44 pixels
 * high, with the arrow of the other folds that points down while it is closed and up when it
 * is open. The plain look keeps that target and the arrow, without the border. On paper it is
 * printed open, without the arrow. Put a heading in the block only when the block holds a
 * section of its own.
 */
export const Disclosure = ({
  appearance = 'default',
  children,
  className,
  summary,
  value,
  ...props
}: DisclosureProps) => {
  const hasValue = value !== undefined && value !== ''

  return (
    <details
      className={classNames('hf-disclosure', appearance !== 'default' && `hf-disclosure-${appearance}`, className)}
      {...props}
    >
      <summary>
        {/* Beside a value the words get a box of their own, so a word stays whole. */}
        {hasValue ? <span className="hf-disclosure-label">{summary}</span> : summary}
        {hasValue && (
          <span className="hf-disclosure-value">
            <span className="hf-visually-hidden">, </span>
            {value}
          </span>
        )}
        <Icon name="arrow-down" />
      </summary>
      <div className="hf-disclosure-content">{children}</div>
    </details>
  )
}
