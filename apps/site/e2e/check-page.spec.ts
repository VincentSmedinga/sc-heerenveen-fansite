import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { checkPage } from './check-page'

// The check must catch a mistake, or a green run says nothing. The pages below don't exist on
// the site: the test serves them itself, one page without a mistake and the same page with one.
const good = `<!doctype html>
<html lang="nl">
  <head><title>Test</title></head>
  <body>
    <main>
      <h1>Kop</h1>
      <a href="/">Naar de voorpagina</a>
    </main>
  </body>
</html>`

const mistakes = [
  { html: good.replace('>Naar de voorpagina<', '><'), name: 'a link without a name', rule: 'link-name' },
  { html: good.replace('</main>', '<h1>Nog een kop</h1></main>'), name: 'two h1', rule: 'one-h1' },
  { html: good.replace('lang="nl"', 'lang="en"'), name: 'lang="en"', rule: 'html-lang-nl' },
  { html: good.replace('<title>Test</title>', ''), name: 'a page without a title', rule: 'document-title' },
  {
    // A button of 10 pixels with another one right against it.
    html: good.replace(
      '</main>',
      '<div style="display: flex; margin-top: 40px"><button style="width: 10px; height: 10px; padding: 0" aria-label="Klein"></button><button style="width: 100px; height: 40px">Groot</button></div></main>',
    ),
    name: 'a target that is too small',
    rule: 'target-size',
  },
  {
    // A request to another domain, such as a font or a script. It can't be answered here, so
    // the test answers it itself.
    html: good.replace('</main>', '<img src="https://derde-partij.test/pixel.gif" alt=""></main>'),
    name: 'a request to another domain',
    rule: 'no-third-party-requests',
  },
  {
    // The same, but only on a narrow screen, where the picture changes.
    html: good.replace(
      '</main>',
      '<picture><source media="(max-width: 400px)" srcset="https://derde-partij.test/smal.gif"><img src="/favicon.ico" alt=""></picture></main>',
    ),
    name: 'a request to another domain that only a narrow screen makes',
    rule: 'no-third-party-requests',
  },
]

/** The good page with something above the heading, and a style for it. */
const withBlock = (block: string, style = '') =>
  good.replace('<title>Test</title>', `<title>Test</title><style>${style}</style>`).replace('<h1>', `${block}<h1>`)

// A block of 192 pixels with text of 16 pixels, and of 384 with text of 32 pixels.
const wideWithLargeText = withBlock('<div style="width: 12rem">Breed</div>')

// Only the browser setting moves the limit of a media query: at 16 pixels, 15rem is 240 pixels
// and the window is wider; at 32 pixels it is 480 pixels and the block is made too wide.
const wideBelowRemLimit = withBlock(
  '<div class="breed">Breed</div>',
  '@media (max-width: 15rem) { .breed { width: 400px } }',
)

// A line of 60 letters of 16 pixels, which fits, and no longer fits with 0.12em between them.
const wideWithTextSpacing = withBlock(`<div style="font-size: 16px; white-space: nowrap">${'i'.repeat(60)}</div>`)

const sideways = [
  {
    html: withBlock('<div style="width: 400px">Breed</div>'),
    name: 'sideways scrolling at 320 px',
    rules: ['no-horizontal-scroll', 'no-horizontal-scroll-text-200', 'no-horizontal-scroll-text-spacing'],
  },
  {
    html: wideWithLargeText,
    name: 'sideways scrolling with text at 200% only',
    rules: ['no-horizontal-scroll-text-200'],
  },
  {
    html: wideBelowRemLimit,
    name: 'sideways scrolling below a limit in rem, with text at 200% only',
    rules: ['no-horizontal-scroll-text-200'],
  },
  {
    html: wideWithTextSpacing,
    name: 'sideways scrolling with the text spacing of WCAG 1.4.12 only',
    rules: ['no-horizontal-scroll-text-spacing'],
  },
]

/** Opens a page with this HTML on the address of the site, and checks it. */
async function checkServed(page: Page, html: string, path = '/zelftest') {
  await page.route('**/zelftest', (route) => route.fulfill({ body: html, contentType: 'text/html' }))
  // Another domain doesn't answer: the browser has still made the request.
  await page.route('https://derde-partij.test/**', (route) => route.abort())
  await page.goto(path)

  return checkPage(page)
}

test('passes a page without a mistake', async ({ page }) => {
  expect(await checkServed(page, good)).toEqual([])
})

test('waits for a title that comes a moment later', async ({ page }) => {
  // What the site does after a form that redirects: the page is there, and the title follows.
  const late = good
    .replace('<title>Test</title>', '')
    .replace('</body>', '<script>setTimeout(() => (document.title = "Later"), 300)</script></body>')

  expect(await checkServed(page, late)).toEqual([])
})

for (const { html, name, rule } of mistakes) {
  test(`fails on ${name}`, async ({ page }) => {
    // Exactly the one problem: the rest of the page is fine.
    expect(await checkServed(page, html)).toEqual([expect.stringMatching(`^${rule} `)])
  })
}

for (const { html, name, rules } of sideways) {
  test(`fails on ${name}`, async ({ page }) => {
    // The line names the page, the setting and the pixels.
    expect(await checkServed(page, html)).toEqual(
      rules.map((rule) => expect.stringMatching(`^${rule} \\(/zelftest at 320 px wide.* it is \\d+ px too wide\\)$`)),
    )
  })
}

test('measures where the page ends up, not a transition on the way there', async ({ page }) => {
  // Wide in the window of the test, and then 10 seconds on the way to narrow.
  const sliding = withBlock(
    '<div class="sliding">Breed</div>',
    '.sliding { transition: width 10s; width: 400px } @media (max-width: 320px) { .sliding { width: 100px } }',
  )

  expect(await checkServed(page, sliding)).toEqual([])
})

test('does not count a target under a bar that sticks', async ({ page }) => {
  // The page is scrolled so far that half of the button lies under the bar.
  const scrolled = withBlock(
    `<div class="bar"><a href="/">Voorpagina</a></div><div style="height: 600px"></div>
      <button style="height: 30px">Verstuur</button><div style="height: 2000px"></div>
      <script>addEventListener('load', () => scrollTo(0, document.querySelector('button').offsetTop - 25))</script>`,
    '.bar { background: white; height: 40px; position: sticky; top: 0 } .bar a { display: block; height: 40px }',
  )

  expect(await checkServed(page, scrolled)).toEqual([])
})

test('leaves large text and text spacing out for the admin', async ({ page }) => {
  expect(await checkServed(page, wideWithLargeText, '/beheer/zelftest')).toEqual([])
})

test('puts the text size and the text spacing back', async ({ page }) => {
  await checkServed(page, good)

  expect(
    await page.locator('h1').evaluate((heading) => {
      const { fontSize, letterSpacing } = getComputedStyle(heading)

      return { fontSize, letterSpacing }
    }),
  ).toEqual({ fontSize: '32px', letterSpacing: 'normal' })
})
