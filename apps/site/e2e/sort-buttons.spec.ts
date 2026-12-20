import { expect, type Locator, type Page, test } from '@playwright/test'

import { textSpacing } from './check-page'

// The header of a column that sorts is a button, and a button that has the focus is seen whole,
// ring and all, inside the block of the table (#2069, after #2051). The fault showed only with
// real text sizes and real column widths: a button wider than its column stood partly outside
// the block, with the text of the browser at 200% and with the text spacing of WCAG 1.4.12.
// Only a browser measures that. The two pages are the two where it was measured: the referees,
// and every season with the columns that stay (`stickyColumns`).

const pages = [
  { name: 'the referees', path: '/wedstrijden/rondom/scheidsrechters/nederland' },
  { name: 'every season', path: '/wedstrijden/historie/seizoenen' },
]

const modes = [
  { name: 'normal text', prepare: async () => {} },
  {
    name: 'text at 200%',
    // The browser's own text size, as a visitor sets it, so limits in rem and em move along.
    // The session stays open, because the size goes back when it closes.
    prepare: async (page: Page) => {
      const session = await page.context().newCDPSession(page)

      await session.send('Page.setFontSizes', { fontSizes: { fixed: 26, standard: 32 } })
    },
  },
  {
    name: 'the text spacing of 1.4.12',
    prepare: async (page: Page) => {
      await page.addStyleTag({ content: textSpacing })
    },
  },
]

/** How far the button with the focus, ring included, sticks out of the block of its table. */
function protrusion(page: Page) {
  return page.evaluate(() => {
    const button = document.activeElement

    if (!(button instanceof HTMLElement) || !button.matches('.hf-data-table-sort')) {
      return { end: 0, name: 'no sort button has the focus', start: 0 }
    }

    const block = button.closest('.hf-table-scroll')!.getBoundingClientRect()
    const box = button.getBoundingClientRect()
    const style = getComputedStyle(button)
    const ring = Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset)

    return {
      end: box.right + ring - block.right,
      name: button.textContent.trim(),
      start: block.left - (box.left - ring),
    }
  })
}

// The ones that show: a column behind "Toon meer" has a button that Tab does not reach.
const buttons = (page: Page): Locator => page.locator('.hf-data-table-sort:visible')

for (const { name: pageName, path } of pages) {
  for (const width of [320, 390]) {
    for (const { name: modeName, prepare } of modes) {
      test(`keeps every sort button of ${pageName} in its table, ${width} pixels, ${modeName}`, async ({ page }) => {
        await page.setViewportSize({ height: 800, width })
        await page.goto(path)
        await prepare(page)

        // The buttons exist once the page has hydrated: without script a column does not sort.
        await expect(buttons(page).first()).toBeVisible()

        const count = await buttons(page).count()
        const names = await buttons(page).allTextContents()

        expect(count).toBeGreaterThan(2)

        // The keyboard: the first button by script, the others with Tab, as a visitor goes.
        await page.keyboard.press('Shift')
        await buttons(page).first().focus()

        const sticking: string[] = []

        for (let index = 0; index < count; index += 1) {
          // Retries while the block scrolls the button into view.
          await expect
            .poll(async () => {
              const { end, name, start } = await protrusion(page)

              return name === names[index]!.trim() && start <= 0.5 && end <= 0.5
            })
            .toBe(true)
            .catch(async () => {
              const { end, name, start } = await protrusion(page)

              sticking.push(`${name}: ${Math.max(start, end).toFixed(1)} pixels outside`)
            })

          if (index < count - 1) {
            await page.keyboard.press('Tab')
          }
        }

        expect(sticking).toEqual([])
      })
    }
  }
}
