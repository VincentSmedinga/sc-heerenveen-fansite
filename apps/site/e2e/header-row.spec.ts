import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

// The top row of the header stays at the top while the page scrolls. Where it stays, what
// lies under it and where a link or the focus comes out are the work of the browser's layout,
// which the tests of the design system can't see.
const phone = { height: 700, width: 375 }
const wide = { height: 700, width: 1000 }

const box = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect)

const scrollTo = async (page: Page, top: number) => {
  await page.evaluate((y) => window.scrollTo({ behavior: 'instant', top: y }), top)
}

test.describe('the row of the header on a phone', () => {
  test.use({ viewport: phone })

  test('stays at the top with 8px round the row, and the bar with links sticks right under it', async ({ page }) => {
    await page.goto('/wedstrijden')
    await scrollTo(page, 1000)

    await expect.poll(async () => (await box(page, '.hf-page-header')).bottom).toBe(60)
    expect((await box(page, '.hf-page-shortcuts')).top).toBe(60)
  })

  // A top inset can't be faked in Chromium, but the strip over the status bar can: Safari
  // has one of 8px, and a phone with a camera in the screen a taller one.
  for (const strip of ['0px', '8px', '47px']) {
    test(`does not move the row when the page scrolls, with a strip of ${strip}`, async ({ page }) => {
      await page.goto('/wedstrijden')
      await page.evaluate((height) => document.documentElement.style.setProperty('--hf-top-edge', height), strip)

      const places = () =>
        Promise.all(
          ['.hf-page-header .hf-logo-mark', '.hf-page-header .hf-logo-wordmark', '.hf-page-header button'].map(
            async (selector) =>
              await page
                .locator(selector)
                .first()
                .evaluate((element) => element.getBoundingClientRect().top),
          ),
        )

      // The buttons are drawn by the script of the page: one that isn't there yet has no place.
      await expect(page.locator('.hf-page-header button').first()).toBeVisible()

      const atTop = await places()

      for (const top of [1, 4, 12, 1000]) {
        await scrollTo(page, top)
        expect(await places()).toEqual(atTop)
      }
    })
  }

  test('has a link of the bar put the heading under both', async ({ page }) => {
    await page.goto('/wedstrijden')
    await page.locator('.hf-page-shortcuts a').nth(1).click()
    const target = await page.locator('.hf-page-shortcuts a').nth(1).getAttribute('href')
    const bottom = (await box(page, '.hf-page-shortcuts')).bottom

    await expect.poll(async () => (await box(page, `${target}`)).top).toBeGreaterThanOrEqual(bottom)
  })

  test('keeps what gets the focus out from under the row and the bar, also going back', async ({ page }) => {
    await page.goto('/wedstrijden')
    await scrollTo(page, 100_000)
    const links = page.locator('main a')
    const count = await links.count()

    await links.nth(count - 1).focus()

    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press('Shift+Tab')
      await expect
        .poll(() =>
          page.evaluate(() => {
            const focused = document.activeElement

            if (focused === null || focused.closest('main') === null) {
              return 0
            }

            const bar = document.querySelector('.hf-page-shortcuts')!.getBoundingClientRect().bottom

            return Math.min(0, focused.getBoundingClientRect().top - bar)
          }),
        )
        .toBe(0)
    }
  })

  test('keeps the whole focus ring of the logo in a wider window too', async ({ page }) => {
    await page.setViewportSize({ height: 700, width: 700 })
    await page.goto('/over-ons')
    await scrollTo(page, 600)

    const logo = page.getByRole('banner').getByRole('link').first()

    await logo.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')

    const top = await logo.evaluate((element) => {
      const { outlineOffset, outlineWidth } = getComputedStyle(element)

      return element.getBoundingClientRect().top - parseFloat(outlineOffset) - parseFloat(outlineWidth)
    })

    expect(top).toBeGreaterThanOrEqual(0)
  })

  test('does not scroll the page when a button in the row gets the focus', async ({ page }) => {
    await page.goto('/wedstrijden')
    await scrollTo(page, 1000)
    await page.getByRole('banner').getByRole('button', { name: 'Donker' }).focus()

    expect(await page.evaluate(() => window.scrollY)).toBe(1000)
  })
})

