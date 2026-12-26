import { expect, type Page, test } from '@playwright/test'

import { holdScripts } from './held-scripts'
import { hydrated } from './hydrated'

// A link to a card jumps before the script has run, so the page above the card may not get
// shorter after it (#2627). The server sends columns behind "Toon meer" and the button of the
// season picker, and CSS takes them away from the first paint where script is on. Only a
// browser sees that: jsdom has no layout.
test.use({ viewport: { height: 700, width: 390 } })

/** The heights of the blocks with columns behind a button, from the top of the page. */
const tableHeights = (page: Page) =>
  page
    .locator('.hf-data-table-more')
    .evaluateAll((blocks) => blocks.map((block) => block.getBoundingClientRect().height))

const top = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((heading) => heading.getBoundingClientRect().top)

for (const path of ['/spelers/speeltijd', '/wedstrijden/historie', '/tegenstanders']) {
  test(`the tables with "Toon meer" on ${path} have their height before the script runs`, async ({ page }) => {
    // Script is on for the CSS, but its files never arrive.
    await page.route('**/*', (route) =>
      route.request().resourceType() === 'script' ? route.abort() : route.continue(),
    )
    await page.goto(path)
    const before = await tableHeights(page)

    expect(before.length).toBeGreaterThan(0)
    // The button has its place but can't be seen, reached with Tab or heard.
    await expect(page.getByRole('button', { name: /^Toon meer/ })).toHaveCount(0)

    await page.unroute('**/*')
    await page.reload()
    await expect(page.locator('.hf-data-table-more[data-ready]').first()).toBeAttached()

    expect(await tableHeights(page)).toEqual(before)
  })
}

// On Speeltijd the season picker stands above the card, on Historie a table with "Toon meer"
// that is hundreds of pixels higher with all its columns.
for (const [path, id] of [
  ['/spelers/speeltijd', 'minuten'],
  ['/wedstrijden/historie', 'eredivisie-sinds-1990-91'],
] as const) {
  test(`a link to ${path}#${id} ends up with its heading in view`, async ({ page }) => {
    // Safari, as on an iPhone, keeps the scroll position when the page gets shorter. Chromium
    // would move it along (scroll anchoring) and hide the fault.
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style')
        style.textContent = '* { overflow-anchor: none !important }'
        document.head.append(style)
      })
    })
    // The script arrives after the jump, as on a phone with a slow connection.
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() === 'script') {
        await new Promise((done) => setTimeout(done, 1000))
      }

      await route.continue()
    })
    await page.goto(`${path}#${id}`)
    await hydrated(page)
    // Historie has no season picker, so also wait until the tables have run.
    await expect(page.locator('.hf-data-table-more[data-ready]').first()).toBeAttached()

    // Under the bar "Op deze pagina", which sticks to the top.
    const bar = await page.locator('.hf-page-shortcuts').evaluate((element) => element.getBoundingClientRect().bottom)

    await expect.poll(() => top(page, id)).toBeGreaterThanOrEqual(bar)
    // And not below the window, as when the jump does not happen at all.
    await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 })
  })
}

// Alle spelers shows one group of columns at a time on a phone, with buttons above the table.
// Their room is there before the script runs (#2658).
for (const width of [320, 390]) {
  test(`the table of all players stays in its place when the script runs, at ${width} pixels`, async ({ page }) => {
    const place = () =>
      page.locator('.hf-data-table-groups table').evaluate((table) => ({
        columns: [...table.querySelectorAll('thead th')]
          .filter((header) => header.getClientRects().length > 0)
          .map((header) => header.textContent),
        top: table.getBoundingClientRect().top,
      }))

    await page.setViewportSize({ height: 700, width })
    const release = await holdScripts(page)
    await page.goto('/spelers/speeltijd/alle-spelers', { waitUntil: 'commit' })
    await expect(page.locator('.hf-data-table-groups table')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    const before = await place()

    // The buttons have their place but can't be seen, reached with Tab or heard.
    await expect(page.getByRole('group', { name: 'Kolommen' })).toHaveCount(0)
    await expect(page.locator('.hf-data-table-group-buttons')).toBeHidden()
    release()
    await expect(page.locator('.hf-data-table-groups[data-ready]')).toBeAttached()
    await expect(page.getByRole('group', { name: 'Kolommen' })).toBeVisible()

    expect(await place()).toEqual(before)
  })
}

test.describe('the table of all players without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('has every column and no room for buttons', async ({ page }) => {
    await page.goto('/spelers/speeltijd/alle-spelers')

    await expect(page.locator('.hf-data-table-group-buttons')).toBeHidden()
    await expect(page.locator('.hf-data-table-groups th.hf-group-hidden').first()).toBeVisible()
  })
})
