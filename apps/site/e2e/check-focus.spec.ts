import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { checkFocus } from './check-focus'

// The check must catch a mistake, or a green run says nothing. The pages below don't exist on
// the site: the test serves them itself, one page without a mistake and the same page with one.
const good = `<!doctype html>
<html lang="nl">
  <head><title>Test</title></head>
  <body>
    <a href="/">Voorpagina</a>
    <button>Verstuur</button>
    <details><summary>Meer</summary><a href="/meer">Ingeklapt</a></details>
  </body>
</html>`

async function checkServed(page: Page, html: string) {
  await page.route('**/zelftest', (route) => route.fulfill({ body: html, contentType: 'text/html' }))
  await page.goto('/zelftest')

  return checkFocus(page)
}

test('passes a page where Tab reaches every link and button', async ({ page }) => {
  expect(await checkServed(page, good)).toEqual([])
})

test('fails on a link without a focus ring', async ({ page }) => {
  const html = good.replace('<a href="/">', '<a href="/" style="outline: none">')

  expect(await checkServed(page, html)).toEqual([expect.stringMatching(/^focus-visible .*Voorpagina/)])
})

test('fails on a ring that is fully transparent', async ({ page }) => {
  const html = good.replace('<button>', '<button style="outline: 2px solid transparent">')

  expect(await checkServed(page, html)).toEqual([expect.stringMatching(/^focus-visible .*Verstuur/)])
})

test('fails on a link that Tab never gets to', async ({ page }) => {
  // A trap: the button keeps Tab, so what comes after it is out of reach.
  const html = good.replace('<button>', '<button onkeydown="event.preventDefault()">')

  expect(await checkServed(page, html)).toEqual([
    expect.stringMatching(/^keyboard-reach .*Meer/),
    expect.stringMatching(/^keyboard-reach .*Ingeklapt/),
  ])
})
