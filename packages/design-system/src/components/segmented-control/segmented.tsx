import { type ReactNode, type RefObject, useLayoutEffect } from 'react'

/**
 * Puts the options under each other when they do not fit side by side, and the thumb under the
 * chosen option. The options wrap onto a second line when they do not fit, as with large text
 * on a phone; the group then marks itself with `data-stacked`, and the stylesheet puts them all
 * under each other. Each time the group or its place changes size it tries them side by side
 * again first.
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
 */
export const useSegmentedThumb = (group: RefObject<HTMLDivElement | null>, value: string) => {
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

      // Side by side first, and under each other only when an option went onto a new line.
      element.removeAttribute('data-stacked')

      const options = [...element.children].filter((option) => option instanceof HTMLElement)

      if (options.some((option) => option.offsetTop !== options[0]?.offsetTop)) {
        element.setAttribute('data-stacked', '')
      }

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

    // The options change size when the font arrives and when the text gets larger, and the
    // place changes when the window does. Options under each other make the group as wide as
    // the widest option, so a place that gets wider does not change the group: the observer
    // watches the place too, so the options go side by side again when they fit.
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
