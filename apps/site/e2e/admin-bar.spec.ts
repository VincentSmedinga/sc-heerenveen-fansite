import { expect, test } from '@playwright/test'

import { addAdminSession, adminCookie } from './admin'
import { checkPage } from './check-page'

// The bar with the screens of the admin, under the main menu: what an author, an editor and the
// owner get, which screen is marked, and that the login pages have none. The pages of the admin
// are checked with axe in pages.spec.ts, so the bar is in those checks too.

const host = (baseURL: string | undefined) => new URL(baseURL ?? '').hostname

test('gives an author the start, the articles and his account, by his first name', async ({
  baseURL,
  context,
  page,
}) => {
  await context.addCookies([adminCookie(host(baseURL), 'author')])
  await page.goto('/beheer/artikelen')

  const bar = page.getByRole('navigation', { name: 'Beheer' })

  await expect(bar.getByRole('link')).toHaveText(['Overzicht', 'Artikelen', 'Fankwis', 'Mijn account (Auteur)'])
  await expect(bar.getByRole('button')).toHaveText(['Uitloggen'])
  await expect(bar.getByRole('link', { name: 'Artikelen' })).toHaveAttribute('aria-current', 'page')
  expect(await checkPage(page)).toEqual([])
})

test('gives the owner the groups, and marks the page and its group', async ({ baseURL, context, page }) => {
  await context.addCookies([adminCookie(host(baseURL), 'owner')])
  await page.goto('/beheer/artikelen/nieuw')

  const bar = page.getByRole('navigation', { name: 'Beheer' })

  await expect(bar.getByRole('link')).toHaveText(['Overzicht', 'Voetbal', 'Redactie', 'Fans', 'Account'])
  await expect(bar.getByRole('button')).toHaveText(['Uitloggen'])

  const editorial = page.getByRole('navigation', { name: 'Redactie' })

  await expect(editorial.getByRole('link')).toHaveText(['Artikelen', 'Berichten', 'Fankwis'])
  await expect(editorial.locator('[aria-current="page"]')).toHaveText('Artikelen')
  await expect(bar.locator('[aria-current="true"]')).toHaveText('Redactie')

  await bar.getByRole('link', { name: 'Fans' }).click()
  await expect(page).toHaveURL(/\/beheer\/tribune$/)
  await page.getByRole('navigation', { name: 'Fans' }).getByRole('link', { name: 'Fanaccounts' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Fanaccounts' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Fans' }).locator('[aria-current="page"]')).toHaveText(
    'Fanaccounts',
  )

  await bar.getByRole('link', { name: 'Account' }).click()
  await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link')).toHaveText([
    'Mijn account (Eigenaar)',
    'Accounts',
  ])
})

test('is no longer on the start page of the admin, which keeps the first name and the role', async ({
  baseURL,
  context,
  page,
}) => {
  await context.addCookies([adminCookie(host(baseURL), 'editor')])
  await page.goto('/beheer')

  await expect(page.getByText('Je bent ingelogd als Redacteur (redacteur).')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Uitloggen' })).toHaveCount(1)
  await expect(page.getByRole('main').getByRole('button', { name: 'Uitloggen' })).toHaveCount(0)
})

test('has Uitloggen at the right on a desktop, after the groups', async ({ baseURL, context, page }) => {
  await context.addCookies([adminCookie(host(baseURL), 'editor')])
  await page.setViewportSize({ height: 800, width: 900 })
  await page.goto('/beheer/supporters')

  const bar = page.getByRole('navigation', { name: 'Beheer' })
  const last = await bar.getByRole('link', { name: 'Account' }).boundingBox()
  const logOut = await bar.getByRole('button', { name: 'Uitloggen' }).boundingBox()
  const barBox = await bar.boundingBox()

  expect(last && logOut && barBox).toBeTruthy()
  expect(logOut!.x).toBeGreaterThan(last!.x + last!.width)
  expect(barBox!.x + barBox!.width - (logOut!.x + logOut!.width)).toBeLessThan(40)
  expect(logOut!.height).toBeGreaterThanOrEqual(24)
})

// The rows wrap instead of scrolling, so nothing is out of sight (WCAG 1.4.10).
for (const width of [1280, 900, 390, 320]) {
  test(`has no row that scrolls on ${width} pixels, and tabs from Uitloggen to the second row`, async ({
    baseURL,
    context,
    page,
  }) => {
    await context.addCookies([adminCookie(host(baseURL), 'owner')])
    await page.setViewportSize({ height: 800, width })
    await page.goto('/beheer/stadions')

    const bar = page.getByRole('navigation', { name: 'Beheer' })
    const pages = page.getByRole('navigation', { name: 'Voetbal' })

    await bar.getByRole('button', { name: 'Uitloggen' }).focus()
    await page.keyboard.press('Tab')
    await expect(pages.getByRole('link', { name: 'Wedstrijden' })).toBeFocused()

    for (const row of [bar, pages]) {
      expect(
        await row.evaluate((nav) =>
          [nav, ...nav.querySelectorAll('*')].every((el) => el.scrollWidth <= el.clientWidth || el.clientWidth === 0),
        ),
      ).toBe(true)

      for (const item of await row.locator('a, button').all()) {
        await expect(item).toBeInViewport()
        expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(24)
      }
    }

    if (width >= 900) {
      expect((await bar.boundingBox())!.height).toBeLessThan(60)
      expect((await pages.boundingBox())!.height).toBeLessThan(60)
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await checkPage(page)).toEqual([])
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('has both rows as plain links', async ({ baseURL, context, page }) => {
    await context.addCookies([adminCookie(host(baseURL), 'editor')])
    await page.goto('/beheer/berichten')

    await expect(page.getByRole('navigation', { name: 'Redactie' }).getByRole('link')).toHaveText([
      'Artikelen',
      'Berichten',
      'Fankwis',
    ])
    await page.getByRole('navigation', { name: 'Beheer' }).getByRole('link', { name: 'Voetbal' }).click()
    await expect(page).toHaveURL(/\/beheer\/wedstrijden/)
  })
})

// The session is the test's own: logging out ends it, and the shared session of the global
// setup must stay.
test('is gone on the login page after logging out', async ({ baseURL, context, page }) => {
  await context.addCookies([await addAdminSession(host(baseURL), 'editor')])
  await page.goto('/beheer')
  await page.getByRole('navigation', { name: 'Beheer' }).getByRole('button', { name: 'Uitloggen' }).click()

  await expect(page).toHaveURL(/\/beheer\/inloggen/)
  await expect(page.getByRole('navigation', { name: 'Beheer' })).toHaveCount(0)
})

test('is not on the login page', async ({ page }) => {
  await page.goto('/beheer/inloggen')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Beheer' })).toHaveCount(0)
})
