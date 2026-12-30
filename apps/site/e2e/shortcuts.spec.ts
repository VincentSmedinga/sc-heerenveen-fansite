import { expect, test } from '@playwright/test'

import { checkPage } from './check-page'
import { hydrated } from './hydrated'

// The pages in pages.spec.ts are checked in a window of 1280 pixels wide, where the bar under
// the header is gone (display: none). axe and the contrast of the bar need a window in which it
// shows, and the check of a window of 320 pixels needs the bar in its wrapped form. The page
// has the bar with the links to its own cards: five (the made-up season has a result in three
// competitions). A theme page has the bar from five cards on, and the checks of how it behaves
// while scrolling are on /wedstrijden below, the page of the programme, the results and the
// table.
const withBar = [{ links: 5, path: '/wedstrijden' }] as const

for (const { links, path } of withBar) {
  test.describe(`the bar under the header of ${path}`, () => {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`passes axe on a phone in ${colorScheme}, and does not scroll the page at 320 pixels`, async ({ page }) => {
        await page.emulateMedia({ colorScheme })
        await page.setViewportSize({ height: 800, width: 390 })
        await page.goto(path)

        const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })

        await expect(bar).toBeVisible()
        await expect(bar.getByRole('link')).toHaveCount(links)
        expect(await checkPage(page)).toEqual([])
      })
    }

    test('is gone, also for a screen reader, where the cards sit side by side', async ({ page }) => {
      await page.setViewportSize({ height: 800, width: 832 })
      await page.goto(path)

      await expect(page.locator('.hf-page-shortcuts')).toBeHidden()
      await expect(page.getByRole('navigation', { name: 'Op deze pagina:' })).toHaveCount(0)
    })

    test('is there one pixel under that width (51.9rem)', async ({ page }) => {
      await page.setViewportSize({ height: 800, width: 831 })
      await page.goto(path)

      await expect(page.getByRole('navigation', { name: 'Op deze pagina:' })).toBeVisible()
    })

    test('is there exactly when the main has one column, at 51.9rem and at 52rem, and at 31.9rem and at 32rem high', async ({
      page,
    }) => {
      const columns = () =>
        page.locator('.hf-page-main').evaluate((main) => getComputedStyle(main).gridTemplateColumns.split(' ').length)

      for (const [width, height, count, bar] of [
        [831, 800, 1, 1],
        [832, 800, 2, 0],
        [844, 390, 1, 1],
        [844, 511, 1, 1],
        [844, 512, 2, 0],
        [844, 800, 2, 0],
      ] as const) {
        await page.setViewportSize({ height, width })
        await page.goto(path)

        expect(await columns()).toBe(count)
        await expect(page.getByRole('navigation', { name: 'Op deze pagina:' })).toHaveCount(bar)
      }
    })
  })
}

