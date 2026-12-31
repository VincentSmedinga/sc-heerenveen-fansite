'use client'

import { type ComponentPropsWithoutRef, type ReactNode, useState, useSyncExternalStore } from 'react'

import { Button } from '../button/Button'
import { classNames } from '../classNames'

/**
 * A table with columns behind a button where the table is narrow, such as the wins, draws and
 * losses on a phone. Put the table in it, with `more: true` on the columns that wait behind the
 * button, and the legend that goes with them (`tableLegend` gives a `more` column an item that
 * goes with it). A table of numbers and a table with text both take it. It is written as
 * `DataTable.More`.
 *
 * On paper every column is there too, and so is no button.
 * Where the room is, the columns are always there and the button is hidden. The room is that of
 * the block itself, not of the screen, as with the columns that fold (see data-table.css), so
 * it is right in a narrow column on a wide screen too. Without JavaScript every column is there
 * and no button shows, because a button that does nothing is worse than a table that scrolls
 * sideways. The server sends the button, and where script is on (`scripting: enabled`) the CSS
 * hides the columns from the first paint and keeps the place of the button, so the page does
 * not get shorter once the script runs (#2627). Until then the button is invisible, also to Tab
 * and a screen reader. With `button={false}` there is no button and the columns are hidden on
 * the server too.
 * With all columns, opened, without JavaScript or where the room is, a name in the first column
 * breaks only between words or at a hyphen, unless a word is wider than the block of the table.
 * A table that does not fit then scrolls in that block. The image of a card can't scroll, so
 * with an opened table it gets wider (see openTables.ts). Not with columns behind the button.
 * A column with `more: 'narrow'`, `'narrower'`, `'narrowest'` or `'tiny'` goes behind the
 * button only
 * where the block is narrower still (see data-table.css), so a table that is too wide for a
 * phone loses one column at a time and no more than it must; the legend follows.
 * The button is there only where a column is hidden (see data-table.css), so a table whose only
 * columns behind it are such narrower ones has none on a wider block.
 * The button says whether the columns are shown with `aria-expanded`, its arrow points
 * sideways (`widens`), and the hidden columns
 * are gone for a screen reader as well, so the table reads as the table that is shown.
 *
 * With `beside`, two tables with the same columns and one button stand next to each other
 * where the block is wide enough (34.25rem), with the legend under both, and under each other
 * where it is not. Each then has half of the block, so the names of the rows must be short. The
 * order in the source stays the order of reading.
 */
export const MoreColumns = ({
  about,
  beside = false,
  bleed = false,
  button = true,
  children,
  className,
  less = 'Toon minder',
  more = 'Toon meer',
  ...props
}: Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * Words only a screen reader hears after the text of the button, that say which table it is
   * of, such as `kolommen van Per competitie`. Give them when a page has more than one of
   * these buttons, so their names differ.
   */
  about?: string
  /** Puts two tables side by side where there is room, with their legend under both. */
  beside?: boolean
  /**
   * In a fold (`Disclosure`), the block reaches 0.5rem further on each side, for a table
   * that is just too wide for the fold.
   */
  bleed?: boolean
  /**
   * Without it there is no button, and the `more` columns are just gone where the block is
   * narrow, also without JavaScript: for a card whose full table is on a page of its own.
   */
  button?: boolean
  /** The table, and the legend under it. */
  children: ReactNode
  /** The text of the button while the columns are shown. */
  less?: string
  /** The text of the button while the columns are hidden. */
  more?: string
}) => {
  const [open, setOpen] = useState(false)
  // `data-ready` says that the script runs: the server snapshot is false and the browser's is
  // true, so it also holds while hydrating. Until then the CSS goes by `scripting` alone.
  const ready = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

  return (
    <div
      {...props}
      className={classNames('hf-data-table-more', bleed && 'hf-data-table-bleed', 'hf-flow', className)}
      data-open={open ? '' : undefined}
      data-ready={ready || !button ? '' : undefined}
    >
      {button && (
        <Button
          appearance="soft"
          aria-expanded={open}
          className="hf-data-table-more-button"
          // A button is of no use in the image of a card.
          data-hf-card-share-skip=""
          onClick={() => setOpen((value) => !value)}
          size="small"
          type="button"
          // The table gets wider, not longer, so the arrow points sideways.
          widens
        >
          {open ? less : more}
          {about === undefined ? null : <span className="hf-visually-hidden">, {about}</span>}
        </Button>
      )}
      {beside ? <div className="hf-data-table-beside">{children}</div> : children}
    </div>
  )
}

MoreColumns.displayName = 'DataTable.More'
