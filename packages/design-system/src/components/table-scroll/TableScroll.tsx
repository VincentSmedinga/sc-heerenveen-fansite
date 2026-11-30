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
 * The block round a table that scrolls sideways when the table is wider than its room, so the
 * table never makes the page scroll. A keyboard reaches the block, which has the name of the
 * table, and scrolls it with the arrow keys. It takes the focus only while there is something
 * to scroll. Without JavaScript the browser can't tell, so the block can always take it.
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
    const observer = new ResizeObserver(() => setFits(block.scrollWidth <= block.clientWidth))

    observer.observe(block)

    for (const child of block.children) {
      observer.observe(child)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div
      className={`${className} hf-table-scroll`}
      ref={ref}
      {...(fits ? {} : { 'aria-label': label, role: 'group', tabIndex: 0 })}
    >
      {children}
    </div>
  )
}