test.describe('how the bar under the header of /wedstrijden behaves', () => {
  test('is not on the other pages', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })

    for (const path of ['/', '/nieuws', '/nieuws/podcasts', '/bronnen']) {
      await page.goto(path)

      await expect(page.locator('.hf-page-shortcuts')).toHaveCount(0)
    }
  })

  test('is left when the visitor goes on to another page, and comes back with the page', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    const menu = page.getByRole('navigation', { name: 'Hoofdmenu' })
    const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })

    await expect(bar.getByRole('link')).toHaveCount(5)
    await menu.getByRole('link', { name: 'Nieuws' }).click()
    await expect(page).toHaveURL(/\/nieuws$/)
    await expect(page.locator('.hf-page-shortcuts')).toHaveCount(0)

    // Spelers has a bar of its own, with the cards of the squad.
    await menu.getByRole('link', { name: 'Spelers' }).click()
    await expect(page).toHaveURL(/\/spelers$/)
    await expect(bar.getByRole('link', { name: 'Selectie' })).toBeVisible()
    await expect(bar.getByRole('link', { name: 'Eredivisie' })).toHaveCount(0)

    // The homepage has no bar, also after a click from a page that has one.
    await page.getByRole('banner').locator('a[href="/"]').click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('.hf-page-shortcuts')).toHaveCount(0)

    await menu.getByRole('link', { name: 'Wedstrijden' }).click()
    await expect(page).toHaveURL(/\/wedstrijden$/)
    await expect(bar.getByRole('link')).toHaveCount(5)
    await expect(bar.getByRole('link', { name: 'Eredivisie' })).toBeVisible()

    // The other page with a bar has its own links, not those of the page before.
    await page.goto('/tegenstanders/voorbeeld-united')
    await expect(bar.locator('a[href="#stadion"]')).toBeVisible()
    await expect(bar.getByRole('link', { name: 'Eredivisie' })).toHaveCount(0)
  })

  test('sticks under the row of the header, and a link brings its heading under the bar, not behind it', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })

    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 1500 }))
    // The row of the header stays above the bar: 60px on a phone.
    expect((await bar.boundingBox())?.y).toBe(60)

    await bar.getByRole('link', { name: 'Stand' }).click()
    await expect(page).toHaveURL(/#stand$/)
    await expect.poll(async () => (await page.locator('#stand').boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(99)
  })

  test('does not stick when it wraps at 320 pixels, where it would take too much of the window', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 320 })
    await page.goto('/wedstrijden')

    await expect(page.locator('.hf-page-shortcuts')).toHaveCSS('position', 'static')
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`keeps the link that Tab and Shift+Tab bring into view clear of the fade, in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize({ height: 800, width: 390 })
      // The page of a club: six links that all fit between the two fades, which the link
      // "Play-offs Conference League" of /wedstrijden does not.
      await page.goto('/tegenstanders/voorbeeld-united')
      const links = page.getByRole('navigation', { name: 'Op deze pagina:' }).getByRole('link')

      // Where the focused link stands against the row, and how wide the two fades are now.
      const measure = () =>
        page.evaluate(() => {
          const link = document.activeElement
          const row = document.querySelector('.hf-page-shortcuts .hf-page-shortcuts-row')

          if (!(link instanceof HTMLElement) || !row) {
            return undefined
          }

          const style = getComputedStyle(row)
          const box = link.getBoundingClientRect()
          const edge = row.getBoundingClientRect()

          return {
            end: parseFloat(style.getPropertyValue('--hf-shortcuts-fade-end')),
            // The row keeps 5px of room round a link besides the fade (see shortcuts.css).
            fromEnd: edge.right - (box.right + 5),
            fromStart: box.left - 5 - edge.left,
            name: link.textContent,
            start: parseFloat(style.getPropertyValue('--hf-shortcuts-fade-start')),
          }
        })

      const walk = async (key: 'Shift+Tab' | 'Tab', names: string[]) => {
        for (const name of names) {
          await page.keyboard.press(key)
          await expect(links.filter({ hasText: new RegExp(`^${name}$`) })).toBeFocused()
          // The scrolling and the fade follow the scroll position a frame later.
          await expect
            .poll(async () => {
              const found = await measure()

              return found !== undefined && found.fromStart >= found.start - 1 && found.fromEnd >= found.end - 1
            })
            .toBe(true)
        }
      }

      await links.first().focus()
      await walk('Tab', [
        'Onze uitslagen',
        'Resultaten sinds 1992',
        'Uitslagen geteld',
        'Plek in de competitie',
        'Stadion',
      ])
      await walk('Shift+Tab', [
        'Plek in de competitie',
        'Uitslagen geteld',
        'Resultaten sinds 1992',
        'Onze uitslagen',
        'Wedstrijden',
      ])
    })
  }

  test('brings the keyboard on to the card that a link points to', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    await page.getByRole('navigation', { name: 'Op deze pagina:' }).getByRole('link', { name: 'Stand' }).click()
    await expect(page).toHaveURL(/#stand$/)
    await page.keyboard.press('Tab')

    await expect(page.locator('#stand .hf-heading-link')).toBeFocused()
  })

  test('has no current link at the top of the page, and the link to the card that came past last when scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })
    const current = bar.locator('[aria-current]')

    await hydrated(page)
    await expect(bar.getByRole('link').first()).toBeVisible()
    await expect(current).toHaveCount(0)

    // As a click on its link brings the heading to the top, under the bar.
    await page.evaluate(() => document.getElementById('stand')?.scrollIntoView({ behavior: 'instant', block: 'start' }))

    await expect(current).toHaveCount(1)
    await expect(current).toHaveText('Stand')
    await expect(current).toHaveAttribute('aria-current', 'location')
  })

  test('puts the current link first in the row, and scrolls the row and not the page', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/wedstrijden')
    await hydrated(page)
    const current = page.locator('.hf-page-shortcuts [aria-current="location"]')

    // Not the last links: the row cannot scroll far enough to bring those to its start.
    await page.evaluate(() =>
      document.getElementById('uitslagen')?.scrollIntoView({ behavior: 'instant', block: 'start' }),
    )
    await expect(current).toHaveText('Eredivisie')
    const top = await page.evaluate(() => window.scrollY)

    // The start of the row, after the room for the fade and the ring, is where it snaps to.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const row = document.querySelector('.hf-page-shortcuts .hf-page-shortcuts-row')
          const link = document.querySelector('.hf-page-shortcuts [aria-current="location"]')

          return row && link
            ? link.getBoundingClientRect().left -
                row.getBoundingClientRect().left -
                parseFloat(getComputedStyle(row).scrollPaddingLeft)
            : undefined
        }),
      )
      .toBeCloseTo(0, 0)
    expect(await page.evaluate(() => window.scrollY)).toBe(top)
    expect(await page.evaluate(() => document.scrollingElement?.scrollLeft)).toBe(0)
  })

  test('follows the page on down and up again, and has one current link at a time', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    await hydrated(page)
    const current = page.locator('.hf-page-shortcuts [aria-current]')
    const to = (id: string) =>
      page.evaluate((target) => document.getElementById(target)?.scrollIntoView({ behavior: 'instant' }), id)

    for (const [id, name] of [
      ['stand', 'Stand'],
      ['uitslagen-knvb-beker', 'KNVB Beker'],
      ['uitslagen-play-offs', 'Play-offs Conference League'],
      ['uitslagen', 'Eredivisie'],
    ] as const) {
      await to(id)
      await expect(current).toHaveText(name)
      await expect(current).toHaveCount(1)
    }

    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 0 }))
    await expect(current).toHaveCount(0)
  })

  test('is the last link at the bottom of the page, where the last card cannot scroll to the line', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    await hydrated(page)

    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: document.documentElement.scrollHeight }))

    await expect(page.locator('.hf-page-shortcuts [aria-current]')).toHaveText('Stand')
  })

  test('makes the link that is clicked the current one, and does not scroll the page from under the bar', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    await hydrated(page)
    const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })

    await bar.getByRole('link', { name: 'Stand' }).click()

    await expect(page).toHaveURL(/#stand$/)
    await expect(bar.locator('[aria-current]')).toHaveText('Stand')
    await expect.poll(async () => (await bar.boundingBox())?.y).toBe(60)
    await expect(bar.locator('[aria-current]')).toHaveText('Stand')
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`passes axe with a current link, with a line of 3 pixels under it in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize({ height: 800, width: 390 })
      await page.goto('/wedstrijden')
      await page.evaluate(() => document.getElementById('stand')?.scrollIntoView({ behavior: 'instant' }))
      const current = page.locator('.hf-page-shortcuts [aria-current="location"]')

      await expect(current).toHaveText('Stand')
      await expect(current).toHaveCSS('text-decoration-line', 'underline')
      await expect(current).toHaveCSS('text-decoration-thickness', '3px')
      await expect(current).toHaveCSS('font-weight', '700')
      expect(await checkPage(page)).toEqual([])
    })
  }

  test('keeps the line of the current link in forced colours, and under the mouse', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    await page.evaluate(() => document.getElementById('stand')?.scrollIntoView({ behavior: 'instant' }))
    const current = page.locator('.hf-page-shortcuts [aria-current="location"]')

    await expect(current).toHaveCSS('text-decoration-line', 'underline')
    await expect(current).toHaveCSS('text-decoration-thickness', '3px')

    await current.hover()

    await expect(current).toHaveCSS('text-decoration-thickness', '3px')
    await expect(current).toHaveCSS('text-underline-offset', /^5\.6/)
  })

  test('does not follow the page where the bar is gone', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 832 })
    await page.goto('/wedstrijden')
    await page.evaluate(() => document.getElementById('stand')?.scrollIntoView({ behavior: 'instant' }))

    await expect(page.locator('.hf-page-shortcuts [aria-current]')).toHaveCount(0)
  })
})

