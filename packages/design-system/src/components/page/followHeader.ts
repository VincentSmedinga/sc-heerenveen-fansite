/**
 * The script of the Page.Header, for what CSS can't do on its own (see page.css). It measures
 * how far the row that stays reaches down the window, so the bars under it start there,
 * also when the wordmark makes the row higher than the buttons. It lets the row go where it
 * would cover more than a fifth of the window. And in a browser without scroll-driven
 * animations it says how far the shield and the wordmark have shrunk.
 */

/** The scrolling over which the shield and wordmark shrink, and with less motion the step. */
const shrinkDistance = 80
const stepDistance = 16

/** The attribute of a header that would cover too much of the window to stay (see page.css). */
const released = 'data-hf-row-released'
/** The largest part of the height of the window the row that stays may cover. */
const largestPart = 1 / 5

/** How far the shield has shrunk, from 0 to 1, at this scroll position. */
export const shrinkAt = (scrolled: number, lessMotion: boolean) =>
  lessMotion ? Number(scrolled >= stepDistance) : Math.min(1, Math.max(0, scrolled / shrinkDistance))

const hasScrollAnimations = (win: typeof globalThis & Window) =>
  win.CSS?.supports('(animation-timeline: scroll()) and (animation-range: 1px 2px)') ?? false

/** Returns how to stop. */
export function followHeader(header: HTMLElement): () => void {
  const win = header.ownerDocument.defaultView

  if (win === null) {
    return () => undefined
  }

  const root = header.ownerDocument.documentElement

  // It measures the header as the style sheet would have it stay: the attribute is off while it
  // reads, and back before anything is painted. So the answer doesn't depend on what was
  // decided before, and can't swing back and forth. The height of the window is svh, which the
  // bar of a mobile browser doesn't change, so scrolling alone doesn't change it either.
  const measure = () => {
    header.removeAttribute(released)

    const style = win.getComputedStyle(header)
    const offset = parseFloat(style.top)
    const sticks = style.position === 'sticky' && header.offsetHeight > 0 && !Number.isNaN(offset)
    // Without @property the value is the text `100svh`, which says nothing about the pixels.
    const height = style.getPropertyValue('--hf-small-viewport-height').trim()
    const windowHeight = height.endsWith('px') ? parseFloat(height) : 0
    const row = header.offsetHeight + offset
    const tooHigh = sticks && windowHeight > 0 && row > windowHeight * largestPart

    header.toggleAttribute(released, tooHigh)

    if (sticks && !tooHigh) {
      root.style.setProperty('--hf-page-header-stuck', `${row}px`)
    } else {
      root.style.removeProperty('--hf-page-header-stuck')
    }
  }

  const observer = win.ResizeObserver === undefined ? undefined : new win.ResizeObserver(measure)

  observer?.observe(header)
  // A lower or higher window can start or stop the sticking without a new size of the header.
  win.addEventListener('resize', measure)
  measure()

  const lessMotion = win.matchMedia?.('(prefers-reduced-motion: reduce)')
  const shrink = () => {
    header.style.setProperty('--hf-page-header-shrink', String(shrinkAt(win.scrollY, lessMotion?.matches === true)))
  }
  const byScript = !hasScrollAnimations(win)

  if (byScript) {
    win.addEventListener('scroll', shrink, { passive: true })
    lessMotion?.addEventListener('change', shrink)
    shrink()
  }

  return () => {
    observer?.disconnect()
    win.removeEventListener('resize', measure)
    header.removeAttribute(released)
    root.style.removeProperty('--hf-page-header-stuck')

    if (byScript) {
      win.removeEventListener('scroll', shrink)
      lessMotion?.removeEventListener('change', shrink)
      header.style.removeProperty('--hf-page-header-shrink')
    }
  }
}
