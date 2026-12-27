import { expect, type Page, test } from '@playwright/test'

// The button "Toon alle" (#1690) hides rows with CSS where script is on, which the unit tests
// cannot see. The list of head coaches under the chart of Historie has more than five in the
// made-up data, and its button is there on a phone only.

const path = '/wedstrijden/historie'
const phone = { height: 800, width: 390 }

const card = (page: Page) => page.getByRole('region', { name: 'Onze plek per seizoen' })
const button = (page: Page) => card(page).locator('.hf-show-all-button')

/** Opens the page on a phone, with the fold that holds the list open. */
async function openList(page: Page) {
  await page.setViewportSize(phone)
  await page.goto(path)
  await card(page).locator('summary').click()
}

/** How many head coaches the list has, and how many of them show. */
async function rows(page: Page) {
  const all = card(page).locator('.hf-player-list-row')

  return { all: await all.count(), shown: await all.filter({ visible: true }).count() }
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('shows every head coach and no button', async ({ page }) => {
    await openList(page)

    const { all, shown } = await rows(page)

    expect(all).toBeGreaterThan(5)
    expect(shown).toBe(all)
    await expect(button(page)).toBeHidden()
  })
})

test('shows five, the rest on the button, and keeps the focus in view', async ({ page }) => {
  await openList(page)

  const { all } = await rows(page)

  expect((await rows(page)).shown).toBe(5)
  await expect(button(page)).toHaveText(`Toon alle ${all} hoofdtrainers`)

  // Retries until the page has hydrated and the button listens.
  await expect(async () => {
    await button(page).click()
    await expect(button(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 1000 })
  }).toPass()
  expect((await rows(page)).shown).toBe(all)
  await expect(button(page)).toHaveText('Toon minder')

  // A low window, with the button at its top edge: closing takes the rows above it away.
  await page.setViewportSize({ height: 300, width: phone.width })
  await button(page).evaluate((element) => element.scrollIntoView({ block: 'start' }))
  await button(page).press('Enter')

  expect((await rows(page)).shown).toBe(5)
  await expect(button(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(button(page)).toBeFocused()
  await expect(button(page)).toBeInViewport()
})