test.describe('the page /spelers', () => {
  test('has the bar "Op deze pagina:" with its cards, and no sideways scroll', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/spelers')

    const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })
    await expect(bar.getByRole('link', { name: 'Selectie' })).toBeVisible()
    expect(await checkPage(page)).toEqual([])
  })
})

test.describe('Spelers in the main menu', () => {
  test('is an item after Wedstrijden, and the current page on /spelers, not on a theme page', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden/resultaten')
    const menu = page.getByRole('navigation', { name: 'Hoofdmenu' })

    await expect(menu.getByRole('link', { name: 'Resultaten' })).toHaveAttribute('aria-current', 'page')
    await expect(menu.getByRole('link', { name: 'Spelers' })).not.toHaveAttribute('aria-current', /.*/)

    await menu.getByRole('link', { name: 'Spelers' }).click()

    await expect(page).toHaveURL(/\/spelers$/)
    await expect(menu.getByRole('link', { name: 'Spelers' })).toHaveAttribute('aria-current', 'page')
    // The bar of Spelers has the three theme pages of the players, Overzicht and Zoeken.
    await expect(menu.getByRole('link', { name: 'Doelpunten' })).toHaveAttribute('href', '/spelers/doelpunten')
  })

  test('is left when the visitor goes on to Wedstrijden, which is then the current item', async ({ page }) => {
    await page.goto('/spelers')
    const menu = page.getByRole('navigation', { name: 'Hoofdmenu' })

    await menu.getByRole('link', { name: 'Wedstrijden' }).click()

    await expect(page).toHaveURL(/\/wedstrijden$/)
    await expect(menu.getByRole('link', { name: 'Wedstrijden' })).toHaveAttribute('aria-current', 'page')
    await expect(menu.getByRole('link', { name: 'Spelers' })).not.toHaveAttribute('aria-current', /.*/)
  })
})

