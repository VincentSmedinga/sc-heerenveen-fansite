import { expect, type Page, test } from '@playwright/test'

import { earlierSeasonSlug } from './earlier-season'
import { hydrated } from './hydrated'

const slug = earlierSeasonSlug()

// The bar under the main menu on Wedstrijden keeps the season and the choice of competition in
// its links, and the items of the menu take the season of the page along. A unit test can't see
// that a link takes the visitor there, where the focus goes, nor that a phone scrolls the bar
// to the current link.
const menu = (page: Page) => page.getByRole('navigation', { name: 'Hoofdmenu' })
const bar = (page: Page, name: string) => menu(page).getByRole('link', { exact: true, name })

/** The links of the bar of Wedstrijden, in their order. */
const barNames = [
  'Verloop',
  'Resultaten',
  'Doelpunten',
  'Records',
  'Historie',
  'Beker',
  'Europa',
  'Rondom',
  'Tegenstanders',
  'Zoeken',
]

test.describe('the menu and the bar of Wedstrijden without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('has the nine links on Wedstrijden, and on the page of a season the links of that season', async ({ page }) => {
    for (const [path, results, cup] of [
      ['/wedstrijden', '/wedstrijden/resultaten', '/wedstrijden/beker'],
      // The season of the check has a cup match, so the tab Beker keeps it (#2805).
      [`/wedstrijden/${slug}`, `/wedstrijden/resultaten/${slug}`, `/wedstrijden/beker/${slug}`],
    ] as const) {
      await page.goto(path)

      await expect(menu(page).locator('.hf-navigation-bar').getByRole('link')).toHaveText(barNames)
      await expect(bar(page, 'Resultaten')).toHaveAttribute('href', results)
      await expect(bar(page, 'Beker')).toHaveAttribute('href', cup)
      // It has no European match, so the tab Europa opens all seasons (#2806).
      await expect(bar(page, 'Europa')).toHaveAttribute('href', '/wedstrijden/europa')
      await expect(bar(page, 'Tegenstanders')).toHaveAttribute('href', '/tegenstanders')
      await expect(bar(page, 'Zoeken')).toHaveAttribute('href', '/wedstrijden/zoeken')
      await expect(bar(page, 'Wedstrijden')).toHaveAttribute('aria-current', 'page')
    }
  })

  test('marks Zoeken as the current sub-page on the search for a match', async ({ page }) => {
    await page.goto('/wedstrijden/zoeken')

    await expect(bar(page, 'Zoeken')).toHaveAttribute('aria-current', 'page')
    await expect(bar(page, 'Wedstrijden')).toHaveAttribute('aria-current', 'true')
    await expect(menu(page).locator('[aria-current="page"]:visible')).toHaveCount(1)
  })

  test('marks a theme page as the current sub-page, and keeps the choice and the season', async ({ page }) => {
    await page.goto(`/wedstrijden/doelpunten/${slug}?competitie=eredivisie`)

    await expect(bar(page, 'Resultaten')).toHaveAttribute(
      'href',
      `/wedstrijden/resultaten/${slug}?competitie=eredivisie`,
    )
    await expect(bar(page, 'Verloop')).toHaveAttribute('href', `/wedstrijden/verloop/${slug}`)
    await expect(bar(page, 'Doelpunten')).toHaveAttribute('aria-current', 'page')
    await expect(bar(page, 'Tegenstanders')).toHaveAttribute('href', '/tegenstanders?competitie=eredivisie')
    await expect(bar(page, 'Wedstrijden')).toHaveAttribute('aria-current', 'true')
    await expect(menu(page).locator('[aria-current="page"]:visible')).toHaveCount(1)
  })

  test('keeps the choice on Tegenstanders, where the switch is, and takes no season along', async ({ page }) => {
    await page.goto('/tegenstanders?competitie=eredivisie')

    await expect(bar(page, 'Tegenstanders')).toHaveAttribute('href', '/tegenstanders?competitie=eredivisie')
    await expect(bar(page, 'Tegenstanders')).toHaveAttribute('aria-current', 'page')
    await expect(bar(page, 'Wedstrijden')).toHaveAttribute('aria-current', 'true')
    await expect(bar(page, 'Resultaten')).not.toHaveAttribute('aria-current', /.*/)
  })

  test('takes the season, and not the choice, to the links of the main menu', async ({ page }) => {
    await page.goto(`/wedstrijden/doelpunten/${slug}?competitie=eredivisie`)

    await expect(bar(page, 'Wedstrijden')).toHaveAttribute('href', `/wedstrijden/${slug}`)
    await expect(bar(page, 'Spelers')).toHaveAttribute('href', `/spelers/${slug}`)
  })

  test('takes the season from a theme page to Spelers, its themes and back', async ({ page }) => {
    await page.goto(`/wedstrijden/rondom/${slug}`)
    await bar(page, 'Spelers').click()
    await expect(page).toHaveURL(new RegExp(`/spelers/${slug}$`))

    // The bar of Spelers keeps the season on the themes that have one.
    await bar(page, 'Speeltijd').click()
    await expect(page).toHaveURL(new RegExp(`/spelers/speeltijd/${slug}$`))
    await bar(page, 'Wedstrijden').click()
    await expect(page).toHaveURL(new RegExp(`/wedstrijden/${slug}$`))
    await bar(page, 'Rondom').click()
    await expect(page).toHaveURL(new RegExp(`/wedstrijden/rondom/${slug}$`))
  })

  test('marks Spelers as the only current item on /spelers, with the bar of Spelers under the menu', async ({
    page,
  }) => {
    await page.goto('/spelers?competitie=eredivisie')

    await expect(menu(page).locator('[aria-current]')).toHaveCount(1)
    await expect(bar(page, 'Spelers')).toHaveAttribute('aria-current', 'page')
    await expect(menu(page).locator('.hf-navigation-bar').getByRole('link')).toHaveText([
      'Doelpunten',
      'Speeltijd',
      'Records',
      'Selecties',
      'Overzicht',
      'Zoeken',
    ])
    await expect(menu(page).getByRole('link', { name: 'Doelpunten' })).toHaveAttribute('href', '/spelers/doelpunten')
  })
})

