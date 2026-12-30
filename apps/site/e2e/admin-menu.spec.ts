import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { addAdminSession, adminCookie } from './admin'
import { checkPage } from './check-page'
import { holdScripts } from './held-scripts'

// The item Beheer in the main menu is shown from a mark in localStorage, which the admin sets
// for somebody with a valid session and takes away for somebody without one. The server sends
// the same public page to everyone, with the item hidden, so only a browser can show that the
// item is there from the first paint for an editor, and that it comes and goes.
// The address of the public page doesn't matter, so the page without a database will do.
const publicPage = '/over-ons'
const key = 'fansite-beheer'

const menu = (page: Page) => page.getByRole('navigation', { name: 'Hoofdmenu' })
const item = (page: Page) => menu(page).getByRole('link', { name: 'Beheer' })
const mark = (page: Page) => page.evaluate((storageKey) => localStorage.getItem(storageKey), key)

const host = (baseURL: string | undefined) => new URL(baseURL ?? '').hostname

test.describe('the item Beheer in the main menu', () => {
  test('is not there for a visitor, and the HTML of the server is the same for an editor', async ({
    page,
    request,
  }) => {
    await page.goto(publicPage)

    await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeVisible()
    await expect(item(page)).toHaveCount(0)
    expect(await mark(page)).toBeNull()

    // Hidden is hidden for the keyboard too: Tab goes from Fans to Forum.
    await menu(page).getByRole('link', { name: 'Fans' }).focus()
    await page.keyboard.press('Tab')
    await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeFocused()

    const mainMenu = async (headers?: Record<string, string>) =>
      (await (await request.get(publicPage, headers === undefined ? {} : { headers })).text()).match(
        /<nav aria-label="Hoofdmenu".*?<\/nav>/s,
      )?.[0] ?? ''

    expect(await mainMenu({ cookie: 'fansite_admin=x' })).toBe(await mainMenu())
  })

  test('is in the menu of an editor before the scripts of the site have run, and nothing moves after', async ({
    page,
  }) => {
    await page.addInitScript((storageKey) => localStorage.setItem(storageKey, '1'), key)
    await page.setViewportSize({ height: 812, width: 390 })
    const release = await holdScripts(page)

    await page.goto(publicPage, { waitUntil: 'domcontentloaded' })
    await expect(item(page)).toBeVisible()

    const boxes = async () =>
      Promise.all(
        ['Nieuws', 'Wedstrijden', 'Spelers', 'Fans', 'Beheer', 'Forum'].map((name) =>
          menu(page).getByRole('link', { name }).boundingBox(),
        ),
      )
    const before = await boxes()

    release()
    await page.waitForLoadState('load')
    await expect(page.locator('.hf-navigation-header script')).toHaveCount(0)
    expect(await boxes()).toEqual(before)
  })

  test('comes before Forum once an editor has opened the admin, and leads back to it', async ({
    baseURL,
    context,
    page,
  }) => {
    await context.addCookies([adminCookie(host(baseURL))])
    await page.goto('/beheer')
    await expect(page.getByRole('heading', { level: 1, name: 'Beheer' })).toBeVisible()
    await expect.poll(() => mark(page)).toBe('1')

    await page.goto(publicPage)
    await expect(item(page)).toBeVisible()
    await expect(menu(page).getByRole('link')).toHaveText([
      'Nieuws',
      'Wedstrijden',
      'Spelers',
      'Fans',
      'Beheer',
      'Forum',
    ])
    await expect(item(page)).not.toHaveAttribute('aria-current')

    // The focus goes from Fans to Beheer and on to Forum, like between the other items.
    await menu(page).getByRole('link', { name: 'Fans' }).focus()
    await page.keyboard.press('Tab')
    await expect(item(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeFocused()
    expect(await checkPage(page)).toEqual([])

    await item(page).click()
    await expect(page).toHaveURL(/\/beheer$/)
    await expect(item(page)).toHaveAttribute('aria-current', 'page')
  })

  test('does not move the other items, and is in the menu on a phone too', async ({ baseURL, context, page }) => {
    await page.goto(publicPage)
    const names = ['Nieuws', 'Wedstrijden', 'Spelers', 'Forum']
    const boxes = () => Promise.all(names.map((name) => menu(page).getByRole('link', { name }).boundingBox()))
    const before = await boxes()

    await context.addCookies([adminCookie(host(baseURL))])
    await page.goto('/beheer')
    await expect.poll(() => mark(page)).toBe('1')
    await page.goto(publicPage)
    await expect(item(page)).toBeVisible()
    // At this width Forum stays on the right edge, where the menu draws its last item.
    expect(await boxes()).toEqual(before)

    await page.setViewportSize({ height: 812, width: 390 })
    await expect(item(page)).toBeVisible()
    expect(await checkPage(page)).toEqual([])
  })

  test('is on one row that scrolls on a phone, with Beheer in view', async ({ baseURL, context, page }) => {
    await context.addCookies([adminCookie(host(baseURL))])
    await page.setViewportSize({ height: 812, width: 390 })
    await page.goto('/beheer')

    await expect(item(page)).toHaveAttribute('aria-current', 'page')

    const boxes = await Promise.all(
      (await menu(page).locator('.hf-navigation-list a').all()).map((link) => link.boundingBox()),
    )

    expect(new Set(boxes.map((box) => Math.round(box!.y))).size).toBe(1)
    await expect(item(page)).toBeInViewport({ ratio: 1 })

    // Tab brings Forum, the last link, into view.
    await item(page).focus()
    await page.keyboard.press('Tab')
    await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await checkPage(page)).toEqual([])
  })

  test('goes away when the editor logs out, which leads to the login page', async ({ baseURL, context, page }) => {
    // A session of its own: logging out ends it on the server, and the other tests share one.
    await context.addCookies([await addAdminSession(host(baseURL))])
    await page.goto('/beheer')
    await expect.poll(() => mark(page)).toBe('1')

    await page.getByRole('navigation', { name: 'Beheer' }).getByRole('button', { name: 'Uitloggen' }).click()
    await expect(page).toHaveURL(/\/beheer\/inloggen\?uitgelogd=1$/)
    await expect.poll(() => mark(page)).toBeNull()
    await expect(item(page)).toHaveCount(0)

    await page.goto(publicPage)
    await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeVisible()
    await expect(item(page)).toHaveCount(0)
  })

  test('goes away when the session has ended and the editor opens a page of the admin', async ({
    baseURL,
    context,
    page,
  }) => {
    await context.addCookies([adminCookie(host(baseURL))])
    await page.goto('/beheer')
    await expect.poll(() => mark(page)).toBe('1')

    // The cookie is gone, as when the session ended: the next page of the admin, reached
    // without a new load of the layout, sends the editor to the login page.
    await context.clearCookies()
    await page.getByRole('navigation', { name: 'Beheer' }).getByRole('link', { name: 'Redactie' }).click()
    await expect(page).toHaveURL(/\/beheer\/inloggen$/)
    await expect.poll(() => mark(page)).toBeNull()
    await expect(item(page)).toHaveCount(0)
  })

  test('is a link to the login page for somebody who made the mark by hand, and the mark goes there', async ({
    page,
  }) => {
    await page.addInitScript((storageKey) => localStorage.setItem(storageKey, '1'), key)
    await page.goto(publicPage)
    await expect(item(page)).toBeVisible()

    await item(page).click()
    await expect(page).toHaveURL(/\/beheer\/inloggen$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Inloggen voor beheer' })).toBeVisible()
    await expect.poll(() => mark(page)).toBeNull()
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('is not there, also for an editor', async ({ baseURL, context, page }) => {
      await context.addCookies([adminCookie(host(baseURL))])
      await page.goto(publicPage)

      await expect(menu(page).getByRole('link', { name: 'Forum' })).toBeVisible()
      await expect(item(page)).toHaveCount(0)
    })
  })
})
