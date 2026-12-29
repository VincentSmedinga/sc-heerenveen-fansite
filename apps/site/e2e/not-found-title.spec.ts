import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { adminCookie } from './admin'

// The title of the tab on "Pagina niet gevonden", after loading (#2711). The HTML of the server
// is right without the component NotFoundTitle: Next.js swaps in the title of the route in the
// browser, so a check of that HTML would not see it.
const notFoundTitle = 'Pagina niet gevonden – sc Heerenveen Fansite'

// A season the site has no matches of.
const empty = '1900-01'

// One address for each kind of "niet gevonden".
const paths = [
  '/bestaat-niet',
  '/spelers/niemand-van-toen',
  '/spelers/niemand-van-toen/doelpunten',
  '/spelers/niemand-van-toen/assists',
  '/spelers/niemand-van-toen/kaarten',
  '/spelers/niemand-van-toen/de-nul',
  '/spelers/niemand-van-toen/cijfers',
  '/spelers/niemand-van-toen/tribune',
  '/spelers/cijfers?competitie=onzin',
  `/spelers/${empty}`,
  `/spelers/doelpunten/${empty}`,
  `/spelers/speeltijd/${empty}`,
  `/spelers/speeltijd/${empty}/alle-spelers`,
  '/spelers/speeltijd?competitie=onzin',
  '/spelers/speeltijd/alle-spelers?competitie=onzin',
  '/spelers/doelpunten?competitie=onzin',
  '/spelers/doelpunten/alle?competitie=onzin',
  '/spelers/doelpunten/doelpuntenmakers?competitie=onzin',
  '/spelers/doelpunten/landen?competitie=onzin',
  '/spelers/doelpunten/matchwinnaars?competitie=onzin',
  '/spelers/doelpunten/meerdere-doelpunten?competitie=onzin',
  '/spelers/doelpunten/strafschoppen?competitie=onzin',
  '/tegenstanders?competitie=onzin',
  '/tegenstanders/geen-club',
  '/tegenstanders/geen-club/uitslagen',
  '/tegenstanders/geen-club/doelpuntenmakers',
  '/wedstrijden/bestaat-niet',
  '/wedstrijden/historie/onbekend',
  '/wedstrijden/2099-00/2099-01-01-testdorp-fc',
  '/wedstrijden/2099-00/2099-01-01-testdorp-fc/tribune',
  `/wedstrijden/${empty}`,
  `/wedstrijden/resultaten/${empty}`,
  `/wedstrijden/rondom/${empty}`,
  `/wedstrijden/verloop/${empty}`,
  `/wedstrijden/doelpunten/${empty}`,
  '/wedstrijden/resultaten?competitie=onzin',
  '/wedstrijden/doelpunten?competitie=onzin',
  '/wedstrijden/rondom/alle?competitie=onzin',
  '/wedstrijden/resultaten/alle/uitslagen?competitie=onzin',
  '/wedstrijden/historie/seizoenen?competitie=onzin',
  '/fans/fan-e-tribune/spelers/niemand-van-toen',
  '/fans/fan-e-tribune/wedstrijden/2099-00/2099-01-01-testdorp-fc',
  '/fans/fankwis/bestaat-niet',
  '/redactie/bestaat-niet',
  '/redactie?pagina=99999',
  '/nieuws?pagina=99999',
  '/nieuws/podcasts?pagina=99999',
]

// Addresses of the admin with a number, season, letter or club that does not exist.
const adminPaths = [
  '/beheer/accounts/999999999',
  '/beheer/artikelen/999999999',
  '/beheer/artikelen/999999999/versies/1',
  '/beheer/artikelen/999999999/voorbeeld',
  '/beheer/berichten/mail/999999999',
  '/beheer/clubs/geen-club',
  '/beheer/fantest/999999999',
  '/beheer/fantest/999999999/voorbeeld',
  '/beheer/personen/999999999',
  '/beheer/scheidsrechters/999999999',
  '/beheer/spelers/999999999',
  '/beheer/spelers/kwaliteit/personen/onzin',
  `/beheer/spelers/kwaliteit/spelerscijfers/${empty}`,
  `/beheer/spelers/kwaliteit/spelersgegevens/${empty}`,
  '/beheer/stadions/geen-club',
  '/beheer/stadions/stadion/999999999',
  '/beheer/supporters/999999999',
  '/beheer/wedstrijden/999999999',
  '/beheer/wedstrijden/999999999/citaten',
  '/beheer/wedstrijden/999999999/tegenstander',
  '/beheer/wedstrijden/999999999/gegevens',
  '/beheer/wedstrijden/999999999/gegevens/afgelopen',
  '/beheer/wedstrijden/999999999/gegevens/live',
  '/beheer/wedstrijden/999999999/gegevens/plakken',
  '/beheer/wedstrijden/999999999/gegevens/voorbeeld',
  `/beheer/wedstrijden/kwaliteit/${empty}`,
]

async function expectNotFoundTitle(page: Page, path: string) {
  const response = await page.goto(path)

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pagina niet gevonden')
  await loaded(page)
  expect(await page.title()).toBe(notFoundTitle)
}

// Until React has hydrated the page and nothing more is on its way, the title is still the one
// of the server, and a check would pass without the component.
async function loaded(page: Page) {
  await page.waitForFunction(() =>
    Object.keys(document.querySelector('h1') ?? {}).some((key) => key.startsWith('__reactFiber')),
  )
  await page.waitForLoadState('networkidle')
}

for (const path of paths) {
  test(`${path} is called "Pagina niet gevonden" in the tab`, async ({ page }) => {
    await expectNotFoundTitle(page, path)
  })
}

for (const path of adminPaths) {
  test(`${path} is called "Pagina niet gevonden" in the tab`, async ({ baseURL, context, page }) => {
    const host = new URL(baseURL ?? '').hostname

    await context.addCookies([adminCookie(host, 'owner')])
    await expectNotFoundTitle(page, path)
  })
}

test('the next page has its own title again, and going back the one of "niet gevonden"', async ({ page }) => {
  await expectNotFoundTitle(page, '/spelers/niemand-van-toen')

  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click()
  await expect(page).toHaveTitle('Privacy – sc Heerenveen Fansite')

  await page.goBack()
  await expect(page).toHaveTitle(notFoundTitle)
})
