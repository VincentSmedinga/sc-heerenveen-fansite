import { expect, test } from '@playwright/test'

import { adminCookie, doubtfulMailId, madeUpSupporterId } from './admin'
import { articleIdOf, testArticles } from './articles'
import { clubPair } from './club-pair'
import { earlierSeasonSlug } from './earlier-season'
import { heldMatchId, statSeasonSlug } from './held-changes'
import { cupRecordMatchId, matchId, playedMatchId, quotedMatchId } from './matches'
import { mergePair } from './persons'
import { squadPlayerId } from './players'
import { refereePair } from './referee-pair'
import { staffMemberId } from './staff'

// Every screen of the admin on a phone (#618): 390 pixels wide, with touch. The pages are
// those of pages.spec.ts, which checks them with axe and for sideways scrolling at 320
// pixels; this checks what axe doesn't see: that nothing is wider than the screen, that
// what a finger must hit is at least 24 by 24 pixels (2.5.8), and that what is wider than
// the screen sits in a box that scrolls.
const screens = [
  '/beheer',
  '/beheer/inloggen',
  '/beheer/berichten',
  '/beheer/berichten?toon=niet-op-de-site&redactie=1',
  '/beheer/artikelen',
  '/beheer/artikelen/nieuw',
  '/beheer/artikelen/{draft}',
  '/beheer/artikelen/{published}/voorbeeld',
  '/beheer/artikelen/{published}/versies/1',
  '/beheer/wedstrijden',
  `/beheer/wedstrijden?seizoen=${earlierSeasonSlug()}`,
  '/beheer/wedstrijden/{match}',
  '/beheer/wedstrijden/{held}',
  '/beheer/wedstrijden/{played}/gegevens',
  '/beheer/wedstrijden/{cupMatch}/gegevens',
  '/beheer/wedstrijden/{played}/gegevens/plakken',
  '/beheer/wedstrijden/{match}/citaten',
  '/beheer/wedstrijden/{quotedMatch}/citaten',
  '/beheer/spelers',
  `/beheer/spelers/nieuw?seizoen=${statSeasonSlug()}&q=e`,
  '/beheer/spelers/{player}',
  '/beheer/spelers/samenvoegen?persoon={person}&met={otherPerson}',
  '/beheer/spelers/staf?lid={staffMember}',
  '/beheer/spelers/staf/{staffMember}',
  '/beheer/personen/{person}',
  '/beheer/personen/{person}/leven',
  '/beheer/stadions',
  '/beheer/stadions/stadion/nieuw',
  '/beheer/stadions/clubs',
  '/beheer/stadions/kwaliteit',
  '/beheer/stadions/sv-proefdorp',
  '/beheer/clubs',
  '/beheer/clubs/sv-proefdorp',
  '/beheer/clubs/samenvoegen',
  '/beheer/clubs/samenvoegen?club={club}&met={otherClub}',
  '/beheer/clubs/kwaliteit',
  '/beheer/scheidsrechters',
  '/beheer/scheidsrechters/{referee}',
  '/beheer/scheidsrechters/samenvoegen?scheidsrechter={referee}&met={otherReferee}',
  '/beheer/gegevens',
  '/beheer/stand',
  '/beheer/bezoek',
  '/beheer/thema',
  '/beheer/wedstrijden/kwaliteit',
  `/beheer/wedstrijden/kwaliteit/${earlierSeasonSlug()}`,
  '/beheer/wedstrijden/kwaliteit/formaties',
  `/beheer/spelers/kwaliteit/spelerscijfers/${statSeasonSlug()}`,
  `/beheer/spelers/kwaliteit/spelersgegevens/${statSeasonSlug()}`,
  '/beheer/spelers/kwaliteit/personen',
  '/beheer/spelers/kwaliteit/personen/b',
  '/beheer/spelers/kwaliteit/personen/snel',
  '/beheer/spelers/kwaliteit/personen/snel?lijst=land',
  '/beheer/spelers/kwaliteit/niet-beschikbaar',
  '/beheer/spelers/kwaliteit/namen',
  '/beheer/spelers/kwaliteit/plaatsen',
  '/beheer/supporters',
  '/beheer/supporters/{supporter}',
  '/beheer/supporters/adressen',
  '/beheer/tribune',
  '/beheer/lezerspost',
  '/beheer/accounts',
  '/beheer/accounts/nieuw',
  '/beheer/mijn-account',
  '/beheer/berichten/mail/{mail}',
]

