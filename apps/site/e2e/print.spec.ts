import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { hydrated } from './hydrated'
import { reportPath } from './matches'

// The rules for paper only work in a browser that applies them: jsdom has no print medium and
// no cascade layers, and axe checks the screen. So this check reads the styles with print as
// the medium. It measures no sizes, and it can't see what Firefox makes of a sheet.
const key = 'fansite-theme'

// The boxes that hold the blocks of a page. In a grid or a flex box Firefox moves what does not
// fit on a sheet to the next one as a whole, so on paper they are blocks.
const containers = [
  '.hf-page',
  '.hf-page-body',
  '.hf-page-main',
  '.hf-page-section',
  '.hf-card-group',
  '.hf-card-columns-split',
  '.hf-card-columns:not(.hf-card-columns-compact) > .hf-card-columns-grid',
].join(', ')

const displays = (page: Page) =>
  page.locator(containers).evaluateAll((elements) => elements.map((element) => getComputedStyle(element).display))

/** The homepage and a match with a report: charts, the pitch and cards in columns. */
const paths = async () => ['/', await reportPath()]

test.describe('a printed page', () => {
  test('keeps its colours, without the reader ticking the backgrounds', async ({ page }) => {
    await page.emulateMedia({ media: 'print' })

    for (const path of await paths()) {
      await page.goto(path)

      await expect(page.locator('.hf-page-header')).toHaveCSS('print-color-adjust', 'exact')
    }
  })

  test('is light, also with dark chosen, and the screen keeps the choice', async ({ page }) => {
    await page.addInitScript((storageKey) => localStorage.setItem(storageKey, 'dark'), key)
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).toHaveCSS('color-scheme', 'dark')

    await page.emulateMedia({ media: 'print' })

    await expect(html).toHaveCSS('color-scheme', 'light')
    await expect(html).toHaveCSS('background-color', 'rgb(255, 255, 255)')

    await page.emulateMedia({ media: 'screen' })

    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(html).toHaveCSS('color-scheme', 'dark')
  })

  test('says where it comes from, also after a visit inside the site, and the screen does not', async ({ page }) => {
    const line = page.locator('.hf-page-footer > .hf-print-only')
    await page.goto('/wedstrijden')
    // Before React is there the click would load a whole page, and nothing would fill the line.
    await hydrated(page)
    await expect(line).toBeHidden()

    await page.getByRole('navigation', { name: 'Hoofdmenu' }).getByRole('link', { name: 'Spelers' }).first().click()
    await expect(page).toHaveURL(/\/spelers$/)

    await page.emulateMedia({ media: 'print' })
    await expect(line).toBeVisible()
    // Emulating paper does not start to print, so the event is sent by hand.
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))

    await expect(line).toHaveText(`sc Heerenveen Fansite – ${page.url()}`)
  })

  test('has its blocks under each other, not in a grid or a flex box', async ({ page }) => {
    await page.setViewportSize({ height: 900, width: 1280 })

    for (const path of await paths()) {
      await page.goto(path)
      // On a wide screen some of them are a grid or a flex box, so there is something to undo.
      expect(await displays(page), path).toEqual(expect.arrayContaining([expect.stringMatching(/grid|flex/)]))

      await page.emulateMedia({ media: 'print' })
      expect([...new Set(await displays(page))], path).toEqual(['block'])

      await page.emulateMedia({ media: 'screen' })
    }
  })
})
