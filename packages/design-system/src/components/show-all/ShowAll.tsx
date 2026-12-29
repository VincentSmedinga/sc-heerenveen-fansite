'use client'

import { type ComponentPropsWithoutRef, type MouseEvent, type ReactNode, useId, useState } from 'react'
import { flushSync } from 'react-dom'

import { Button } from '../button/Button'
import { classNames } from '../classNames'

export type ShowAllProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * One table (`DataTable` or `TopScorersTable`), one `PredictionList`, one `PlayerList`, one
   * `FigureList`, one `BarList`, one `DescriptionList` or one `List` with `lines` with every
   * row of the list, and the legend that goes with it. A `FigureList`, a `BarList`, a
   * `DescriptionList` and a `List` must be a direct child.
   */
  children: ReactNode
  /**
   * A sentence about what the closed list leaves out, such as `en 8 spelers met één
   * strafschop`. It stands between the list and the button, and goes when the list is open,
   * without JavaScript and on paper, where every row is there.
   */
  closedNote?: string | undefined
  /**
   * What comes after the list only while it is open, such as key figures. Like the later rows
   * it is there without JavaScript and on paper. With it there is a button, also when every
   * row shows.
   */
  later?: ReactNode
  /** The text of the button while the list is open. */
  lessLabel?: string
  /**
   * The text of the button while the list is closed. It says what comes with it, such as
   * `Toon alle 24 spelers`.
   */
  moreLabel: string
  /**
   * Leave the button and the hiding of the rows to a block narrower than 32rem, such as a
   * phone. A list that has room for columns on a wider block shows every row there, and has no
   * button.
   */
  narrow?: boolean
  /**
   * How many rows show while the list is closed. With 0 the whole block is hidden, with its
   * column headers and legend, and only `closedNote` and the button stand.
   */
  shown: number
  /** How many rows the list has. With `shown` rows or fewer there is no button. */
  total: number
}

/**
 * The rows of a table or a list after the first `shown`, behind a button under it. It stays one
 * list: one caption, one row of column headers, one legend, and a table that sorts, sorts every
 * row and shows the first of that order while it is closed.
 *
 * The server sends every row. A `style` element in the block hides the rows after the first
 * `shown`, only on a screen where script is on (`@media screen and (scripting: enabled)`), so
 * the page never shows them first. Paper has every row and no button. Without JavaScript every
 * row is there and the button and `closedNote` are not shown. A hidden row
 * is gone for a screen reader and the keyboard as well (`display: none`). The button says
 * whether the list is open with `aria-expanded`, keeps the focus, and stays in view when the
 * list closes. show-all.css gives it its look.
 */
export const ShowAll = ({
  children,
  className,
  closedNote,
  later,
  lessLabel = 'Toon minder',
  moreLabel,
  narrow = false,
  shown,
  total,
  ...props
}: ShowAllProps) => {
  const [open, setOpen] = useState(false)
  const id = useId()
  const hasLater = later !== undefined && later !== null && later !== false
  const more = total > shown || hasLater
  // The rows of a table, a PredictionList or a PlayerList in this block, and of no other. A
  // FigureList, a `BarList`, a `DescriptionList` and a `List` with lines count only as a child
  // of the block: a table holds such lists in its own rows (`TopScorersTable`), and those
  // stay whole. A row of a `TopScorersTable` that opens has a second row with its matches,
  // which doesn't count as a row and goes with the row before it.
  const after = `:nth-child(n + ${shown + 1})`
  const block = `[data-show-all="${id}"]`
  const opened = '.hf-top-scorers-panel'
  const tableRows = `tbody > tr:nth-child(n + ${shown + 1} of :not(${opened}))`
  const rows = `${block} ${tableRows}, ${block} ${tableRows} + ${opened}, ${block} :is(.hf-prediction-list > li, .hf-player-list > li)${after}, ${block} > .hf-figure-list > li${after}, ${block} > .hf-list-lines > li${after}, ${block} > .hf-bar-list > li${after}, ${block} > .hf-description-list > div${after}`
  // Without a row to show, a header row and a legend would stand alone.
  const hidden = shown === 0 ? `${block} > :not(style, .hf-show-all-note, .hf-show-all-button)` : rows
  const all = hasLater && shown > 0 ? `${hidden}, ${block} > .hf-show-all-later` : hidden
  const hide = `${all} { display: none; }`

  const toggle = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    // The rows must be gone before we can see where the button is.
    flushSync(() => setOpen(!open))

    if (open) {
      currentTarget.scrollIntoView({ block: 'nearest' })
    }
  }

  return (
    <div
      {...props}
      className={classNames('hf-show-all', 'hf-flow', narrow && 'hf-show-all-narrow', className)}
      data-show-all={id}
    >
      {more && !open && (
        <style>{`@media screen and (scripting: enabled) { ${narrow ? `@container hf-show-all (inline-size < 32rem) { ${hide} }` : hide} }`}</style>
      )}
      {children}
      {hasLater && <div className="hf-show-all-later hf-flow">{later}</div>}
      {more && !open && closedNote !== undefined && <p className="hf-show-all-note">{closedNote}</p>}
      {more && (
        <Button
          appearance="soft"
          aria-expanded={open}
          className="hf-show-all-button"
          // A button is of no use in the image of a card.
          data-hf-card-share-skip=""
          onClick={toggle}
          size="small"
          type="button"
        >
          {open ? lessLabel : moreLabel}
        </Button>
      )}
    </div>
  )
}
