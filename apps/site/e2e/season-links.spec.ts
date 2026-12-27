import { expect, test } from '@playwright/test'

import { earlierSeasonSlug } from './earlier-season'

const slug = earlierSeasonSlug()

// The pages that have a season in their address, and the base address of each: the address of
// the current season. A visitor in an earlier season must stay in it when a link takes them to
// another of these pages, so a link to a base address (or to the page of another season) is a
// link that drops the season. Tegenstanders counts all seasons, so it is not one of them.
const seasonPages = [
  '/wedstrijden',
  '/wedstrijden/verloop',
  '/wedstrijden/resultaten',
  '/wedstrijden/doelpunten',
  '/wedstrijden/rondom',
  '/spelers',
  '/spelers/doelpunten',
  '/spelers/speeltijd',
]
// The theme pages that count every season, so they have none to keep.
const allSeasonsPages = ['/wedstrijden/records', '/wedstrijden/historie', '/wedstrijden/beker', '/wedstrijden/europa']
const pathsInSeason = seasonPages.map((base) => `${base}/${slug}`)

test.describe('the links between the pages of a season', () => {
  test.use({ javaScriptEnabled: false })

  for (const path of pathsInSeason) {
    test(`keep the season on every link from ${path} to another page of a season`, async ({ page }) => {
      await page.goto(path)

      const links = await page
        .locator('a[href]')
        .evaluateAll((found) => found.map((link) => ({ href: link.getAttribute('href'), name: link.textContent })))
      // The one link that leaves the season on purpose: that of the line under the key figures
      // of a theme page, which goes to all seasons of the same page and says so (#1818).
      const lineName = 'Toon alle seizoenen'
      const allSeasons = path.replace(slug, 'alle')
      // The other: a season of Speeltijd without line-ups links to the latest season that has
      // them, "Speeltijd van 2026/27", and says so (#1888).
      const latestName = /^Speeltijd van /u
      const toSeasonPages = links
        .filter((link): link is { href: string; name: string } => link.href?.startsWith('/') === true)
        .map(({ href, name }) => ({ name, target: new URL(href, 'http://example.test').pathname }))
        .filter(({ name, target }) => !(name === lineName && target === allSeasons))
        .filter(({ name }) => !latestName.test(name))
        .map(({ target }) => target)
        .filter((target) => seasonPages.some((base) => target === base || target.startsWith(`${base}/`)))
        // The addresses of the picker, the search for a match, the pages of all seasons and
        // Tegenstanders start with the same words, but are not pages of a season.
        .filter(
          (target) =>
            !target.endsWith('/kies') &&
            target !== '/wedstrijden/zoeken' &&
            !allSeasonsPages.includes(target) &&
            !target.startsWith('/tegenstanders'),
        )
        // The page of a player is `/spelers/<name>`: a name, not a season (#1087).
        .filter((target) => !/^\/spelers\/(?!\d{4}-\d{2}$|(?:doelpunten|speeltijd)(?:\/|$))/u.test(target))
        // The page of all players of the season, `/spelers/speeltijd/<season>/alle-spelers`,
        // which the cards of Speeltijd link to (#2310), keeps the season in its address. Its
        // address without the season does not pass this filter, so it is still found.
        .filter((target) => target !== `/spelers/speeltijd/${slug}/alle-spelers`)
        // The page of a match of the season, `/wedstrijden/<season>/<match>`, keeps the season
        // in its address; the made-up line-ups of persons.ts give some of them a page (#1880).
        .filter((target) => !target.startsWith(`/wedstrijden/${slug}/`))

      // The menu alone links to two other pages of a season, so the walk cannot pass by finding
      // nothing.
      expect(toSeasonPages.length).toBeGreaterThanOrEqual(2)
      expect(toSeasonPages.filter((target) => !target.endsWith(`/${slug}`))).toEqual([])
    })
  }

  test('takes a click on Wedstrijden in the menu and on Resultaten in its bar to the pages of the same season', async ({
    page,
  }) => {
    const menu = page.getByRole('navigation', { name: 'Hoofdmenu' })

    await page.goto(`/spelers/${slug}`)
    await menu.getByRole('link', { name: 'Wedstrijden' }).click()
    await expect(page).toHaveURL(new RegExp(`/wedstrijden/${slug}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wedstrijden')

    await menu.getByRole('link', { exact: true, name: 'Resultaten' }).click()
    await expect(page).toHaveURL(new RegExp(`/wedstrijden/resultaten/${slug}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resultaten')
  })
})
