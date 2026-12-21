import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react'

/**
 * Puts the thumb under the chosen option, and scrolls the chosen option into view. The options
 * stay on one row that scrolls sideways inside the group when they do not fit (the stylesheet
 * says how); the thumb is placed inside the group, so it scrolls along.
 *
 * The options are as wide as their text, so the thumb cannot be placed from a count and an
 * index: the group measures the chosen option and gives the thumb its place and size as four
 * custom properties, `--hf-segmented-x`, `--hf-segmented-y`, `--hf-segmented-width` and
 * `--hf-segmented-height`, and marks itself with `data-placed`. The stylesheet slides the thumb
 * with a transition, which the motion tokens make instant with reduced motion. Without script,
 * and on a page that was rendered on the server, the chosen option draws the thumb itself, in
 * the same place, so nothing is wrong before the script runs. A value that is none of the
 * options leaves the thumb out.
 *
 * A new choice slides. A new width of the place, as after turning a phone, makes the thumb jump
 * (`data-jump`): on its way from the old place it would stick out and make the page scroll.
 *
 * On the first run and after each new choice the group scrolls the chosen option to the middle,
 * so the options on both sides are cut off at the edge, which shows that there is more; one
 * that is wider than the group starts at the edge. The first time it jumps there; later
 * it follows the scroll behaviour of the stylesheet, which is instant with reduced motion. A
 * resize only places the thumb again and leaves the scroll alone.
 */
export const useSegmentedThumb = (group: RefObject<HTMLDivElement | null>, value: string) => {
  const scrolled = useRef(false)

  useLayoutEffect(() => {
    const element = group.current

    if (!element) {
      return
    }

    let width: number | undefined

    const place = () => {
      const next = element.parentElement?.clientWidth

      element.toggleAttribute('data-jump', width !== undefined && width !== next)
      width = next

      const chosen = element.querySelector<HTMLElement>(':scope > [aria-current], :scope > [aria-pressed="true"]')

      if (!chosen) {
        element.removeAttribute('data-placed')

        return
      }

      element.style.setProperty('--hf-segmented-x', `${chosen.offsetLeft}px`)
      element.style.setProperty('--hf-segmented-y', `${chosen.offsetTop}px`)
      element.style.setProperty('--hf-segmented-width', `${chosen.offsetWidth}px`)
      element.style.setProperty('--hf-segmented-height', `${chosen.offsetHeight}px`)
      element.setAttribute('data-placed', '')
    }

    place()

    const chosen = element.querySelector<HTMLElement>(':scope > [aria-current], :scope > [aria-pressed="true"]')

    if (chosen && element.scrollWidth > element.clientWidth) {
      // One that is wider than the group starts at the edge, so it is read from the start.
      const left =
        chosen.offsetWidth >= element.clientWidth
          ? chosen.offsetLeft
          : chosen.offsetLeft + chosen.offsetWidth / 2 - element.clientWidth / 2

      element.scrollTo({ behavior: scrolled.current ? 'auto' : 'instant', left })
    }

    scrolled.current = true

    // The options change size when the font arrives and when the text gets larger, and the
    // place changes when the window does: the thumb is placed again each time.
    if (typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(place)

    observer.observe(element)

    if (element.parentElement) {
      observer.observe(element.parentElement)
    }

    return () => {
      observer.disconnect()
    }
  }, [group, value])
}

/**
 * The text of an option. A second copy of it in bold is laid over the first, invisible and
 * without height, so the option is as wide for its regular text as for its bold text: the
 * chosen option gets heavier letters, and the group must not change its width with the choice.
 */
export const SegmentedLabel = ({ children, text }: { children: ReactNode; text: string }) => (
  <span className="hf-segmented-label" data-label={text}>
    {children}
  </span>
)
