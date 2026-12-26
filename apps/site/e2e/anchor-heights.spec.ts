import { expect, type Page, test } from '@playwright/test'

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

test('a link to a card below the table of all players ends up with its heading in view', async ({ page }) => {
  // The script arrives after the jump, as on a phone with a slow connection.
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script') {
      await new Promise((done) => setTimeout(done, 1000))
    }

    await route.continue()
  })
  await page.goto('/spelers/speeltijd#minuten')
  await hydrated(page)

  // Under the bar "Op deze pagina", which sticks to the top.
  const bar = await page.locator('.hf-page-shortcuts').evaluate((element) => element.getBoundingClientRect().bottom)

  await expect.poll(() => top(page, 'minuten')).toBeGreaterThanOrEqual(bar)
  // And not below the window, as when the jump does not happen at all.
  await expect(page.locator('#minuten')).toBeInViewport({ ratio: 1 })
})