test.describe('the row of the header on a wide screen', () => {
  test.use({ viewport: wide })

  const markWidth = async (page: Page) => Math.round((await box(page, '.hf-page-header .hf-logo-mark')).width)

  test('shrinks the shield to 31px in 60px of row, and back', async ({ page }) => {
    await page.goto('/over-ons')
    expect(await markWidth(page)).toBe(56)

    await scrollTo(page, 200)
    await expect.poll(() => markWidth(page)).toBe(31)
    expect(Math.round((await box(page, '.hf-page-header')).bottom)).toBe(60)

    await scrollTo(page, 0)
    await expect.poll(() => markWidth(page)).toBe(56)
  })

  test('keeps the whole focus ring of the logo in the window', async ({ page }) => {
    await page.goto('/over-ons')
    await scrollTo(page, 200)
    await expect.poll(() => markWidth(page)).toBe(31)

    const logo = page.getByRole('banner').getByRole('link').first()

    // By keyboard, so the ring shows.
    await logo.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')

    const top = await logo.evaluate((element) => {
      const { outlineOffset, outlineWidth } = getComputedStyle(element)

      return element.getBoundingClientRect().top - parseFloat(outlineOffset) - parseFloat(outlineWidth)
    })

    expect(top).toBeGreaterThanOrEqual(0)
  })

  test('changes size in one step with less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/over-ons')

    await scrollTo(page, 15)
    await expect.poll(() => markWidth(page)).toBe(56)
    await scrollTo(page, 40)
    await expect.poll(() => markWidth(page)).toBe(31)
  })

  test('has no row that stays in a window lower than 32rem, or on paper', async ({ page }) => {
    await page.goto('/over-ons')
    await expect(page.locator('.hf-page-header')).toHaveCSS('position', 'sticky')

    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.hf-page-header')).toHaveCSS('position', 'static')

    await page.emulateMedia({ media: 'screen' })
    await page.setViewportSize({ height: 500, width: 1000 })
    await expect(page.locator('.hf-page-header')).toHaveCSS('position', 'static')
  })
})

// Text enlarged without the media queries knowing, as with "Zoom text only": the row grows,
// and the window stays the same size to the browser.
test.describe('the row of the header with text at 200%', () => {
  test.use({ viewport: phone })

  const enlarge = (page: Page) => page.addStyleTag({ content: 'html { font-size: 200% }' })
  const header = (page: Page) => page.locator('.hf-page-header')
  const scrollPadding = (page: Page) =>
    page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart))

  test('scrolls away, and the bar with links stands at the top of the window', async ({ page }) => {
    await page.goto('/wedstrijden')
    await enlarge(page)
    await expect(header(page)).toHaveCSS('position', 'static')
    await scrollTo(page, 1000)

    await expect.poll(async () => (await box(page, '.hf-page-header')).bottom).toBeLessThan(0)
    expect((await box(page, '.hf-page-shortcuts')).top).toBe(0)
    // The room for the bar only, none for the row.
    expect(await scrollPadding(page)).toBe((await box(page, '.hf-page-shortcuts')).height)
  })

  test('has a link of the bar and the focus come out under the bar', async ({ page }) => {
    await page.goto('/wedstrijden')
    await enlarge(page)
    const link = page.locator('.hf-page-shortcuts a').nth(1)

    await link.click()
    const target = await link.getAttribute('href')
    const bottom = (await box(page, '.hf-page-shortcuts')).bottom

    await expect.poll(async () => (await box(page, `${target}`)).top).toBeGreaterThanOrEqual(bottom)

    await scrollTo(page, 100_000)
    await page.locator('main a').last().focus()

    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Shift+Tab')
      await expect
        .poll(() =>
          page.evaluate(() => {
            const focused = document.activeElement

            if (focused === null || focused.closest('main') === null) {
              return 0
            }

            const bar = document.querySelector('.hf-page-shortcuts')!.getBoundingClientRect().bottom

            return Math.min(0, focused.getBoundingClientRect().top - bar)
          }),
        )
        .toBe(0)
    }
  })

  test('stays again when the window gets higher, and lets go when it gets lower', async ({ page }) => {
    await page.goto('/wedstrijden')
    await enlarge(page)
    await expect(header(page)).toHaveCSS('position', 'static')

    await page.setViewportSize({ height: 1400, width: phone.width })
    await expect(header(page)).toHaveCSS('position', 'sticky')

    await page.setViewportSize(phone)
    await expect(header(page)).toHaveCSS('position', 'static')
  })

  test('keeps the shield large on a wide window that is too low for it', async ({ page }) => {
    await page.setViewportSize({ height: 560, width: 1700 })
    await page.goto('/over-ons')
    await enlarge(page)
    await expect(header(page)).toHaveCSS('position', 'static')

    const width = (await box(page, '.hf-page-header .hf-logo-mark')).width

    await scrollTo(page, 200)
    expect((await box(page, '.hf-page-header .hf-logo-mark')).width).toBe(width)
  })
})

