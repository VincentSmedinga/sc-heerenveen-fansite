import { Fragment, type ReactNode } from 'react'

import { classNames } from '../classNames'

/**
 * The middle dot between two parts of a line. It is a plain space that dot-line.css makes wider
 * and draws the dot in. Where the line breaks at that space, the browser takes the space away
 * and the dot goes with it, so no line begins or ends with a dot, also in centred text. A
 * screen reader hears only the space.
 */
export const Dot = ({ className }: { className?: string | undefined }) => (
  <span className={classNames('hf-dot', className)}> </span>
)

export type DotLineProps = {
  /** The parts of the line, in the order they are read. */
  parts: readonly ReactNode[]
  /**
   * What a screen reader hears after each part but the last, such as `,`. Without it, it hears
   * the parts with a space between them.
   */
  spoken?: ',' | ';' | undefined
}

/**
 * The parts of a line with a middle dot between them. Each part stays in one piece, so the line
 * breaks between two parts, and a part breaks in itself only where it is wider than the line.
 * Put it in the element that holds the line, which must not be a flex or grid container.
 */
export const DotLine = ({ parts, spoken }: DotLineProps) => (
  <>
    {parts.map((part, index) => (
      // The parts have no names, so the position is the only key.
      <Fragment key={index}>
        {index > 0 ? <Dot /> : null}
        <span className="hf-dot-part">
          {part}
          {spoken !== undefined && index < parts.length - 1 ? (
            <span className="hf-visually-hidden">{spoken}</span>
          ) : null}
        </span>
      </Fragment>
    ))}
  </>
)

/**
 * A text with " · " between its parts, such as "9 gewonnen · 15 gelijk", as a `DotLine`. A text
 * without a dot stays as it is.
 */
export const dotted = (text: string): ReactNode => {
  const parts = text.split(' · ')

  return parts.length === 1 ? text : <DotLine parts={parts} />
}
