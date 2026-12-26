import { expect, type Page } from '@playwright/test'

/**
 * Waits until React has hydrated a page with the season picker, such as /wedstrijden. `goto`
 * returns at the load event, which can come before that, and until then the page does not work:
 * a choice in the picker sends nothing, and the script has yet to add what it adds. A test that
 * clicks, types or measures before then meets a page that is not finished. CSS hides the button
 * Toon from the first paint (#2627), so this waits for what only the script sets: the
 * attribute `hidden` on that button. On a page without a picker it does not wait.
 */
export const hydrated = (page: Page) =>
  expect(page.locator('.hf-season-picker-row > button:not([hidden])')).toHaveCount(0)
