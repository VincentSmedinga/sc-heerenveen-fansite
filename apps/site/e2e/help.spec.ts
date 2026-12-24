import { expect, test } from '@playwright/test'

import { checkPage } from './check-page'
import { sentMails } from './fake-mail'

const mailsWith = (marker: string) => sentMails().filter((mail) => mail.includes(marker))

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('leads from the line above the footer to Help mee, and mails the message with the page', async ({ page }) => {
    await page.goto('/wedstrijden/beker')
    await page.getByRole('link', { name: 'Weet je meer? Help mee' }).click()

    await expect(page).toHaveURL(/\/meehelpen\?pagina=%2Fwedstrijden%2Fbeker$/)
    await page.getByLabel('Wat weet je?').fill('Een verhaal. help-zonder-javascript')
    await page.getByLabel('Naam').fill('Jan Jansen')
    await page.getByRole('button', { name: 'Stuur naar de redactie' }).click()

    await expect(page).toHaveURL(/\/meehelpen\/verstuurd\?pagina=%2Fwedstrijden%2Fbeker$/)
    await expect(page.getByRole('link', { name: 'de pagina' })).toHaveAttribute('href', '/wedstrijden/beker')

    const [mail, ...others] = mailsWith('help-zonder-javascript')

    expect(others).toEqual([])
    expect(mail).toMatch(/^To: fansite@heerenveen\.org$/m)
    expect(mail).toContain('Naam: Jan Jansen')
    expect(mail).not.toMatch(/^Reply-To:/m)
    expect(await page.context().cookies()).toEqual([])

    await page.reload()
    expect(mailsWith('help-zonder-javascript')).toHaveLength(1)
  })
})

test('shows an error in the summary with the focus, in the warm card, and passes the check', async ({ page }) => {
  await page.goto('/meehelpen')
  await page.getByRole('button', { name: 'Stuur naar de redactie' }).click()

  await expect(page.getByRole('region', { name: 'Er is iets mis' })).toBeFocused()
  await checkPage(page)
})

// Only a browser applies the rule that turns the line off (`:has`).
test('has no line on "niet gevonden", also at an address that looks like a page', async ({ page }) => {
  for (const path of ['/bestaat-niet', '/spelers/niemand-van-toen']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pagina niet gevonden')
    await expect(page.getByRole('link', { name: 'Weet je meer? Help mee' })).toBeHidden()
  }
})
