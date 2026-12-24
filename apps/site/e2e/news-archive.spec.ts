import { expect, type Page, test } from '@playwright/test'

import { checkPage } from './check-page'

// The sources of the filter on /nieuws are checkboxes in a form. A unit test can't see what the
// browser sends or where it goes: the addresses of a choice, the button without JavaScript,
// that with it a box applies at once without loading the page again, that a keyboard can use
// the group, and that a choice starts at the first page. None of the made-up sources is
// Leeuwarder Courant or Omrop Fryslân, so all of them are in "Meer bronnen".
const group = (page: Page) => page.getByRole('group', { name: 'Bronnen' })
const more = (page: Page) => group(page).locator('details')

// Opens "Meer bronnen", unless the page opened it because a source in it is chosen.
async function openMore(page: Page) {
  if ((await more(page).getAttribute('open')) === null) {
    await more(page).locator('summary').click()
  }
}

test.describe('the sources on /nieuws without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('are unchecked, and the button Toon sends the checked ones to an address that can be shared', async ({
    page,
  }) => {
    await page.goto('/nieuws')
    await openMore(page)

    await expect(group(page).getByRole('checkbox')).toHaveCount(3)
    await expect(group(page).getByRole('checkbox', { checked: true })).toHaveCount(0)
    await expect(page.getByRole('button', { exact: true, name: 'Toon' })).toBeVisible()

    await group(page).getByRole('checkbox', { name: 'Testkrant' }).check()
    await group(page).getByRole('checkbox', { name: 'Proefnieuws' }).check()
    // Nothing changes until the button is pressed.
    await expect(page).toHaveURL(/\/nieuws$/)
    await page.getByRole('button', { exact: true, name: 'Toon' }).click()

    // The addresses follow the order of the form, which is the order of the list.
    await expect(page).toHaveURL(/\/nieuws\?bron=proefnieuws&bron=testkrant$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nieuws van Proefnieuws en Testkrant')
    await expect(group(page).getByRole('checkbox', { checked: true })).toHaveCount(2)
    await expect(page.getByText('Voorbeeldkrant, met dank aan de redactie')).toHaveCount(1)
  })

  test('with one source checked shows the name of the source on no line and in the heading', async ({ page }) => {
    await page.goto('/nieuws')
    await openMore(page)
    await group(page).getByRole('checkbox', { name: 'Testkrant' }).check()
    await page.getByRole('button', { exact: true, name: 'Toon' }).click()

    await expect(page).toHaveURL(/\/nieuws\?bron=testkrant$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nieuws van Testkrant')
    // The name is in the heading, the title and the label of the checkbox. On each line it is
    // only there for a screen reader.
    const lines = page.locator('main .hf-news-item-meta')

    await expect(lines.locator('span:not(.hf-visually-hidden)', { hasText: 'Testkrant' })).toHaveCount(0)
    await expect(lines.locator('.hf-visually-hidden', { hasText: 'Testkrant' })).not.toHaveCount(0)
    await expect(page).toHaveTitle(/^Nieuws van Testkrant/)
  })

  test('with every source checked is the page of all sources, and the pagination has no source', async ({ page }) => {
    await page.goto('/nieuws')
    await openMore(page)
    for (const name of ['Proefnieuws', 'Testkrant', 'Voorbeeldkrant, met dank aan de redactie']) {
      await group(page).getByRole('checkbox', { name }).check()
    }
    await page.getByRole('button', { exact: true, name: 'Toon' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nieuws')
    await expect(page).toHaveTitle(/^Nieuws( |$|\||–)/)
    await expect(page.getByRole('link', { name: 'Volgende' })).toHaveAttribute('href', '/nieuws?pagina=2')
  })

  test('has a choice that starts at the first page again, and a pagination that keeps the choice', async ({ page }) => {
    await page.goto('/nieuws?bron=proefnieuws&bron=testkrant&pagina=2')
    await page.getByRole('link', { name: 'Vorige' }).click()
    await expect(page).toHaveURL(/\/nieuws\?bron=proefnieuws&bron=testkrant$/)

    await page.getByRole('link', { name: 'Volgende' }).click()
    await expect(page).toHaveURL(/\/nieuws\?bron=proefnieuws&bron=testkrant&pagina=2$/)

    await openMore(page)
    await group(page).getByRole('checkbox', { name: 'Proefnieuws' }).uncheck()
    await page.getByRole('button', { exact: true, name: 'Toon' }).click()

    await expect(page).toHaveURL(/\/nieuws\?bron=testkrant$/)
  })
})

test.describe('the sources on /nieuws with JavaScript', () => {
  // A marker on the window is gone after a new load of the page.
  const mark = (page: Page) =>
    page.evaluate(() => {
      ;(window as unknown as { marker?: boolean }).marker = true
    })
  const marked = (page: Page) => page.evaluate(() => (window as unknown as { marker?: boolean }).marker)

  test('apply a tick at once, without loading or moving the page, and keep the focus and the fold', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 500, width: 390 })
    await page.goto('/nieuws')
    await expect(page.getByRole('button', { exact: true, name: 'Toon' })).toHaveCount(0)
    await openMore(page)
    await mark(page)

    const box = group(page).getByRole('checkbox', { name: 'Testkrant' })

    await box.scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    await box.check()

    await expect(page).toHaveURL(/\/nieuws\?bron=testkrant$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nieuws van Testkrant')
    await expect(page).toHaveTitle(/^Nieuws van Testkrant/)
    await expect(page.getByRole('status')).toHaveText('De lijst is bijgewerkt: Nieuws van Testkrant.')
    await expect(box).toBeFocused()
    await expect(more(page)).toHaveAttribute('open', '')
    expect(await marked(page)).toBe(true)
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
  })

  test('start at page 1 again, and follow Back', async ({ page }) => {
    await page.goto('/nieuws?pagina=2')
    await openMore(page)
    await group(page).getByRole('checkbox', { name: 'Testkrant' }).check()
    await expect(page).toHaveURL(/\/nieuws\?bron=testkrant$/)

    await page.goBack()

    await expect(page).toHaveURL(/\/nieuws\?pagina=2$/)
    await expect(group(page).getByRole('checkbox', { name: 'Testkrant' })).not.toBeChecked()
  })

  test('can be reached and used with the keyboard alone: Enter on the fold, Tab to a box, Space', async ({ page }) => {
    await page.goto('/nieuws')
    await more(page).locator('summary').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')

    await expect(page).toHaveURL(/\/nieuws\?bron=proefnieuws$/)
    await expect(group(page).getByRole('checkbox', { name: 'Proefnieuws' })).toBeFocused()

    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')

    await expect(page).toHaveURL(/\/nieuws\?bron=proefnieuws&bron=testkrant$/)
  })

  test('are checked as the address says, with the fold open, and pass the accessibility check', async ({ page }) => {
    await page.goto('/nieuws?bron=testkrant&bron=voorbeeldkrant')

    await expect(more(page)).toHaveAttribute('open', '')
    await expect(group(page).getByRole('checkbox', { name: 'Proefnieuws' })).not.toBeChecked()
    await expect(group(page).getByRole('checkbox', { name: 'Testkrant' })).toBeChecked()
    await expect(group(page).getByRole('checkbox', { name: /^Voorbeeldkrant/ })).toBeChecked()
    expect(await checkPage(page)).toEqual([])
  })
})
