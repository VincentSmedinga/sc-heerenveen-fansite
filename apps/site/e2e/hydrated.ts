import { expect, type Page } from '@playwright/test'

/**
 * Waits until React has hydrated the page. `goto` returns at the load event, which can come
 * before that, and until then the page does not work: a choice in the season picker sends
 * nothing, the script has yet to add what it adds, and what is only there without script goes
 * away a moment later. A test that clicks, types, measures or goes through the page with Tab
 * before then meets a page that is not finished. A static page, such as /storing.html, has no
 * script of Next and nothing to wait for.
 *
 * Two things show that the script is at work. The router of Next marks the entry in the history
 * (`__NA`) as it takes over the page, and what is only there without script leaves: the button
 * Toon of the season picker, which CSS hides from the first paint (#2627), so this waits for
 * the attribute `hidden` on it, the button Toon under the filter of the news, and the link
 * "Ververs nu" of a live match. A new control like these gets a line here. The two frames in
 * between let React draw what differs in the browser.
 */
export const hydrated = async (page: Page) => {
  // The function answers at once: a promise would count as true.
  await page.waitForFunction(
    () =>
      document.querySelector('script[src*="/_next/"]') === null ||
      (history.state as null | { __NA?: boolean })?.__NA === true,
  )
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(page.locator('.hf-season-picker-row > button:not([hidden])')).toHaveCount(0)
  await expect(
    page.locator('form:has(input[type="checkbox"]) > button[type="submit"]', { hasText: /^Toon$/ }),
  ).toHaveCount(0)
  await expect(page.locator('a', { hasText: /^Ververs nu$/ })).toHaveCount(0)
}
