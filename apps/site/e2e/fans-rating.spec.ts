import { ratingStartDate } from '@fansite/db/rating-start'
import { expect, type Page, test } from '@playwright/test'

import { addRatingMatch, ratingCoach, ratingPlayers } from './admin'
import { checkPage } from './check-page'
import { sentMails } from './fake-mail'

// A supporter gives the players of the last match a grade (#1470), from 3 to 9½ (#1956). The
// match is put in the database with a finished report of three players, because the made-up
// data has no played match that is the last one. The account is made older than the match by
// the same helper. Each test makes an account of its own.

// The last match played is one for the whole database, so the tests of this file run one after
// the other, in one worker.
test.describe.configure({ mode: 'serial' })

// Útblinker counts only matches from 1 January 2027 (#2340), and the match of these tests is
// played ten minutes ago, on the real clock of the server. Until that day no such match can be
// rated, so the tests wait for it: the unit tests cover the start itself.
test.skip(Date.now() < Date.parse(`${ratingStartDate}T00:00:00Z`), `Útblinker starts on ${ratingStartDate}`)

const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`

/** Makes an account with the code from the fake mail server, and stays logged in. */
async function signUp(page: Page) {
  const id = unique()
  const address = `cijfers-${id}@example.org`

  await page.goto('/fans/aanmelden')
  await page.getByLabel('Schermnaam').fill(`Cijfers ${id}`.slice(0, 20))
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

const scale = (page: Page, player: string) => page.getByRole('group', { name: `Cijfer voor ${player}` })

// The radio button covers its whole button and is invisible, so the check goes to it and not to
// the number on it.
const give = (page: Page, player: string, grade: number) =>
  scale(page, player)
    .getByRole('radio', { exact: true, name: String(grade) })
    .check()

/** "+½" of a player or the coach (issue 1956): a checkbox named after them. */
const half = (page: Page, player: string) =>
  scale(page, player).getByRole('checkbox', { name: `+½ voor ${player.replace(/^trainer /, '')}` })

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('gives grades with a half, refuses a gap and "+½" alone, keeps the other grades, and changes them', async ({
    page,
  }) => {
    const address = await signUp(page)
    const remove = await addRatingMatch(address)

    try {
      await page.goto('/fans/utblinker')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Útblinker')
      await expect(page.getByRole('heading', { level: 2, name: 'Geef je cijfers' })).toBeVisible()
      await expect(page.getByText('Cijferploeg')).toBeVisible()
      await expect(page.getByText('te gaan')).toHaveCount(0)

      // A gap: the middle player has only "+½", which is no grade. The other two stay, with
      // their halves, and nothing is stored.
      await give(page, ratingPlayers[0], 7)
      await half(page, ratingPlayers[0]).check()
      await give(page, ratingPlayers[2], 3)
      await half(page, ratingPlayers[1]).check()
      await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

      const summary = page.getByRole('region', { name: 'Nog 1 cijfer' })

      await expect(summary.getByRole('link')).toHaveText(['Kies ook een heel cijfer voor Cijfer Keeper.'])
      await expect(scale(page, ratingPlayers[1])).toContainText('Alleen +½ is geen cijfer.')
      await expect(page.getByText('Je andere cijfers staan nog ingevuld.')).toBeVisible()
      await expect(scale(page, ratingPlayers[0]).getByRole('radio', { name: '7' })).toBeChecked()
      await expect(half(page, ratingPlayers[0])).toBeChecked()
      await expect(half(page, ratingPlayers[1])).toBeChecked()
      await expect(scale(page, ratingPlayers[2]).getByRole('radio', { exact: true, name: '3' })).toBeChecked()
      await expect(page.getByText('Je kunt ze wijzigen tot')).toBeVisible()

      // With "+½" still on, 9 makes 9½, the highest grade.
      await give(page, ratingPlayers[1], 9)
      await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

      // After the save the supporter sees only the own grades, with no average before the
      // window closes, not the form.
      await expect(page.getByText('Je kunt ze wijzigen tot')).toBeVisible()
      await expect(page.getByRole('table', { name: 'Jouw cijfers' })).toBeVisible()
      await expect(page.getByRole('columnheader', { name: 'Jij' })).toBeVisible()
      await expect(page.getByRole('columnheader', { name: 'Gem' })).toHaveCount(0)
      await expect(page.getByText('nog te weinig cijfers')).toHaveCount(0)
      await expect(page.getByRole('radio')).toHaveCount(0)
      await expect(
        page.getByRole('table', { name: 'Jouw cijfers' }).getByRole('row', { name: /Keeper/ }),
      ).toContainText('9½')

      // Wijzigen shows the form with the grades that were stored, the halves included.
      await page.getByRole('link', { name: 'Wijzigen' }).click()
      await expect(scale(page, ratingPlayers[1]).getByRole('radio', { name: '9' })).toBeChecked()
      await expect(half(page, ratingPlayers[1])).toBeChecked()
      await expect(half(page, ratingPlayers[2])).not.toBeChecked()
      await give(page, ratingPlayers[1], 4)
      await half(page, ratingPlayers[1]).uncheck()
      await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

      const keeper = page.getByRole('table', { name: 'Jouw cijfers' }).getByRole('row', { name: /Keeper/ })

      await expect(keeper).toContainText('4')
      await expect(keeper).not.toContainText('½')
    } finally {
      await remove()
    }
  })
})

test('also rates the head coach of the match, who is the last group and a row after the players', async ({ page }) => {
  const address = await signUp(page)
  const remove = await addRatingMatch(address, { coach: true })

  try {
    await page.goto('/fans/utblinker')
    await expect(page.getByText('Nog 4 van 4 te gaan')).toBeVisible()
    await expect(scale(page, `trainer ${ratingCoach}`).getByText('Trainer', { exact: true })).toBeVisible()
    await give(page, ratingPlayers[0], 6)
    await give(page, ratingPlayers[1], 7)
    await give(page, ratingPlayers[2], 8)
    await expect(page.getByText('Nog 1 van 4 te gaan')).toBeVisible()
    await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

    const summary = page.getByRole('region', { name: 'Nog 1 cijfer' })

    await expect(summary.getByRole('link')).toHaveText([`Geef ${ratingCoach} een cijfer.`])
    await checkPage(page)
    await give(page, `trainer ${ratingCoach}`, 5)
    await half(page, `trainer ${ratingCoach}`).check()
    await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

    const rows = page.getByRole('table', { name: 'Jouw cijfers' }).getByRole('row')

    // Only a screen reader gets the word, after the name: "Naam, trainer".
    await expect(rows.last()).toContainText(`${ratingCoach}, trainer`)
    await expect(rows.last()).toContainText('5½')
    await checkPage(page)
  } finally {
    await remove()
  }
})

test('shows a visitor the way in and no form', async ({ page }) => {
  const address = await signUp(page)
  const remove = await addRatingMatch(address)

  try {
    await page.context().clearCookies()
    await page.goto('/fans/utblinker')
    await expect(page.getByRole('button', { name: 'Stuur me een link' })).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Maak een account' })).toBeVisible()
    await checkPage(page)
  } finally {
    await remove()
  }
})

test('counts the grades that are left, and puts the focus on the summary after a gap', async ({ page }) => {
  const address = await signUp(page)
  const remove = await addRatingMatch(address)

  try {
    await page.goto('/fans/utblinker')
    await expect(page.getByText('Nog 3 van 3 te gaan')).toBeVisible()
    await checkPage(page)
    await give(page, ratingPlayers[0], 6)
    await expect(page.getByText('Nog 2 van 3 te gaan')).toBeVisible()
    // "+½" alone is no grade, so the counter stays (issue 1956).
    await half(page, ratingPlayers[1]).check()
    await expect(page.getByText('Nog 2 van 3 te gaan')).toBeVisible()
    await page.getByRole('button', { name: 'Cijfers opslaan' }).click()

    const summary = page.getByRole('region', { name: 'Nog 2 cijfers' })

    await expect(summary).toBeFocused()
    await expect(summary.getByRole('link')).toHaveCount(2)
    await summary.getByRole('link').first().click()
    await expect(scale(page, ratingPlayers[1]).getByRole('radio').first()).toBeFocused()
    await expect(scale(page, ratingPlayers[0]).getByRole('radio', { name: '6' })).toBeChecked()
    await checkPage(page)

    await give(page, ratingPlayers[1], 8)
    await give(page, ratingPlayers[2], 9)
    await page.getByRole('button', { name: 'Cijfers opslaan' }).click()
    await expect(page.getByRole('table', { name: 'Jouw cijfers' })).toBeVisible()
    await checkPage(page)
  } finally {
    await remove()
  }
})
