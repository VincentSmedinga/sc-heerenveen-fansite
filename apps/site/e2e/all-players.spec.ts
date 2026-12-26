import { expect, type Page, test } from '@playwright/test'

import { earlierSeasonSlug } from './earlier-season'
import { hydrated } from './hydrated'

// Paper has every column of the table of all players, also from a phone (#2665). Only a browser
// lays the table out, so only a browser can say whether it fits the sheet.

/** The width of an A4 sheet, portrait, with margins of 1,27 cm, in pixels. */
const sheet = 697

const path = '/spelers/speeltijd/alle-spelers'

/** How much wider than its block the table is on paper, and the columns it has there. */
const onPaper = async (page: Page, width: number) => {
  // Emulating paper does not start to print, so the event is sent by hand, on the screen.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await page.emulateMedia({ media: 'print' })
  await page.setViewportSize({ height: 900, width: sheet })

  const result = await page.locator('.hf-data-table-groups .hf-table-scroll').evaluate((block) => ({
    columns: [...block.querySelectorAll('thead th')].filter((header) => header.getClientRects().length > 0).length,
    over: block.scrollWidth - block.clientWidth,
  }))

  await page.emulateMedia({ media: 'screen' })
  await page.setViewportSize({ height: 900, width })

  return result
}

for (const width of [390, 600, 768, 1280]) {
  test(`the table of all players fits on paper from ${width} pixels, and is as before after`, async ({ page }) => {
    await page.setViewportSize({ height: 900, width })
    await page.goto(path)
    await expect(page.locator('.hf-data-table-groups[data-ready]')).toBeAttached()

    const shown = () =>
      page
        .locator('.hf-data-table-groups thead th')
        .evaluateAll((headers) =>
          headers.filter((header) => header.getClientRects().length > 0).map((header) => header.textContent),
        )
    const before = await shown()

    // The row number, the name and the fifteen figures.
    expect(await onPaper(page, width)).toEqual({ columns: 17, over: 0 })
    expect(await shown()).toEqual(before)
    await expect(page.locator('.hf-data-table-groups[data-all]')).toHaveCount(0)
  })
}

test('the table of all players keeps its sorting when another season is chosen', async ({ page }) => {
  await page.goto(path)
  await hydrated(page)

  const column = page.getByRole('columnheader', { exact: true, name: 'gespeeld' })

  await page.getByRole('button', { exact: true, name: 'gespeeld' }).click()
  await page.getByRole('button', { exact: true, name: 'gespeeld' }).click()
  await expect(column).toHaveAttribute('aria-sort', 'ascending')

  await page.getByRole('combobox', { exact: true, name: 'Seizoen' }).selectOption(earlierSeasonSlug())

  await expect(page).toHaveURL(
    new RegExp(`/${earlierSeasonSlug()}/alle-spelers\\?sorteer=gespeeld&richting=omgekeerd$`),
  )
  await expect(column).toHaveAttribute('aria-sort', 'ascending')
})
