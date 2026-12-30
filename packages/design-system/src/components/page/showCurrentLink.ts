/**
 * Scrolls a row just far enough to show its marked link (`aria-current`) whole, clear of the
 * fade at the edges. A row that already shows it stays where it is. It comes to rest where the
 * row snaps to (see shortcuts.css), the start of a link, so the snapping does not move it
 * again. The row goes there smoothly, or at once for a visitor who asks for less motion. It
 * moves the row, never the page.
 */
export function showCurrentLink(row: HTMLElement) {
  const current = row.querySelector<HTMLElement>('[aria-current]')

  if (!current || row.scrollWidth <= row.clientWidth) {
    return
  }

  // The room the row keeps at both ends, for the fade and the focus ring (see shortcuts.css).
  const room = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0
  const rowBox = row.getBoundingClientRect()
  // The position of the row that puts the start of an element after the fade at the start.
  const startOf = (element: Element) => row.scrollLeft + element.getBoundingClientRect().left - rowBox.left - room
  // The furthest and the nearest position that show the whole link.
  const furthest = startOf(current)
  const nearest = row.scrollLeft + current.getBoundingClientRect().right - rowBox.right + room
  let target: number

  if (row.scrollLeft > furthest) {
    target = furthest
  } else if (row.scrollLeft < nearest) {
    const snaps = Array.from(row.querySelectorAll('a, button'), startOf)

    target = Math.min(furthest, ...snaps.filter((snap) => snap >= nearest))
  } else {
    return
  }

  target = Math.max(0, Math.min(target, row.scrollWidth - row.clientWidth))

  // The first link is not clear of the fade at the start, and there is no fade there.
  if (Math.abs(target - row.scrollLeft) < 1) {
    return
  }

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  row.scrollTo({ behavior: still ? 'instant' : 'smooth', left: target })
}