test.describe('the menu and the bar of Wedstrijden with JavaScript', () => {
  test('does not repeat a choice that the page does not know', async ({ page }) => {
    const response = await page.goto('/tegenstanders?competitie=onzin')

    expect(response?.status()).toBe(404)
    await expect(bar(page, 'Tegenstanders')).toHaveAttribute('href', '/tegenstanders')
  })

  test('keeps the keyboard order of the menu and the bar on the next page', async ({ page }) => {
    await page.goto('/wedstrijden')
    await hydrated(page)

    const names = () => menu(page).getByRole('link').allTextContents()

    const withBar = ['Nieuws', 'Wedstrijden', ...barNames, 'Spelers', 'Fans', 'Forum']

    expect(await names()).toEqual(withBar)

    // The bar sits under Wedstrijden, so the keyboard goes from Wedstrijden through its links.
    await bar(page, 'Wedstrijden').focus()

    for (const name of barNames) {
      await page.keyboard.press('Tab')
      await expect(bar(page, name)).toBeFocused()
    }

    // A link of the menu loads a whole page (there is no next/link), so the focus starts at the
    // top, as it does after any link on the site.
    await bar(page, 'Tegenstanders').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/tegenstanders$/)
    await expect(bar(page, 'Tegenstanders')).toHaveAttribute('aria-current', 'page')

    expect(await names()).toEqual(withBar)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: /^sc Heerenveen Fansite/ })).toBeFocused()
  })
})

test.describe('the bar of Wedstrijden on a phone', () => {
  test.use({ viewport: { height: 844, width: 390 } })

  /** Whether the link is wholly inside the row of the bar that holds it. */
  const inView = (page: Page, name: string) =>
    bar(page, name).evaluate((link) => {
      const row = link.closest('.hf-navigation-bar')!.getBoundingClientRect()
      const box = link.getBoundingClientRect()

      return box.left >= row.left - 1 && box.right <= row.right + 1
    })

  test('starts at the first link, with the last two out of view', async ({ page }) => {
    await page.goto('/wedstrijden/verloop')
    await hydrated(page)

    await expect.poll(() => inView(page, 'Verloop')).toBe(true)
    expect(await inView(page, 'Tegenstanders')).toBe(false)
    expect(await inView(page, 'Zoeken')).toBe(false)
  })

  for (const [path, name] of [
    ['/wedstrijden/europa', 'Europa'],
    ['/tegenstanders', 'Tegenstanders'],
    ['/wedstrijden/zoeken', 'Zoeken'],
  ] as const) {
    test(`scrolls sideways to bring the current link ${name} into view, and not the page`, async ({ page }) => {
      await page.goto(path)
      await hydrated(page)

      await expect(bar(page, name)).toHaveAttribute('aria-current', 'page')
      await expect.poll(() => inView(page, name)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
})
