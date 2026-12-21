import { expect, type Page, test } from '@playwright/test'

import { addPlayedPrediction, correctPlayedResult, removePlayedPrediction } from './admin'
import { checkPage } from './check-page'
import { sentMails } from './fake-mail'

// A supporter reads how each part of a match went after it has a result (#1449, #2272). The
// match is put in the database with the prediction, as the editors' result would be, because
// a supporter can only predict before the kick-off. The supporter predicted 1–1 at half-time
// and 3–1 at the end, and the match ended 1–0 at half-time and 2–1.

const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`

/** Makes an account with the code from the fake mail server, and stays logged in. */
async function signUp(page: Page) {
  const id = unique()
  const address = `punten-${id}@example.org`

  await page.goto('/fans/aanmelden')
  await page.getByLabel('Schermnaam').fill(`Punten ${id}`.slice(0, 20))
  await page.getByLabel('E-mailadres').fill(address)
  await page.getByRole('button', { name: 'Account maken' }).click()
  await expect(page).toHaveURL(/\/fans\/aanmelden\/verstuurd\?ref=/)
  await expect.poll(() => sentMails().filter((mail) => mail.includes(`To: ${address}`)).length).toBe(1)

  const mail = sentMails().find((one) => one.includes(`To: ${address}`)) ?? ''

  await page.getByLabel('Code uit de mail').fill(/^(\d{6})$/m.exec(mail)?.[1] ?? '')
  await page.getByRole('button', { name: 'Doorgaan' }).click()
  await expect(page).toHaveURL(/\/fans\?welkom=1$/)

  return address
}

test('shows how each part of a played match went, and corrects it when the result is corrected', async ({ page }) => {
  const address = await signUp(page)
  const matchId = await addPlayedPrediction(address, `Punten ${unique()}`)

  try {
    // The game page has the way to the page with the predictions, in the card "Je punten".
    await page.goto('/fans/foarsizzing')
    await page.getByRole('link', { name: 'Al je voorspellingen' }).first().click()
    await expect(page).toHaveURL(/\/fans\/foarsizzing\/je-voorspellingen$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Je voorspellingen' })).toBeVisible()

    // The page shows this season; the match is from an earlier one, so the link to the earlier
    // seasons brings it.
    await page.getByRole('link', { name: 'Eerdere seizoenen' }).click()
    await expect(page).toHaveURL(/\/fans\/foarsizzing\/je-voorspellingen\?alle=ja$/)

    // Rust: one number right. Eind: the outcome right, with a number as well. Each says it in
    // words, with its points, and the match has the total.
    const list = page.getByRole('list', { name: 'Per wedstrijd' })

    await expect(list.getByText('Eén getal goed')).toBeVisible()
    await expect(list.getByText('Uitslag goed')).toBeVisible()
    await expect(list.getByText('+17', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Zo lees je het' })).toBeVisible()
    await checkPage(page)

    // A corrected score corrects the points at once: 3–1 against 2–2 gives nothing.
    await correctPlayedResult(matchId, 2, 2)
    await page.goto('/fans/foarsizzing/je-voorspellingen?alle=ja')
    await expect(list.getByText('Niets goed')).toBeVisible()
    // The two points of the Rust line are also the total of the match.
    await expect(list.getByText('+2', { exact: true })).toHaveCount(2)
  } finally {
    await removePlayedPrediction(matchId)
  }
})

test('sends a visitor without an account to log in and back to the page', async ({ page }) => {
  await page.goto('/fans/foarsizzing/je-voorspellingen')
  await expect(page).toHaveURL(/\/fans\/inloggen\?terug=%2Ffans%2Ffoarsizzing%2Fje-voorspellingen$/)
})
