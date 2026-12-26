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
 * A browser scrolls to an element that takes the focus only while none of it is in view: an
 * element that is half inside the block stays half inside, and one inside the block stays where
 * it is even when a cell that stays (`position: sticky`, such as the names of a table with
 * `stickyColumns`) lies over it. This scrolls the block until the element and its focus ring
 * stand inside it, and beside those cells (WCAG 2.4.11). It measures their edge, because a
 * long name or a reader's own text spacing makes their column wider than any share that CSS
 * can give.
 */
const showWholeInBlock = (block: HTMLElement, element: HTMLElement) => {
  const cell = element.closest('th, td')
  const cells = [...(cell?.parentElement?.children ?? [])]
  const sticky = cells.filter((other) => getComputedStyle(other).position === 'sticky')

  // Only for the focus of a keyboard. A press of the mouse also focuses a button, and a table
  // that moved under the pointer would lose the click. The block itself, which scrolls with the
  // arrow keys, and what is not in a cell have nothing to show.
  if (cell === null || element === block || sticky.includes(cell) || !element.matches(':focus-visible')) {
    return
  }

  const { outlineOffset, outlineWidth } = getComputedStyle(element)
  const ring = (Number.parseFloat(outlineOffset) || 0) + (Number.parseFloat(outlineWidth) || 0)
  const box = element.getBoundingClientRect()
  const edges = block.getBoundingClientRect()
  const covered =
    Math.max(edges.left, ...sticky.map((other) => other.getBoundingClientRect().right)) - (box.left - ring)
  const beyond = box.right + ring - edges.right

  // Whole pixels, because a browser may round the scroll position.
  if (covered > 0) {
    block.scrollLeft -= Math.ceil(covered)
  } else if (beyond > 0) {
    // As far as the end of the element needs, and never so far that its start goes under.
    block.scrollLeft += Math.min(Math.ceil(beyond), Math.floor(-covered))
  }
}

/**
 * Reads a size of the block without the rules for columns that stay (data-table.css), which
 * `data-measuring` switches off. `read` may change the layout for a moment, as long as it puts
 * it back. Nothing is painted in between, and the `tabindex` stays, so the block keeps the
 * focus. It also gets back the place it was scrolled to.
 */
const measure = <Value,>(block: HTMLElement, read: () => Value) => {
  const root = block.ownerDocument.documentElement
  const { overflowAnchor } = root.style
  const { scrollLeft } = block

  // Without the rules more names wrap, so the table is taller for a moment. WebKit would follow
  // a row that moves down and leave the page there, so the page keeps no anchor meanwhile.
  root.style.overflowAnchor = 'none'
  block.setAttribute('data-measuring', '')
  const value = read()
  block.removeAttribute('data-measuring')
  block.scrollLeft = scrollLeft
  // Lays the page out as it was, before it may keep an anchor again.
  block.getBoundingClientRect()
  root.style.overflowAnchor = overflowAnchor

  return value
}

/**
 * Whether the table fits in the block. The rules for columns that stay hold only while the
 * block can take the focus, and they make a name column wider than it needs. So a table with
 * those columns that does not fit is measured again without the rules: a table that fits then
 * does not scroll.
 */
const tableFits = (block: HTMLElement) => {
  const fits = block.scrollWidth <= block.clientWidth

  if (fits || block.querySelector(':scope > .hf-data-table-sticky') === null) {
    return fits
  }

  return measure(block, () => block.scrollWidth <= block.clientWidth)
}

// The room of a table in a card on an A4 sheet, portrait, with margins of 1,27 cm, in pixels.
const paperRoom = 564
// The size of text on paper as a share of the size on screen, as print.css sets it.
export const paperTextShare = 0.875
// This measures on the screen, where text is larger than on paper. So the room a table gets
// here is larger by as much: a table that fits in it fits on the sheet.
const measuringRoom = Math.floor(paperRoom / paperTextShare)
// A table on paper is never smaller than this share of its size there.
const leastPaperZoom = 0.8

/**
 * How much smaller the table has to be on paper, in `--hf-table-paper-zoom` on the block, which
 * only the rules for paper use (data-table.css). Text on paper is already smaller than on
 * screen (`paperTextShare`), and only what is then still too wide shrinks further. The block
 * gets the room of the paper, counted in the text of the screen, for a moment, so the table
 * folds and wraps as it does there, and the columns behind a button (`DataTable.More`) and of
 * the groups that are not chosen (`groups` of a `DataTable`) show, because paper has them all.
 * A table that then fits keeps its size. One that is still wider
 * than that room shrinks to it, but not below `leastPaperZoom`. The names of a ranking with
 * columns that stay, a table with places, keep the least width they have on a phone: it is
 * measured with that width, and `data-paper` gives the names that width on paper. CSS can't
 * tell a table that fits from one that is too wide.
 */
const fitToPaper = (block: HTMLElement) => {
  const table = block.querySelector<HTMLElement>(':scope > table')

  if (table === null) {
    return
  }

  // The rules that hide columns behind a button go by the width of the block of that button,
  // which stays as it is on screen. So it opens for the moment of measuring.
  const more = block.closest('.hf-data-table-more')

  // The same goes for the groups of columns of a table, which show one group at a time.
  const groups = block.closest('.hf-data-table-groups')

  const width = measure(block, () => {
    const { inlineSize } = block.style
    const closed = more?.hasAttribute('data-open') === false

    if (closed) {
      more.setAttribute('data-open', '')
    }

    groups?.setAttribute('data-all', '')

    // Gives the names their least width of paper, while `tableFits` never does.
    block.setAttribute('data-measuring', 'paper')
    block.style.inlineSize = `${measuringRoom}px`
    const { offsetWidth } = table
    block.style.inlineSize = inlineSize

    if (closed) {
      more.removeAttribute('data-open')
    }

    groups?.removeAttribute('data-all')

    return offsetWidth
  })

  block.toggleAttribute('data-paper', table.classList.contains('hf-data-table-sticky-place'))

  if (width <= measuringRoom) {
    block.style.removeProperty('--hf-table-paper-zoom')
    return
  }

  // Rounded down, so the table is never a fraction of a pixel too wide.
  const zoom = Math.max(leastPaperZoom, Math.floor((measuringRoom / width) * 100) / 100)

  block.style.setProperty('--hf-table-paper-zoom', String(zoom))
}

/**
 * The block round a table that scrolls sideways when the table is wider than its room, so the
 * table never makes the page scroll. A keyboard reaches the block, which has the name of the
 * table, and scrolls it with the arrow keys. It takes the focus only while there is something
 * to scroll. Without JavaScript the browser can't tell, so the block can always take it. A
 * link or button that takes the focus of the keyboard never stays under the cells that don't
 * scroll (see `showWholeInBlock`). On paper the block does not scroll, and a table that
 * is too wide for the sheet is smaller (see `fitToPaper`). That takes JavaScript.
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

  // Only the browser knows that the reader prints, and the width of the table.
  useEffect(() => {
    const block = ref.current

    if (block === null) {
      return undefined
    }

    const beforePrint = () => fitToPaper(block)

    window.addEventListener('beforeprint', beforePrint)

    return () => window.removeEventListener('beforeprint', beforePrint)
  }, [])

  return (
    <div
      className={`${className} hf-table-scroll`}
      onFocus={(event) => showWholeInBlock(event.currentTarget, event.target)}
      ref={ref}
      {...(fits ? {} : { 'aria-label': label, role: 'group', tabIndex: 0 })}
    >
      {children}
    </div>
  )
}
