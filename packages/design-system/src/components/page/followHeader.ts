/**
 * The script of the Page.Header, for what CSS can't do on its own (see page.css). It measures
 * how far the row that stays reaches down the window, so the bars under it start there,
 * also when the wordmark makes the row higher than the buttons. And in a browser without
 * scroll-driven animations it says how far the shield and the wordmark have shrunk.
 */

/** The scrolling over which the shield and wordmark shrink, and with less motion the step. */
const shrinkDistance = 80
const stepDistance = 16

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

  const measure = () => {
    const { position, top } = win.getComputedStyle(header)
    const offset = parseFloat(top)

    if (position === 'sticky' && header.offsetHeight > 0 && !Number.isNaN(offset)) {
      root.style.setProperty('--hf-page-header-stuck', `${header.offsetHeight + offset}px`)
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
    root.style.removeProperty('--hf-page-header-stuck')

    if (byScript) {
      win.removeEventListener('scroll', shrink)
      lessMotion?.removeEventListener('change', shrink)
      header.style.removeProperty('--hf-page-header-shrink')
    }
  }
}