async function withNumbers(path: string) {
  return path
    .replace('{draft}', path.includes('{draft}') ? String(await articleIdOf(testArticles.draft.slug)) : '')
    .replace('{published}', path.includes('{published}') ? String(await articleIdOf(testArticles.published.slug)) : '')
    .replace('{match}', path.includes('{match}') ? String(await matchId()) : '')
    .replace('{held}', path.includes('{held}') ? String(await heldMatchId()) : '')
    .replace('{played}', path.includes('{played}') ? String(await playedMatchId()) : '')
    .replace('{cupMatch}', path.includes('{cupMatch}') ? String(await cupRecordMatchId()) : '')
    .replace('{quotedMatch}', path.includes('{quotedMatch}') ? String(await quotedMatchId()) : '')
    .replaceAll('{staffMember}', path.includes('{staffMember}') ? String(await staffMemberId()) : '{staffMember}')
    .replace('{player}', path.includes('{player}') ? String(await squadPlayerId()) : '')
    .replace('{person}', path.includes('{person}') ? String((await mergePair()).person) : '')
    .replace('{otherPerson}', path.includes('{otherPerson}') ? String((await mergePair()).other) : '')
    .replace('{referee}', path.includes('{referee}') ? String((await refereePair()).referee) : '')
    .replace('{otherReferee}', path.includes('{otherReferee}') ? String((await refereePair()).other) : '')
    .replace('{club}', path.includes('{club}') ? String((await clubPair()).club) : '')
    .replace('{supporter}', path.includes('{supporter}') ? String(await madeUpSupporterId()) : '')
    .replace('{mail}', path.includes('{mail}') ? String(await doubtfulMailId()) : '')
    .replace('{otherClub}', path.includes('{otherClub}') ? String((await clubPair()).other) : '')
}

test.use({ hasTouch: true, isMobile: true, viewport: { height: 780, width: 390 } })

for (const path of screens) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${path} fits a phone in ${colorScheme}`, async ({ baseURL, context, page }) => {
      await page.emulateMedia({ colorScheme })
      await context.addCookies([adminCookie(new URL(baseURL ?? '').hostname, 'owner')])
      await page.goto(await withNumbers(path))
      await page.evaluate(() => {
        for (const details of document.querySelectorAll('details')) {
          details.open = true
        }
      })

      const found = await page.evaluate(() => {
        const problems: string[] = []
        const width = document.documentElement.clientWidth
        const name = (element: Element) =>
          `${element.tagName.toLowerCase()}${element.className ? `.${String(element.className).split(' ')[0]}` : ''} "${(element.textContent ?? '').trim().slice(0, 30)}"`

        if (document.documentElement.scrollWidth > width) {
          problems.push(`page is ${document.documentElement.scrollWidth - width} px too wide`)
        }

        // Anything that sticks out to the right of the screen, unless a scroll box holds it.
        for (const element of document.body.querySelectorAll('*')) {
          const box = element.getBoundingClientRect()

          if (box.width === 0 || box.right <= width + 1) {
            continue
          }

          let parent = element.parentElement
          let held = false

          while (parent && parent !== document.body) {
            if (/(auto|scroll|hidden)/.test(getComputedStyle(parent).overflowX)) {
              held = true
              break
            }
            parent = parent.parentElement
          }

          if (!held) {
            problems.push(`${name(element)} ends ${Math.round(box.right - width)} px past the screen`)
          }
        }

        // A box that scrolls sideways must show that it does. The row of shortcuts fades at the
        // edge where more is hidden, and a segmented control shows a cut-off option.
        for (const element of document.body.querySelectorAll('*')) {
          if (
            element.scrollWidth > element.clientWidth + 1 &&
            /(auto|scroll)/.test(getComputedStyle(element).overflowX) &&
            !element.classList.contains('hf-page-shortcuts-row') &&
            !element.classList.contains('hf-segmented-control')
          ) {
            problems.push(`${name(element)} scrolls sideways without a sign of it`)
          }
        }

        // Targets: at least 24 by 24 pixels.
        const targets = [
          ...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary'),
        ].filter((element) => {
          const box = element.getBoundingClientRect()
          // Text links in a sentence are exempt (2.5.8 inline).
          return box.width > 0 && box.height > 0 && getComputedStyle(element).display !== 'inline'
        })

        for (const element of targets) {
          const box = element.getBoundingClientRect()

          if (box.width >= 24 && box.height >= 24) {
            continue
          }
          problems.push(`${name(element)} is ${Math.round(box.width)}x${Math.round(box.height)}`)
        }

        return problems
      })

      expect(found).toEqual([])
    })
  }
}
