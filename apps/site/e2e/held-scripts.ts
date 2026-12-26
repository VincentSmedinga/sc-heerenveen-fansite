import type { Page } from '@playwright/test'

/**
 * Holds back the script files of Next from now on, as on a slow connection: the page is shown
 * and script is on, but nothing of the site runs yet. `/theme.js` still comes, as it blocks
 * the first paint. The function that it gives lets the others through.
 */
export async function holdScripts(page: Page) {
  let release = () => {}
  const released = new Promise<void>((done) => {
    release = done
  })

  await page.route('**/_next/**/*.js', async (route) => {
    await released
    await route.continue()
  })

  return release
}