test.describe('the row of the header without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: phone })

  // Without the script the row can't be measured, so it doesn't stay (issue 2893): also not
  // in a wider window under 52rem, where the shield makes the row higher.
  for (const size of [phone, { height: 700, width: 700 }, wide]) {
    test(`scrolls away, with the bar with links at the top of a window of ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto('/wedstrijden')
      await page.mouse.wheel(0, 1000)

      await expect.poll(async () => (await box(page, '.hf-page-header')).bottom).toBeLessThanOrEqual(0)
      await expect.poll(async () => (await box(page, '.hf-page-shortcuts')).top).toBe(0)
    })
  }

  test('has a link of the bar put the heading under the bar', async ({ page }) => {
    await page.goto('/wedstrijden')
    const link = page.locator('.hf-page-shortcuts a').nth(1)
    const target = await link.getAttribute('href')
    await link.click()

    await expect.poll(async () => (await box(page, '.hf-page-header')).bottom).toBeLessThanOrEqual(0)
    const bottom = (await box(page, '.hf-page-shortcuts')).bottom
    expect((await box(page, `${target}`)).top).toBeGreaterThanOrEqual(bottom)
  })
})

// A browser without scroll-driven animations shrinks the shield with the script of the header
// and the `@supports not` block of page.css. Chromium has those animations, so this test takes
// them away: in the CSS of the page the conditions of `@supports` ask for a property that
// doesn't exist, and `CSS.supports` says no to them.
test.describe('the row of the header without scroll-driven animations', () => {
  test.use({ viewport: wide })

  test.beforeEach(async ({ page }) => {
    await page.route('**/*.css*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replaceAll(/@supports[^{]*/g, (condition) =>
        condition.replaceAll('animation-timeline', 'no-animation-timeline'),
      )

      await route.fulfill({ body, response })
    })
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS) as (...condition: string[]) => boolean

      CSS.supports = (...condition: string[]) =>
        !condition.join(':').includes('animation-timeline') && supports(...condition)
    })
    await page.goto('/over-ons')
    // Or the test would take the ordinary way without saying so.
    await expect(page.locator('.hf-page-header .hf-logo-mark')).toHaveCSS('animation-name', 'none')
  })

  const markWidth = async (page: Page) => Math.round((await box(page, '.hf-page-header .hf-logo-mark')).width)

  test('shrinks the shield to 31px by script, and back', async ({ page }) => {
    expect(await markWidth(page)).toBe(56)

    await scrollTo(page, 200)
    await expect.poll(() => markWidth(page)).toBe(31)

    await scrollTo(page, 0)
    await expect.poll(() => markWidth(page)).toBe(56)
  })

  test('changes size in one step with less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await scrollTo(page, 15)
    await expect.poll(() => markWidth(page)).toBe(56)
    await scrollTo(page, 40)
    await expect.poll(() => markWidth(page)).toBe(31)
  })
})
