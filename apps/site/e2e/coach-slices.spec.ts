import { type BarChartSliceStep, barChartSliceSteps } from '@fansite/design-system'
import { expect, type Page, test } from '@playwright/test'

import { plotWidths } from '../src/name-plots'
import { textSpacing } from './check-page'

// The head coaches slice the chart Onze plek per seizoen, and the rows of their names are
// worked out on the server for the plot at the smallest width of each step of the chart (see
// src/name-plots.ts and src/nameRows.ts). That only holds while the layout of the chart gives
// the plot those widths, and while the names, in the real font, stay clear of each other, also
// with the text size of the browser at 200% and with the text spacing of WCAG 1.4.12. The unit
// tests can't see either.

const path = '/wedstrijden/historie'

const card = (page: Page) => page.getByRole('region', { name: 'Onze plek per seizoen' })
const list = (page: Page) => card(page).locator('.hf-player-list-row')
const button = (page: Page) => card(page).locator('.hf-show-all-button')

/** Puts the chart at a width of its own, in rem, and gives the width of its plot. */
async function plotAt(page: Page, rem: number) {
  return page.evaluate((width) => {
    const chart = document.querySelector<HTMLElement>('.hf-bar-chart')!

    chart.style.inlineSize = `${width}rem`
    chart.style.maxInlineSize = 'none'

    return document.querySelector('.hf-bar-chart-plot')!.getBoundingClientRect().width
  }, rem)
}

/** The names that show, each inside the plot and clear of the others in its row. */
async function problemsWithNames(page: Page) {
  return page.evaluate(() => {
    const plot = document.querySelector('.hf-bar-chart-plot')!.getBoundingClientRect()
    const names = [...document.querySelectorAll('.hf-bar-chart-name')]
      .filter((name) => getComputedStyle(name).display !== 'none')
      .map((name) => ({ box: name.getBoundingClientRect(), text: name.textContent }))
    const problems: string[] = []

    for (const [index, one] of names.entries()) {
      if (one.box.left < plot.left - 0.5 || one.box.right > plot.right + 0.5) {
        problems.push(`${one.text} is outside the plot`)
      }

      for (const other of names.slice(index + 1)) {
        const sameRow = Math.abs(one.box.top - other.box.top) < 1
        const clear = one.box.right + 3 <= other.box.left || other.box.right + 3 <= one.box.left

        if (sameRow && !clear) {
          problems.push(`${one.text} touches ${other.text}`)
        }
      }
    }

    return { problems, shown: names.length }
  })
}

/** The surname of the current head coach, who is first in the list under the chart. */
const currentCoach = (page: Page) => list(page).first().locator('.hf-player-name-surname')

/** Every name is inside the plot and clear of the others, the current head coach among them. */
async function expectNames(page: Page) {
  const { problems, shown } = await problemsWithNames(page)
  const surname = await currentCoach(page).textContent()

  expect(shown).toBeGreaterThan(0)
  expect(problems).toEqual([])
  await expect(page.locator('.hf-bar-chart-name').filter({ hasText: surname! })).toBeVisible()
}

/**
 * The browser's own text size, as a visitor sets it, so limits in rem and em move along. The
 * session stays open, because the size goes back when it closes.
 */
async function textSizeOf(page: Page) {
  const session = await page.context().newCDPSession(page)

  return (pixels: number) =>
    session.send('Page.setFontSizes', { fontSizes: { fixed: Math.round((pixels * 13) / 16), standard: pixels } })
}

test('has a plot as wide as the rows of the names were worked out for, at the smallest width of each step', async ({
  page,
}) => {
  await page.setViewportSize({ height: 800, width: 320 })
  await page.goto(path)

  const plotWidth = () =>
    page.evaluate(() => document.querySelector('.hf-bar-chart-plot')!.getBoundingClientRect().width)

  // A phone of 320 pixels with the text size at 200%: the narrowest step, in pixels of 32.
  const setTextSize = await textSizeOf(page)

  await setTextSize(32)
  expect(await plotWidth()).toBeGreaterThanOrEqual(plotWidths.from0 * 2)
  expect(await plotWidth()).toBeLessThanOrEqual(plotWidths.from0 * 2 + 2)
  await setTextSize(16)

  for (const [step, { fromRem }] of Object.entries(barChartSliceSteps)) {
    if (fromRem > 0) {
      expect(await plotAt(page, fromRem), step).toBe(plotWidths[step as BarChartSliceStep])
    }
  }
})

for (const [width, name] of [
  [320, 'a phone of 320 pixels'],
  [390, 'a phone of 390 pixels'],
  [600, 'a tablet'],
  [1280, 'a wide window'],
] as const) {
  test(`keeps every name inside the plot and clear of the others on ${name}`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width })
    await page.goto(path)

    await expectNames(page)
  })
}

for (const width of [320, 390, 480, 600]) {
  test(`keeps the names clear of each other with text at 200% in a window of ${width} pixels (1.4.4)`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width })
    await page.goto(path)
    await (
      await textSizeOf(page)
    )(32)

    await expectNames(page)
  })
}

for (const width of [320, 360]) {
  test(`keeps the names clear of each other with the text spacing of 1.4.12 in a window of ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width })
    await page.goto(path)
    await page.addStyleTag({ content: textSpacing })

    await expectNames(page)
  })
}

test('has no sideways scroll on a phone of 320 pixels (1.4.10)', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 320 })
  await page.goto(path)

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('has the fold closed, and every head coach in it once it is open', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 1280 })
  await page.goto(path)

  const fold = card(page).locator('details')

  await expect(fold).not.toHaveAttribute('open', '')
  await expect(list(page).first()).toBeHidden()
  await fold.locator('summary').click()
  await expect(list(page).first()).toBeVisible()

  // Wide: every head coach, in columns, and no button.
  expect(await list(page).filter({ visible: true }).count()).toBe(await list(page).count())
  await expect(button(page)).toBeHidden()
})

test('shows five head coaches on a phone and the rest on the button', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 390 })
  await page.goto(path)
  await card(page).locator('summary').click()

  const all = await list(page).count()

  expect(all).toBeGreaterThan(5)
  expect(await list(page).filter({ visible: true }).count()).toBe(5)
  await expect(button(page)).toHaveText(`Toon alle ${all} hoofdtrainers`)

  // Retries until the page has hydrated and the button listens.
  await expect(async () => {
    await button(page).click()
    await expect(button(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 1000 })
  }).toPass()
  expect(await list(page).filter({ visible: true }).count()).toBe(all)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('has every head coach on a phone, with no button', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto(path)
    await card(page).locator('summary').click()

    expect(await list(page).filter({ visible: true }).count()).toBe(await list(page).count())
    await expect(button(page)).toBeHidden()
  })
})
