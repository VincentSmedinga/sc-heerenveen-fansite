'use client'

import { type FocusEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'

import { followPage } from './followPage'
import { restoreRowPosition, restoreRowScript, rowKey, saveRowPosition } from './rowMemory'
import { showCurrentLink } from './showCurrentLink'

const subscribeToNothing = () => () => undefined

/**
 * The row of links in a Page.Shortcuts or the bar of sub-pages of a Navigation, which scrolls
 * sideways. The links work without it; it only makes the keyboard reach them. A browser scrolls
 * a link that gets the focus into view only if it is hardly visible: a link that is half in
 * view, or under the fade at the edge of the row, stays where it is, with a focus ring that is
 * cut off or faded. So when the link with the focus is not clear of the fade, the row scrolls
 * to put its start at the start of the row, after the fade. That is where the row snaps to as
 * well (see shortcuts.css), so the snapping does not scroll it back. It only does so for the
 * keyboard: a link that is pressed with a finger or a mouse gets the focus too, and a row that
 * scrolls then would move the link from under the finger before the press ends, so the click is
 * lost.
 *
 * In a Page.Shortcuts it also makes the bar follow the page: the link to the heading that came
 * past last is marked as the current place and scrolled to the start of the row (see
 * followPage.ts). The links come from the server as they are, so the mark is an attribute that
 * the row sets on them.
 *
 * In the bars of a Navigation (`follow` is false) the current page is marked by the server, and
 * `memory` names the bar. The row keeps how far it is scrolled and is put back there before
 * the page is drawn (see rowMemory.ts). When the marked link is then not shown whole, the row
 * scrolls just far enough to show it (see showCurrentLink.ts), and does so again when
 * `current`, the address of that link, changes, as on a click on a link inside the site, and
 * when the browser brings the page back as it was, after going back.
 */
export const ShortcutsRow = ({
  children,
  current: address,
  follow = true,
  memory,
}: {
  children: ReactNode
  current?: null | string
  follow?: boolean
  memory?: string
}) => {
  const rowRef = useRef<HTMLDivElement>(null)
  const key = memory === undefined ? undefined : rowKey(memory)
  // False on the server and while hydrating, so only the HTML of the server has the script:
  // React does not run a script that it renders in the browser, and warns about it.
  const scripted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )

  useEffect(() => (follow && rowRef.current !== null ? followPage(rowRef.current) : undefined), [follow])

  // Before the first paint, for a row that the script of the server did not put back.
  useLayoutEffect(() => {
    if (key !== undefined && rowRef.current !== null) {
      restoreRowPosition(rowRef.current, key)
    }
  }, [key])

  useEffect(() => {
    const row = rowRef.current

    if (follow || row === null) {
      return undefined
    }

    showCurrentLink(row)

    // Going back can bring the page back as it was, with the row where it was then.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        if (key !== undefined) {
          restoreRowPosition(row, key)
        }

        showCurrentLink(row)
      }
    }

    window.addEventListener('pageshow', onPageShow)

    return () => window.removeEventListener('pageshow', onPageShow)
  }, [address, follow, key])

  const reveal = (event: FocusEvent<HTMLDivElement>) => {
    const row = event.currentTarget
    const link = event.target as HTMLElement

    // A wrapped row does not scroll, and a press does not need the row to move.
    if (row.scrollWidth <= row.clientWidth || !link.matches(':focus-visible')) {
      return
    }

    // The room the row keeps at both ends, for the fade and the focus ring (see shortcuts.css).
    const room = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0
    const rowBox = row.getBoundingClientRect()
    const linkBox = link.getBoundingClientRect()

    if (linkBox.left < rowBox.left + room || linkBox.right > rowBox.right - room) {
      link.scrollIntoView({ block: 'nearest', inline: 'start' })
    }
  }

  return (
    <div
      className="hf-page-shortcuts-row"
      data-memory={key}
      onFocus={reveal}
      onScroll={key === undefined ? undefined : (event) => saveRowPosition(event.currentTarget, key)}
      ref={rowRef}
    >
      {children}
      {key !== undefined && !scripted && <script>{restoreRowScript}</script>}
    </div>
  )
}
