import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { holdScripts } from './held-scripts'

// Every link loads a new page, and the HTML of the server shows a bar at its start. Only a
// browser can show that a bar is where it was left when the page is first drawn: a script in
// the HTML puts it there, before the scripts of the site run. The bar of Wedstrijden is the
// longest one of the public site.
const narrow = { height: 640, width: 330 }

const bar = (page: Page) => page.getByRole('navigation', { name: 'Hoofdmenu' }).locator('.hf-page-shortcuts-row')
const barRow = (page: Page) => page.locator('.hf-navigation-bar .hf-page-shortcuts-row:visible')
const position = (page: Page) => barRow(page).evaluate((row) => Math.round(row.scrollLeft))

test.describe('the bar with the sub-pages', () => {
  test.use({ viewport: narrow })

  test('is where it was left when the next page is first drawn', async ({ page }) => {
    await page.goto('/wedstrijden/beker')
    await barRow(page).evaluate((row) => row.scrollTo({ left: row.scrollWidth }))
    const left = await position(page)

    expect(left).toBeGreaterThan(0)
    await expect.poll(() => page.evaluate(() => Object.values(sessionStorage))).toContain(String(left))

    const release = await holdScripts(page)

    await barRow(page).getByRole('link', { name: 'Zoeken' }).click()
    await expect(page).toHaveURL(/\/wedstrijden\/zoeken$/)
    await expect(barRow(page)).toBeVisible()
    expect(await position(page)).toBe(left)

    release()
    await page.waitForLoadState('load')
    await expect(bar(page).locator('script')).toHaveCount(0)
    expect(await position(page)).toBe(left)
  })

  test('shows the current link whole when nothing is kept', async ({ page }) => {
    await page.goto('/wedstrijden/zoeken')

    await expect(barRow(page).getByRole('link', { name: 'Zoeken' })).toBeInViewport({ ratio: 1 })
    expect(await position(page)).toBeGreaterThan(0)
  })
})
