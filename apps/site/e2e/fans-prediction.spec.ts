import { expect, type Locator, type Page, test } from '@playwright/test'

import { forgetSignUps } from './admin'
import { checkPage } from './check-page'
import { sentMails } from './fake-mail'

// A supporter predicts the half-time and the full-time score of the matches to come (#1447,
// #1907). The made-up data has a match that began an hour ago (the live report, Testdorp
// FC), and then three to come: Proefstad SV in three days, SV Proefdorp in five, and Nepstad
// Rangers without a known kick-off. The page shows the first as closed, and under it a card for
// each of the three: the form of Proefstad SV in its card, the one of SV Proefdorp behind
// "Voorspellen", and none for Nepstad Rangers yet. Each test makes an account of its own, so a
// second run finds no prediction that is there already.

const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`

/** The code of the last mail to one address, once the site has handed it over. */
async function codeTo(address: string, count: number) {
  await expect.poll(() => sentMails().filter((mail) => mail.includes(`To: ${address}`)).length).toBe(count)

  const mail = sentMails().findLast((one) => one.includes(`To: ${address}`)) ?? ''

  return /^(\d{6})$/m.exec(mail)?.[1] ?? ''
}

// The words for a screen reader after "Volgende wedstrijd" and the buttons are in an element of
// their own, so the browser puts a space before them: "Volgende wedstrijd : Proefstad SV".

/** The card of the first match to come, with its form in the card. */
const nextCard = (page: Page) => page.getByRole('region', { name: /^Volgende wedstrijd ?: Proefstad SV$/ })

/** The card of the second match to come, with its form behind the button Voorspellen. */
const secondCard = (page: Page) => page.getByRole('region', { name: 'Daarna: SV Proefdorp' })

/** Opens the page with the form of the first match to come. */
async function openForm(page: Page) {
  await page.goto('/fans/prognose')
}

/** Opens the form of the second match to come, which stands behind the button Voorspellen. */
async function openSecondForm(page: Page) {
  await page.goto('/fans/prognose')
  await secondCard(page).locator('summary').click()
}

/** Makes an account with the code from the fake mail server, and stays logged in. */
async function signUp(page: Page) {
  await forgetSignUps()

  const id = unique()
  const address = `voorspel-${id}@example.org`

  await page.goto('/fans/aanmelden')
  await page.getByLabel('Schermnaam').fill(`Voorspel ${id}`.slice(0, 20))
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

const field = (card: Locator, row: 'Eindstand' | 'Ruststand', club: string) =>
  card.getByRole('textbox', { name: `${row} ${club}` })

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('predicts two matches, reads the notice of each, and changes a prediction', async ({ page }) => {
    await signUp(page)
    await openForm(page)

    const next = nextCard(page)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prognose')
    await expect(next.getByRole('button', { name: 'Voorspelling opslaan' })).toBeVisible()

    await field(next, 'Ruststand', 'sc Heerenveen').fill('1')
    await field(next, 'Ruststand', 'Proefstad SV').fill('0')
    await field(next, 'Eindstand', 'sc Heerenveen').fill('2')
    await field(next, 'Eindstand', 'Proefstad SV').fill('1')
    await next.getByRole('button', { name: 'Voorspelling opslaan' }).click()

    await expect(
      next.getByText('Je voorspelling staat. Rust 1–0, eind 2–1. Je kunt hem wijzigen tot de aftrap.'),
    ).toBeVisible()
    await expect(next.getByRole('button', { name: 'Wijziging opslaan' })).toBeVisible()

    // The second match has a form of its own, behind the button, away from home.
    await openSecondForm(page)

    const second = secondCard(page)

    await field(second, 'Ruststand', 'SV Proefdorp').fill('0')
    await field(second, 'Ruststand', 'sc Heerenveen').fill('2')
    await field(second, 'Eindstand', 'SV Proefdorp').fill('1')
    await field(second, 'Eindstand', 'sc Heerenveen').fill('3')
    await second.getByRole('button', { name: 'Voorspelling opslaan' }).click()

    // The page came back with the fold of the second match open and its notice in it.
    await expect(second.getByText('Je voorspelling staat. Rust 0–2, eind 1–3.')).toBeVisible()
    await expect(next.getByText('Je voorspelling staat.')).toHaveCount(0)

    // Each form keeps what was predicted, also on a new visit.
    await openSecondForm(page)
    await expect(field(next, 'Eindstand', 'sc Heerenveen')).toHaveValue('2')
    await expect(field(second, 'Eindstand', 'sc Heerenveen')).toHaveValue('3')
    await field(next, 'Eindstand', 'sc Heerenveen').fill('3')
    await next.getByRole('button', { name: 'Wijziging opslaan' }).click()

    await expect(next.getByText('Je voorspelling is gewijzigd. Rust 1–0, eind 3–1.')).toBeVisible()
  })

  test('logs in on the page itself: the fold stays open after an error, and the code leads back', async ({ page }) => {
    const address = await signUp(page)

    await page.context().clearCookies()
    await openSecondForm(page)

    const second = secondCard(page)

    await second.getByRole('button', { name: 'Stuur me een link' }).click()

    // The page came back with the error, and the fold of the second match is open.
    await expect(page).toHaveURL(/\/fans\/prognose$/)
    await expect(second.getByRole('region', { name: 'Kijk nog even naar 1 ding' }).getByRole('link')).toHaveText([
      'Vul je e-mailadres in.',
    ])
    await expect(page.getByRole('region', { name: 'Kijk nog even naar 1 ding' })).toHaveCount(1)
    await expect(second.getByLabel('E-mailadres')).toBeVisible()

    await second.getByLabel('E-mailadres').fill(address)
    await second.getByRole('button', { name: 'Stuur me een link' }).click()
    await expect(page).toHaveURL(/\/fans\/inloggen\/verstuurd\?ref=.*terug=%2Ffans%2Fprognose/)
    await page.getByLabel('Code uit de mail').fill(await codeTo(address, 2))
    await page.getByRole('button', { name: 'Doorgaan' }).click()
    await expect(page).toHaveURL(/\/fans\/prognose$/)
  })

  test('shows an error at the field that is empty, and keeps the other numbers', async ({ page }) => {
    await signUp(page)
    await openForm(page)

    const next = nextCard(page)

    await field(next, 'Ruststand', 'sc Heerenveen').fill('1')
    await field(next, 'Ruststand', 'Proefstad SV').fill('0')
    await field(next, 'Eindstand', 'sc Heerenveen').fill('2')
    await next.getByRole('button', { name: 'Voorspelling opslaan' }).click()

    // The three numbers that were filled in are still in the form.
    await expect(field(next, 'Ruststand', 'sc Heerenveen')).toHaveValue('1')
    await expect(field(next, 'Ruststand', 'Proefstad SV')).toHaveValue('0')
    await expect(field(next, 'Eindstand', 'sc Heerenveen')).toHaveValue('2')
    await expect(field(next, 'Eindstand', 'Proefstad SV')).toHaveValue('')

    const summary = next.getByRole('region', { name: 'Er ontbreekt nog iets' })

    await expect(summary.getByRole('link')).toHaveText(['Vul de goals van Proefstad SV bij de eindstand in.'])
    await expect(page.getByText('Je voorspelling staat.')).toHaveCount(0)

    // Nothing was stored: a new visit has an empty form.
    await openForm(page)
    await expect(field(next, 'Eindstand', 'sc Heerenveen')).toHaveValue('')
  })
})

test('shows a visitor a card for each match to come, with the way in', async ({ page }) => {
  await page.goto('/fans/prognose')

  // The match that began is closed, above the three to come, each with a heading of its own.
  await expect(page.getByRole('heading', { level: 2, name: /^(Volgende wedstrijd|Daarna)/ })).toHaveText([
    'Volgende wedstrijd: Testdorp FC',
    'Volgende wedstrijd: Proefstad SV',
    'Daarna: SV Proefdorp',
    'Daarna: Nepstad Rangers',
  ])
  await expect(page.getByText('Gesloten')).toBeVisible()
  await expect(nextCard(page).getByText('Log in om te voorspellen.')).toBeVisible()

  // The way in of the second match stands behind its button, which names the match.
  const button = secondCard(page).locator('summary')

  await expect(button).toHaveAccessibleName(/^Voorspellen ?, SV Proefdorp$/)
  await button.click()
  await expect(secondCard(page).getByText('Log in om te voorspellen.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Daarna: Nepstad Rangers' })).toContainText(
    'Zodra de aftrap bekend is, kun je hier voorspellen.',
  )
  await expect(page.getByRole('textbox', { name: 'Ruststand sc Heerenveen' })).toHaveCount(0)
  await checkPage(page)
})

test('predicts two matches with the forms of the page, with the focus on the summary or the notice', async ({
  page,
}) => {
  await signUp(page)
  await page.goto('/fans/prognose')

  // The match that began is closed, without a prediction; the next one is open under it.
  await expect(page.getByText('De wedstrijd is begonnen. Na de rust zie je je eerste punten.')).toBeVisible()
  await expect(page.getByText('Je hebt niet voorspeld.')).toBeVisible()

  const next = nextCard(page)

  await next.getByRole('button', { name: 'Voorspelling opslaan' }).click()

  const summary = next.getByRole('region', { name: 'Er ontbreekt nog iets' })

  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveCount(4)
  await summary.getByRole('link').first().click()
  await expect(field(next, 'Ruststand', 'sc Heerenveen')).toBeFocused()

  await field(next, 'Ruststand', 'sc Heerenveen').fill('0')
  await field(next, 'Ruststand', 'Proefstad SV').fill('0')
  await field(next, 'Eindstand', 'sc Heerenveen').fill('1')
  await field(next, 'Eindstand', 'Proefstad SV').fill('1')
  await next.getByRole('button', { name: 'Voorspelling opslaan' }).click()

  // After a save the focus goes to the notice of that card.
  const notice = next.getByText('Je voorspelling staat. Rust 0–0, eind 1–1.')

  await expect(notice).toBeVisible()
  await expect(notice).toBeFocused()

  // The second match, behind its button, with a notice of its own.
  const second = secondCard(page)

  await second.locator('summary').click()
  await field(second, 'Ruststand', 'SV Proefdorp').fill('1')
  await field(second, 'Ruststand', 'sc Heerenveen').fill('1')
  await field(second, 'Eindstand', 'SV Proefdorp').fill('1')
  await field(second, 'Eindstand', 'sc Heerenveen').fill('2')
  await second.getByRole('button', { name: /^Voorspelling opslaan ?, SV Proefdorp$/ }).click()

  const secondNotice = second.getByText('Je voorspelling staat. Rust 1–1, eind 1–2.')

  await expect(secondNotice).toBeFocused()
  await expect(next.getByText('Je voorspelling staat. Rust 0–0, eind 1–1.')).toBeVisible()
  await checkPage(page)
})
