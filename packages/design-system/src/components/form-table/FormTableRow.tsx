'use client'

import { type ReactNode, useId, useState, useSyncExternalStore } from 'react'

import { Icon } from '../icon/Icon'

/**
 * A row of `FormTable` with the arrow that opens the matches in the row under it. The server
 * sends the cells and the matches; this part only keeps whether the row is open. It is not
 * exported from the package.
 *
 * Without JavaScript the server sends no arrow, and the matches are shown. With JavaScript they
 * are hidden before React has run too, by form-table.css, so nothing jumps; after that
 * `hidden` says it.
 */
export const FormTableRow = ({
  cells,
  label,
  panel,
}: {
  /** The cells of the row: the club, its marks and its figures. */
  cells: ReactNode
  /** What the arrow is for, as a name for a screen reader, such as "Wedstrijden van Ajax". */
  label: string
  /** The matches, in the row that opens. */
  panel: ReactNode
}) => {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  // The server snapshot is false and the browser's is true, so it also holds while hydrating.
  const ready = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

  return (
    <>
      <tr className="hf-form-table-row">
        {cells}
        <td className="hf-form-table-toggle">
          {ready ? (
            <button
              aria-controls={panelId}
              aria-expanded={open}
              aria-label={label}
              className="hf-form-table-toggle-button"
              onClick={() => {
                setOpen(!open)
              }}
              type="button"
            >
              <Icon name="arrow-down" />
            </button>
          ) : null}
        </td>
      </tr>
      <tr className="hf-form-table-panel" data-ready={ready ? '' : undefined} hidden={ready && !open} id={panelId}>
        {/* Every column: the club, the marks, the points, the goals and the arrow. */}
        <td colSpan={5}>{panel}</td>
      </tr>
    </>
  )
}
