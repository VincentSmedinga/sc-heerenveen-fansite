import type { Page, Request } from '@playwright/test'

import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'

// WCAG 2.0, 2.1 and 2.2 at levels A and AA, and the best practices of axe. axe has no separate
// tag for the level A criteria of 2.2. No rule is switched off: a violation fails the check.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

// The text spacing of WCAG 1.4.12, which a reader can set and the page must take.
export const textSpacing = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-block-end: 2em !important; }
`

/**
 * Checks the page that is open with axe, and for what axe doesn't see or sees only half:
 * exactly one h1, lang="nl" on the html element, nothing loaded from another domain (principle
 * 3 of the Redactie), and no sideways scrolling in a window of 320 pixels wide. A public page
 * is also measured for that with large text and with wider text spacing; the admin is not.
 * Returns one line per problem, with the rule and the element, or an empty list. It resizes the
 * window.
 *
 * `requested` is every address the page has asked for, from watchRequests. A beacon, such
 * as the one that counts a page view, isn't among the resources the browser lists, so a
 * check of a page that sends one passes it on.
 */
export async function checkPage(page: Page, requested: readonly string[] = []) {
  const problems: string[] = []

  // After a form that redirects, the site changes pages without loading a new document. Next.js
  // puts the new body in first and the <title> a moment later, so for a few milliseconds the
  // document has no title, and axe reports document-title on a page that has one. Wait for the
  // title to be back. A page that has none still fails: after the wait, axe reports it.
  await page.waitForFunction(() => document.title.trim() !== '', undefined, { timeout: 2000 }).catch(() => undefined)

  // axe skips what is folded away, such as the pages and the licence in the credit of
  // Wikipedia. Open every details, so the contrast of what is inside is checked, and so is the
  // width of a long list of pages at 320 pixels.
  await page.evaluate(() => {
    for (const details of document.querySelectorAll('details')) {
      details.open = true
    }
  })

  // target-size gets a run of its own, from the top of the page. axe measures while a page may
  // still be scrolling smoothly, such as to the summary of the errors in a form, or after its
  // own rule for contrast has scrolled. A target that is then half under a row that sticks,
  // such as the top row of the header, counts as too small. At the top nothing lies under it.
  const others = await new AxeBuilder({ page }).withTags(tags).disableRules(['target-size']).analyze()
  await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 0 }))
  const targets = await new AxeBuilder({ page }).withRules(['target-size']).analyze()
  const violations = [...others.violations, ...targets.violations]

  for (const { help, id, nodes } of violations) {
    for (const { html, target } of nodes) {
      problems.push(`${id} (${help}): ${target.join(' ')}, ${html}`)
    }
  }

  const headings = await page.locator('h1').count()

  if (headings !== 1) {
    problems.push(`one-h1 (a page has exactly one h1, this one has ${headings})`)
  }

  const lang = await page.locator('html').getAttribute('lang')

  if (lang !== 'nl') {
    problems.push(`html-lang-nl (the lang of the html element is ${JSON.stringify(lang)}, not "nl")`)
  }

  // The resize can make the page load something new, such as a picture for a narrow screen.
  // Keep track of the requests that start from here. Waiting for 'networkidle' doesn't work: it
  // fires only once, and it has often fired by now.
  const open = new Set<Request>()
  const opened = (request: Request) => open.add(request)
  const closed = (request: Request) => open.delete(request)
  page.on('request', opened)
  page.on('requestfinished', closed)
  page.on('requestfailed', closed)

  await page.setViewportSize({ height: 800, width: 320 })
  const { origin, pathname, search } = new URL(page.url())
  const scrollsSideways = (rule: string, setting: string, tooWide: number) => {
    if (tooWide > 0) {
      problems.push(
        `${rule} (${pathname}${search} at 320 px wide${setting} scrolls sideways, it is ${tooWide} px too wide)`,
      )
    }
  }

  scrollsSideways('no-horizontal-scroll', '', await tooWideBy(page))

  if (!/^\/beheer(\/|$)/.test(pathname)) {
    const { size, spacing } = await tooWideWithLargeText(page)
    scrollsSideways('no-horizontal-scroll-text-200', ' with browser text at 200%', size)
    scrollsSideways('no-horizontal-scroll-text-spacing', ' with the text spacing of WCAG 1.4.12', spacing)
  }

  // Everything the page has loaded, as the browser lists it, also what failed. It is read last,
  // after the resize and after what the resize started has finished, so something that only
  // loads on a narrow screen counts too.
  await expect.poll(() => open.size, { message: 'the page is still loading after the resize' }).toBe(0)
  page.off('request', opened)
  page.off('requestfinished', closed)
  page.off('requestfailed', closed)
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name))
  // A `data:` address among the requests, such as the image of a card, is left out: it is in
  // the page itself and asks nothing of a server.
  const asked = [...loaded, ...requested.filter((url) => /^https?:/.test(url))]
  const foreign = new Set(asked.map((url) => new URL(url).origin).filter((other) => other !== origin))

  for (const other of foreign) {
    problems.push(`no-third-party-requests (the page loads something from ${other}, another domain than ${origin})`)
  }

  return problems
}

/** Keeps every address the page asks for from here on, for checkPage. */
export function watchRequests(page: Page) {
  const requested: string[] = []
  page.on('request', (request) => requested.push(request.url()))

  return requested
}

/** How many pixels the page is wider than the window, once it has reacted to what changed. */
function tooWideBy(page: Page) {
  // Two frames, so the page has reacted before anything is measured or waited for.
  return page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    // Then where the page ends up: an element that is still sliding to its new place, such as
    // the thumb of a segmented control, can stick out of the window for a moment.
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) {
        animation.finish()
      }
    }

    return document.documentElement.scrollWidth - document.documentElement.clientWidth
  })
}

/**
 * Measures the sideways scrolling with the browser's text size at 200% (32 pixels), and then
 * with the text spacing of WCAG 1.4.12, and puts both back. The two are not set together (see
 * docs/beslissingen/werkwijze/). The size is set in the browser, as a visitor does, so
 * limits in rem and em move along; font-size on the html element would not move them.
 */
async function tooWideWithLargeText(page: Page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Page.setFontSizes', { fontSizes: { fixed: 26, standard: 32 } })
  const size = await tooWideBy(page)
  await session.send('Page.setFontSizes', { fontSizes: { fixed: 13, standard: 16 } })
  await session.detach()

  // An adopted style sheet, which needs no element in the page.
  await page.evaluate((css) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  }, textSpacing)
  const spacing = await tooWideBy(page)
  await page.evaluate(() => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.slice(0, -1)
  })

  return { size, spacing }
}