test.describe('the bar under the header of the page of a club', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`passes axe on a phone in ${colorScheme}, and each link goes to a card of the page`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize({ height: 800, width: 390 })
      await page.goto('/tegenstanders/voorbeeld-united')

      const bar = page.getByRole('navigation', { name: 'Op deze pagina:' })

      await expect(bar).toBeVisible()

      const hrefs = await bar.getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href')))

      expect(hrefs.length).toBeGreaterThan(1)
      expect(hrefs[0]).toBe('#wedstrijden')
      expect(hrefs).toContain('#stadion')

      for (const href of hrefs) {
        await expect(page.locator(href ?? '#none')).toHaveCount(1)
      }
      expect(await checkPage(page)).toEqual([])
    })
  }

  test('is gone where the cards sit side by side', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 832 })
    await page.goto('/tegenstanders/voorbeeld-united')

    await expect(page.getByRole('navigation', { name: 'Op deze pagina:' })).toHaveCount(0)
  })
})

// The pages of Fans are short, so they have no bar (#2972). The pages behind signing in are in
// fans-my-account.spec.ts.
test.describe('the pages of Fans', () => {
  for (const width of [320, 390]) {
    test(`have no bar "Op deze pagina:" at ${width} pixels, also after a click from a page with one`, async ({
      page,
    }) => {
      await page.setViewportSize({ height: 800, width })

      for (const path of ['/fans', '/fans/foarsizzing', '/fans/fjouwer', '/fans/utblinker']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.locator('.hf-page-shortcuts')).toHaveCount(0)
      }

      await page.goto('/wedstrijden')
      await hydrated(page)
      await page.getByRole('navigation', { name: 'Hoofdmenu' }).getByRole('link', { name: 'Fans' }).click()
      await expect(page).toHaveURL(/\/fans$/)
      await expect(page.locator('.hf-page-shortcuts')).toHaveCount(0)
    })
  }

  test('bring a heading in view right under the header when a link goes to it', async ({ page }) => {
    // A low window, so the page has to scroll to the heading.
    await page.setViewportSize({ height: 500, width: 390 })
    await page.goto('/fans#spel-prognose')

    const heading = page.locator('#spel-prognose')

    await expect(heading).toBeInViewport({ ratio: 1 })
    // The row of the header is 60 pixels on a phone. The bar that is gone was 39 more. The page
    // may still be scrolling, so wait for the heading to arrive.
    await expect.poll(async () => (await heading.boundingBox())?.y ?? 0).toBeLessThan(99)
    expect((await heading.boundingBox())?.y).toBeGreaterThanOrEqual(60)
  })
})
