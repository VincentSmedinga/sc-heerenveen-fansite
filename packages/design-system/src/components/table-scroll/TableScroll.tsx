'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

export type TableScrollProps = {
  /** The table, or the tables, that may be wider than the room. */
  children: ReactNode
  /** The classes of the block, such as the one that makes it the container of its width. */
  className: string
  /** The name of the block while it can take the focus: the caption of the table. */
  label: string
}

/**
 * A browser does not scroll to an element that takes the focus while it is inside the block,
 * even when a cell that stays (`position: sticky`, such as the names of a table with
 * `stickyColumns`) lies over it. This scrolls the block until the element and its focus ring
 * stand beside those cells (WCAG 2.4.11). It measures their edge, because a long name or a
 * reader's own text spacing makes their column wider than any share that CSS can give.
 */
const showBesideStickyCells = (block: HTMLElement, element: HTMLElement) => {
  const cell = element.closest('th, td')
  const cells = [...(cell?.parentElement?.children ?? [])]
  const sticky = cells.filter((other) => getComputedStyle(other).position === 'sticky')

  // Only for the focus of a keyboard. A press of the mouse also focuses a button, and a table
  // that moved under the pointer would lose the click.
  if (sticky.length === 0 || sticky.includes(cell!) || !element.matches(':focus-visible')) {
    return
  }

  const { outlineOffset, outlineWidth } = getComputedStyle(element)
  const ring = (Number.parseFloat(outlineOffset) || 0) + (Number.parseFloat(outlineWidth) || 0)
  const box = element.getBoundingClientRect()
  const covered = Math.max(...sticky.map((other) => other.getBoundingClientRect().right)) - (box.left - ring)
  const beyond = box.right + ring - block.getBoundingClientRect().right

  // Whole pixels, because a browser may round the scroll position.
  if (covered > 0) {
    block.scrollLeft -= Math.ceil(covered)
  } else if (beyond > 0) {
    // As far as the end of the element needs, and never so far that its start goes under.
    block.scrollLeft += Math.min(Math.ceil(beyond), Math.floor(-covered))
  }
}

/**
 * Whether the table fits in the block. The rules for columns that stay (data-table.css) hold
 * only while the block can take the focus, and they make a name column wider than it needs. So
 * a table with those columns that does not fit is measured again without the rules, which
 * `data-measuring` switches off: a table that fits then does not scroll. Nothing is painted in
 * between, and the `tabindex` stays, so the block keeps the focus. It also gets back the place
 * it was scrolled to.
 */
const tableFits = (block: HTMLElement) => {
  const fits = block.scrollWidth <= block.clientWidth

  if (fits || block.querySelector(':scope > .hf-data-table-sticky') === null) {
    return fits
  }

  const root = block.ownerDocument.documentElement
  const { overflowAnchor } = root.style
  const { scrollLeft } = block

  // Without the rules more names wrap, so the table is taller for a moment. WebKit would follow
  // a row that moves down and leave the page there, so the page keeps no anchor meanwhile.
  root.style.overflowAnchor = 'none'
  block.setAttribute('data-measuring', '')
  const fitsWithout = block.scrollWidth <= block.clientWidth
  block.removeAttribute('data-measuring')
  block.scrollLeft = scrollLeft
  // Lays the page out as it was, before it may keep an anchor again.
  block.getBoundingClientRect()
  root.style.overflowAnchor = overflowAnchor

  return fitsWithout
}

/**
 * The block round a table that scrolls sideways when the table is wider than its room, so the
 * table never makes the page scroll. A keyboard reaches the block, which has the name of the
 * table, and scrolls it with the arrow keys. It takes the focus only while there is something
 * to scroll. Without JavaScript the browser can't tell, so the block can always take it. A
 * link or button that takes the focus of the keyboard never stays under the cells that don't
 * scroll (see `showBesideStickyCells`).
 */
export const TableScroll = ({ children, className, label }: TableScrollProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState(false)

  useEffect(() => {
    const block = ref.current

    // An environment without ResizeObserver, such as a test without a layout, keeps the block
    // as the server sent it.
    if (block === null || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    // The sizes change with the window, with the columns that show and with the size of text.
    const observer = new ResizeObserver(() => setFits(tableFits(block)))

    observer.observe(block)

    for (const child of block.children) {
      observer.observe(child)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div
      className={`${className} hf-table-scroll`}
      onFocus={(event) => showBesideStickyCells(event.currentTarget, event.target)}
      ref={ref}
      {...(fits ? {} : { 'aria-label': label, role: 'group', tabIndex: 0 })}
    >
      {children}
    </div>
  )
}
