import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

// Nothing can be opened on paper, so what is folded or cut short on the screen is printed in
// full, except the matches under a row of the scorers, which stay as the reader left them.
// jsdom has no print medium and no `::details-content`, so this check reads the page with print
// as the medium. It can't see what Firefox or Safari make of a sheet.
const folds = 'details.hf-disclosure, details.hf-sources-disclosure'
const rows = [
  '.hf-show-all :is(tbody > tr, .hf-player-list > li, .hf-prediction-list > li)',
  '.hf-show-all > .hf-list-lines > li',
].join(', ')

/** A theme page each with folds and the full credit; Historie also has a list cut short. */
const paths = ['/wedstrijden/historie', '/wedstrijden/seizoen', '/spelers/doelpunten']

/** How many folds there are, and how many of them don't show what is behind them. */
const foldsOf = (page: Page) =>
  page.locator(folds).evaluateAll((all) => ({
    closed: all.filter((fold) => {
      const content = fold.querySelector(':scope > :not(summary)')!

      return (
        !content.checkVisibility() ||
        content.getBoundingClientRect().height === 0 ||
        getComputedStyle(fold, '::details-content').opacity !== '1'
      )
    }).length,
    open: all.filter((fold) => fold.hasAttribute('open')).length,
    total: all.length,
  }))

/** The rows of a list with "Toon alle" that are hidden by its rule, not by `hidden`. */
const hiddenRows = (page: Page) =>
  page
    .locator(rows)
    .evaluateAll(
      (all) => all.filter((row) => !(row as HTMLElement).hidden && getComputedStyle(row).display === 'none').length,
    )

test.describe('a printed page', () => {
  test('has every disclosure and the credit open, without arrows, and closed again after', async ({ page }) => {
    for (const path of paths) {
      await page.goto(path)
      const { total } = await foldsOf(page)

      expect(total, path).toBeGreaterThan(1)
      expect(await foldsOf(page), path).toEqual({ closed: total, open: 0, total })

      await page.emulateMedia({ media: 'print' })

      expect(await foldsOf(page), path).toEqual({ closed: 0, open: 0, total })
      await expect(page.locator(`:is(${folds}) > summary .hf-icon`).filter({ visible: true }), path).toHaveCount(0)
      await expect(page.locator(`:is(${folds}) > summary`).filter({ visible: true }), path).toHaveCount(total)

      await page.emulateMedia({ media: 'screen' })

      // The credit closes with a transition, so wait for it.
      await expect.poll(async () => await foldsOf(page), path).toEqual({ closed: total, open: 0, total })
    }
  })

  test('has every row of a list with "Toon alle", also in a narrow block, and no button', async ({ page }) => {
    // A phone: the list of head coaches is only cut short in a narrow block.
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden/historie')
    const button = page.locator('.hf-show-all-button')

    expect(await hiddenRows(page)).toBeGreaterThan(0)

    await page.emulateMedia({ media: 'print' })

    expect(await hiddenRows(page)).toBe(0)
    await expect(button).toHaveCount(1)
    await expect(button).toBeHidden()
  })

  test('keeps the matches of a scorer closed, unless the reader opened them', async ({ page }) => {
    await page.goto('/spelers/doelpunten')
    const panels = page.locator('.hf-top-scorers-panel')
    const open = panels.filter({ visible: true })

    await page.emulateMedia({ media: 'print' })

    expect(await panels.count()).toBeGreaterThan(1)
    await expect(open).toHaveCount(0)

    await page.emulateMedia({ media: 'screen' })
    // The arrow is only there once the page listens.
    await page.locator('.hf-top-scorers-toggle-button').first().click()
    await page.emulateMedia({ media: 'print' })

    await expect(open).toHaveCount(1)
  })
})
