'use client'

import { type ReactNode, useId, useState, useSyncExternalStore } from 'react'

import { Icon } from '../icon/Icon'

/**
 * A row of the top scorers that opens to show the matches the player scored in: the cells of
 * the row, an arrow at its end, and under it a row with the matches that is hidden until the
 * arrow is pressed. The server sends the cells and the matches; this part only keeps whether
 * the row is open. It belongs to `TopScorersTable` and is not exported from the package.
 *
 * Without JavaScript the row is as it was: the server sends no arrow, because a button that
 * does nothing is worse than none, and the matches stay hidden. The player's own page has them.
 * The row under the arrow is always in the table, with `hidden` while it is closed, so the
 * `aria-controls` of the button names a row that exists.
 */
export const ExpandableScorerRow = ({
  cells,
  colSpan,
  label,
  panel,
}: {
  /** The cells of the row: its place, the player and the figures. */
  cells: ReactNode
  /** The number of columns of the table, with the one of the arrow. */
  colSpan: number
  /** What the arrow is for, as a name for a screen reader, such as "Wedstrijden van Wouter". */
  label: string
  /** The matches, in the row that opens. */
  panel: ReactNode
}) => {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  // The server sends no button, and only the browser, after it has run, shows it: the server
  // snapshot is false and the browser's is true, so it also holds while hydrating.
  const ready = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

  return (
    <>
      <tr className="hf-top-scorers-expandable-row" data-open={open ? '' : undefined}>
        {cells}
        <td className="hf-top-scorers-toggle">
          {ready ? (
            <button
              aria-controls={panelId}
              aria-expanded={open}
              aria-label={label}
              className="hf-top-scorers-toggle-button"
              onClick={() => {
                setOpen(!open)
              }}
              title={label}
              type="button"
            >
              <Icon name="arrow-down" />
            </button>
          ) : null}
        </td>
      </tr>
      <tr className="hf-top-scorers-panel" hidden={!open} id={panelId}>
        <td colSpan={colSpan}>{panel}</td>
      </tr>
    </>
  )
}
