import type { Page } from '@playwright/test'

/**
 * Goes through the open page with Tab and returns one line per link or button that the
 * keyboard can't reach, or that shows no focus ring when it gets there (WCAG 2.1.1 and 2.4.7).
 * axe sees neither. A ring is an outline with a width and a colour on the element itself, as
 * the design system draws it; `outline: none` without one is a problem.
 *
 * It opens every details, so the links that are folded away count too. The link to the top of
 * the page is not asked for: it is there only once the page has scrolled, and top-link.spec.ts
 * checks it. Ask for reduced motion before the page loads, so a scroll to the focus is instant.
 */
export async function checkFocus(page: Page) {
  // Tab is pressed once for each thing that can take the focus, without looking in between,
  // which keeps a long page fast. The browser keeps what it saw.
  const presses = await page.evaluate(() => {
    for (const details of document.querySelectorAll('details')) {
      details.open = true
    }

    const visible = (element: Element) => element.checkVisibility({ visibilityProperty: true })
    const targets = [...document.querySelectorAll('a[href], button, summary')].filter(
      (element) =>
        visible(element) && !element.matches(':disabled, [tabindex="-1"]') && element.closest('[inert]') === null,
    )
    const ringless = new Set<Element>()
    const reached = new Set<Element>()

    document.addEventListener('focusin', ({ target }) => {
      const element = target as Element
      const { outlineColor, outlineStyle, outlineWidth } = getComputedStyle(element)
      reached.add(element)

      // A colour that is fully transparent ends in "/ 0)" or ", 0)".
      if (outlineStyle === 'none' || parseFloat(outlineWidth) === 0 || /[,/] ?0\)$/.test(outlineColor)) {
        ringless.add(element)
      }
    })
    Object.assign(window, { focusCheck: { reached, ringless, targets } })

    return document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]').length
  })

  // A few more than that, for what the browser adds, such as a box that scrolls.
  for (let press = 0; press < presses + 5; press++) {
    await page.keyboard.press('Tab')
  }

  return page.evaluate(() => {
    const { reached, ringless, targets } = (
      window as unknown as { focusCheck: { reached: Set<Element>; ringless: Set<Element>; targets: Element[] } }
    ).focusCheck
    const describe = (element: Element) =>
      `${element.outerHTML.slice(0, element.outerHTML.indexOf('>') + 1)} "${(element.textContent ?? '').trim().slice(0, 40)}"`

    return targets.flatMap((target) => {
      if (!reached.has(target)) {
        return [`keyboard-reach (Tab never gets to it): ${describe(target)}`]
      }

      return ringless.has(target) ? [`focus-visible (no focus ring): ${describe(target)}`] : []
    })
  })
}
