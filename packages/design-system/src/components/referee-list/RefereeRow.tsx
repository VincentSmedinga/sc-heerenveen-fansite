'use client'

import { type ReactNode, useId, useState, useSyncExternalStore } from 'react'

import { Icon } from '../icon/Icon'

/**
 * A row of `RefereeList` with the arrow that opens the matches under it. The server sends the
 * row and the matches; this part only keeps whether the row is open. It is not exported from
 * the package.
 *
 * Without JavaScript the server sends no arrow, and the matches are shown. With JavaScript they
 * are hidden before React has run too, by referee-list.css, so nothing jumps; after that
 * `hidden` says it.
 */
export const RefereeRow = ({
  label,
  panel,
  row,
}: {
  /** What the arrow is for, as a name for a screen reader, such as "Wedstrijden van Wouter". */
  label: string
  /** The matches, each a list item. */
  panel: ReactNode
  /** The flag, the name and the number of matches. */
  row: ReactNode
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
    <li className="hf-referee-list-item">
      <div className="hf-referee-list-row">
        {row}
        <span className="hf-referee-list-toggle">
          {ready ? (
            <button
              aria-controls={panelId}
              aria-expanded={open}
              aria-label={label}
              className="hf-referee-list-toggle-button"
              onClick={() => {
                setOpen(!open)
              }}
              type="button"
            >
              <Icon name="arrow-down" />
            </button>
          ) : null}
        </span>
      </div>
      <ul
        aria-label={label}
        className="hf-referee-list-panel"
        data-ready={ready ? '' : undefined}
        hidden={ready && !open}
        id={panelId}
        role="list"
      >
        {panel}
      </ul>
    </li>
  )
}
