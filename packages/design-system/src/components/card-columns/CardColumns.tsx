import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'

export type CardColumnsProps = ComponentPropsWithoutRef<'div'> & {
  /** 2 columns from 28rem (the default), or 3 from 52rem and 2 from 28rem. */
  columns?: 2 | 3
  /**
   * Two columns from 16rem instead of 28rem, with less space between them: for two short parts
   * of one card, such as two lists of matches, that stay side by side in a narrow card and on a
   * phone. Under large text they stand one under the other. Only with two columns and no lead.
   */
  compact?: boolean
  /**
   * The cards side by side are as tall as the tallest of them, for a few cards of one kind in
   * one row, such as the three cards of the fans of a match. One under the other, each keeps
   * its own height. Not with `lead`.
   */
  equal?: boolean
  /** A card that gets the first column to itself, with the other cards beside it. */
  lead?: ReactNode
  /**
   * All cards side by side in one row, however many there are, as tall as each other, from
   * 40rem; narrower they stand one under the other. For cards of which some can be missing,
   * so a row of one, two or three is filled. Not with `columns`, `compact`, `lead` or `wide`.
   */
  row?: boolean
  /**
   * Two columns only where each has the room of a wide card, such as a card with a table to
   * fill in. Narrower, the cards stand under each other.
   */
  wide?: boolean
}

/**
 * Cards in two columns, or three with `columns`, when the place they are in is wide enough,
 * and one under the other when it is not.
 * The order in the code is the order of reading: the first card on the left, the second on
 * the right, the third on the left again, so a keyboard and a screen reader go through the
 * cards in the order they are written.
 * A card that is taller than its neighbour leaves a gap under the neighbour.
 * In a browser that knows grid lanes, every card goes to the shortest column instead, and
 * the gaps are gone. With `equal` the cards of a row are as tall as each other instead.
 * With `lead`, that card is read first and has the first column to itself, so a card that is
 * much longer than the others leaves no gaps between them. The others stand in the one or two
 * columns beside it, and under it in a narrow place.
 * card-columns.css gives it its look.
 */
export const CardColumns = ({
  children,
  className,
  columns = 2,
  compact,
  equal,
  lead,
  row,
  wide,
  ...props
}: CardColumnsProps) => {
  const grid = <div className="hf-card-columns-grid">{children}</div>

  return (
    <div
      {...props}
      className={classNames(
        'hf-card-columns hf-cards',
        columns === 3 && 'hf-card-columns-three',
        compact && 'hf-card-columns-compact',
        equal && 'hf-card-columns-equal',
        wide && 'hf-card-columns-wide',
        row && 'hf-card-columns-row',
        className,
      )}
    >
      {lead ? (
        <div className="hf-card-columns-split">
          {lead}
          {grid}
        </div>
      ) : (
        grid
      )}
    </div>
  )
}
