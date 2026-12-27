/* eslint-disable no-restricted-syntax -- a stand-in for a component of the design system */
import { Fragment, type ReactNode } from 'react'

/*
 * The middle dot of a `DotLine` is drawn by CSS, which a test has none of. In the tests of the
 * site this stands in for the module of the design system: the dot is a character, hidden from
 * a screen reader, so a test can say where the dots are. The design system tests the drawing.
 */

export const Dot = () => (
  <>
    {' '}
    <span aria-hidden="true">·</span>{' '}
  </>
)

export const DotLine = ({ parts, spoken }: { parts: readonly ReactNode[]; spoken?: ',' | ';' | undefined }) =>
  parts.map((part, index) => (
    // The parts have no names, so the position is the only key.
    <Fragment key={index}>
      {index > 0 ? <Dot /> : null}
      {part}
      {spoken !== undefined && index < parts.length - 1 ? <span className="hf-visually-hidden">{spoken}</span> : null}
    </Fragment>
  ))

export const dotted = (text: string): ReactNode => {
  const parts = text.split(' · ')

  return parts.length === 1 ? text : <DotLine parts={parts} />
}

/** A text with dots as the HTML of a render has it, for a test that looks in that HTML. */
export const dots = (text: string) => text.replaceAll(' · ', ' <span aria-hidden="true">·</span> ')

/** The reverse of `dots`, for a test that reads a whole line out of that HTML. */
export const undots = (html: string) => html.replaceAll(' <span aria-hidden="true">·</span> ', ' · ')
