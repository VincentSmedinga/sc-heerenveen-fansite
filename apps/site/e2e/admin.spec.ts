import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { adminCookie, adminItems, doubtfulMailId } from './admin'
import { checkPage } from './check-page'

// Hides and shows a made-up item in the admin, as the editor of the global setup, once with
// JavaScript and once without. The forms are plain posts, so both have to work. The items sit
// on the source that is switched off (see admin.ts), so no other check reads them, and the
// checks here run one after the other because they change what they read.

test.describe.configure({ mode: 'serial' })

test.beforeEach(async ({ baseURL, context }) => {
  await context.addCookies([adminCookie(new URL(baseURL ?? '').hostname)])
})

/** The form of an item in the list: the one under its headline. */
const itemOf = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('link', { name: title }) })

for (const [name, javaScriptEnabled, title] of [
  ['with JavaScript', true, adminItems.withScript],
  ['without JavaScript', false, adminItems.withoutScript],
] as const) {
  test.describe(name, () => {
    test.use({ javaScriptEnabled })

    test(`hides an item with a reason and shows it again ${name}`, async ({ page }) => {
      await page.goto(`/beheer/berichten?q=${encodeURIComponent(title)}`)
      await expect(page.getByRole('link', { name: title })).toBeVisible()

      // No reason: the item stays, and the error is at the field, in the summary and in the
      // text.
      await itemOf(page, title)
        .getByRole('button', { name: `Verberg: ${title}` })
        .click()
      await expect(page.getByRole('heading', { name: 'Er is iets mis' })).toBeVisible()
      await expect(itemOf(page, title).getByText('Kies een reden.')).toBeVisible()
      await expect(itemOf(page, title).getByLabel('Reden', { exact: false }).first()).toHaveAttribute(
        'aria-invalid',
        'true',
      )
      if (javaScriptEnabled) {
        // axe is a script that runs in the page, so it can't check a page without JavaScript.
        expect(await checkPage(page)).toEqual([])

        // Anders opens the text field, and without a text the error is at that field, with
        // Anders still chosen and the field open.
        await itemOf(page, title).getByRole('combobox').selectOption({ label: 'Anders' })
        await expect(itemOf(page, title).getByLabel('Toelichting')).toBeVisible()
        await itemOf(page, title)
          .getByRole('button', { name: `Verberg: ${title}` })
          .click()
        await expect(itemOf(page, title).getByText('Schrijf een reden bij Anders.')).toBeVisible()
        await expect(itemOf(page, title).getByLabel('Toelichting')).toHaveAttribute('aria-invalid', 'true')
        await expect(itemOf(page, title).getByRole('combobox')).toHaveValue('anders')
        expect(await checkPage(page)).toEqual([])
      }

      // With a reason: the item is hidden, the page says when it is gone from the site, and the
      // search is kept. The item leaves the group on the site, so it is not in the list now.
      await itemOf(page, title).getByRole('combobox').selectOption({ label: 'Fout in het bericht' })
      await itemOf(page, title)
        .getByRole('button', { name: `Verberg: ${title}` })
        .click()
      await expect(page.getByRole('heading', { name: 'Verborgen' })).toBeVisible()
      await expect(page.getByText(`${title}. Staat binnen vijf minuten niet meer op de site.`)).toBeVisible()
      await expect(page.getByRole('link', { name: title })).toBeHidden()
      await expect(page.getByLabel('Zoeken')).toHaveValue(title)
      if (javaScriptEnabled) {
        // axe is a script that runs in the page, so it can't check a page without JavaScript.
        expect(await checkPage(page)).toEqual([])
      }

      // It is in the other group, with who hid it and why, and the search is kept there too.
      await page.getByRole('link', { exact: true, name: 'Niet op de site' }).click()
      await expect(page.getByRole('link', { exact: true, name: 'Niet op de site' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      await expect(page.getByLabel('Zoeken')).toHaveValue(title)
      await expect(itemOf(page, title).getByText('Reden: Fout in het bericht')).toBeVisible()
      await expect(itemOf(page, title).getByText(/door Redacteur\. Reden/)).toBeVisible()
      if (javaScriptEnabled) {
        expect(await checkPage(page)).toEqual([])
      }

      // Shown again: it goes back to the group on the site, and the page stays on the group it
      // was in.
      await itemOf(page, title)
        .getByRole('button', { name: `Toon weer: ${title}` })
        .click()
      await expect(page.getByRole('heading', { name: 'Weer getoond' })).toBeVisible()
      await expect(page.getByRole('link', { name: title })).toBeHidden()
      await page.getByRole('link', { exact: true, name: 'Op de site' }).click()
      await expect(itemOf(page, title).getByRole('button', { name: `Verberg: ${title}` })).toBeVisible()
      if (javaScriptEnabled) {
        // axe is a script that runs in the page, so it can't check a page without JavaScript.
        expect(await checkPage(page)).toEqual([])
      }
    })
  })
}

// The page of a mail about doubtful items (issue 2091), without JavaScript and with the
// keyboard: every button is a form that posts.
test.describe('the page of a mail about doubtful items without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('decides a line and all open lines with the keyboard, and takes it back', async ({ page }) => {
    const { mailFirst, mailSecond } = adminItems
    const press = (name: string) => page.getByRole('button', { exact: true, name }).press('Enter')
    const notice = (name: string) => page.getByRole('heading', { exact: true, level: 2, name })

    await page.goto(`/beheer/berichten/mail/${await doubtfulMailId()}`)

    await press(`Op de site zetten: ${mailFirst}`)
    await expect(notice('Op de site gezet')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alles op de site zetten (1 regel)' })).toBeVisible()

    await press(`Herstellen: ${mailFirst}`)
    await expect(notice('Teruggedraaid')).toBeVisible()

    await press('Alles niet plaatsen (2 regels)')
    await expect(page.getByText('2 regels niet geplaatst, 0 overgeslagen.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Alles / })).toHaveCount(0)

    await press(`Herstellen: ${mailFirst}`)
    await press(`Herstellen: ${mailSecond}`)
    await expect(page.getByRole('button', { name: 'Alles niet plaatsen (2 regels)' })).toBeVisible()
  })
})

test('leads from a link in the mail to the login page with its number', async ({ context, page }) => {
  await context.clearCookies()
  const mail = await doubtfulMailId()

  await page.goto(`/beheer/berichten/mail/${mail}`)

  await expect(page).toHaveURL(new RegExp(`/beheer/inloggen\\?twijfel=${mail}$`))
})

test('sends a visitor without a session to the login page', async ({ context, page }) => {
  await context.clearCookies()

  await page.goto('/beheer/berichten')

  await expect(page).toHaveURL(/\/beheer\/inloggen$/)
})
