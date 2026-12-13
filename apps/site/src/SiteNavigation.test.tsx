import type { ReactNode } from 'react'

import { usePathname } from 'next/navigation'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import type { FansMenu } from './fans'

import { currentOf, hrefOf, seasonOfPath, SiteNavigation } from './SiteNavigation'

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }))

/** The text of the links in the bar under the menu. */
function barLinks(html: string) {
  const bar = /<div class="hf-navigation-bar">(.*?)<\/div>/.exec(html)?.[1] ?? ''

  return [...bar.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [href, label])
}

/** The text of the links marked as the current page. */
function currentLinks(html: string) {
  return linksWith(html, 'page')
}

/** The text of the links with this value of aria-current. */
function linksWith(html: string, value: 'page' | 'true') {
  return [
    ...html.matchAll(new RegExp(`<a [^>]*aria-current="${value}"[^>]*>([^<]*)(?:<svg.*?<\\/svg>)?<\\/a>`, 'g')),
  ].map(([, label]) => label)
}

/** The links of the bar of Spelers when there is no slot, with the plain addresses. */
const playersBarLinks = [
  ['/spelers/doelpunten', 'Doelpunten'],
  ['/spelers/speeltijd', 'Speeltijd'],
  ['/spelers/historie', 'Historie'],
  ['/spelers/overzicht', 'Overzicht'],
  ['/spelers/zoeken', 'Zoeken'],
]

/** The links of the bar of Wedstrijden when there is no slot, with the plain addresses. */
const matchesBarLinks = [
  ['/wedstrijden/seizoen', 'Seizoen'],
  ['/wedstrijden/resultaten', 'Resultaten'],
  ['/wedstrijden/doelpunten', 'Doelpunten'],
  ['/wedstrijden/rondom', 'Rondom'],
  ['/wedstrijden/historie', 'Historie'],
  ['/wedstrijden/beker', 'Beker'],
  ['/wedstrijden/europa', 'Europa'],
  ['/tegenstanders', 'Tegenstanders'],
  ['/wedstrijden/zoeken', 'Zoeken'],
]

function render(pathname: string, subnav?: ReactNode, fans?: FansMenu) {
  vi.mocked(usePathname).mockReturnValue(pathname)

  return renderToStaticMarkup(<SiteNavigation fans={fans} subnav={subnav} />)
}

describe('SiteNavigation', () => {
  it('links to the news, the matches, the players and the forum, in a navigation named Hoofdmenu', () => {
    const html = render('/')

    expect(html).toContain('<nav aria-label="Hoofdmenu"')
    expect(
      [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)(?:<svg.*?<\/svg>)?<\/a>/g)].map(([, href, label]) => [
        href,
        label,
      ]),
    ).toEqual([
      ['/nieuws', 'Nieuws'],
      ['/wedstrijden', 'Wedstrijden'],
      ['/spelers', 'Spelers'],
      ['https://forum.heerenveen.org', 'Forum'],
    ])
  })

  it('draws the icon for a link to another site at the forum only, hidden from screen readers', () => {
    const html = render('/')
    const links = [...html.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map(([, content]) => content ?? '')

    expect(links.map((content) => content.includes('<svg'))).toEqual([false, false, false, true])
    expect(links[3]).toMatch(/^Forum<svg aria-hidden="true" class="hf-icon"/)
    expect(html.match(/<svg/g)).toHaveLength(1)
  })

  it('has no link to the podcasts or the search in the menu itself', () => {
    expect(render('/spelers')).not.toMatch(/href="\/nieuws\//)
  })

  it('has no link to a theme page or Tegenstanders in the menu itself, only in the bar of Wedstrijden', () => {
    for (const path of ['/spelers', '/nieuws']) {
      expect(render(path)).not.toContain('/tegenstanders')
      expect(render(path)).not.toContain('/wedstrijden/resultaten')
    }
  })

  it('has four items in the menu: Nieuws, Wedstrijden, Spelers and Forum', () => {
    expect(menuAddresses('/')).toEqual(['/nieuws', '/wedstrijden', '/spelers', 'https://forum.heerenveen.org'])
  })

  it('marks Nieuws as the current page on /nieuws, with the bar of the podcasts and the search and no sub-page current', () => {
    const html = render('/nieuws')

    expect(barLinks(html)).toEqual([
      ['/nieuws/podcasts', 'Podcasts'],
      ['/redactie', 'Redactie'],
      ['/nieuws/zoeken', 'Zoeken'],
    ])
    expect(currentLinks(html)).toEqual(['Nieuws'])
    expect(linksWith(html, 'true')).toEqual([])
  })

  it('has no item that is current and no bar on the home page', () => {
    const html = render('/')

    expect(currentLinks(html)).toEqual([])
    expect(linksWith(html, 'true')).toEqual([])
    expect(html).not.toContain('hf-navigation-bar')
  })

  it.each([
    ['/nieuws/podcasts', 'Podcasts'],
    ['/redactie', 'Redactie'],
    ['/nieuws/zoeken', 'Zoeken'],
  ])('marks %s as the current sub-page in the bar, and Nieuws as the item that holds it', (path, label) => {
    const html = render(path)

    expect(barLinks(html).map(([, text]) => text)).toEqual(['Podcasts', 'Redactie', 'Zoeken'])
    expect(currentLinks(html)).toEqual([label])
    expect(linksWith(html, 'true')).toEqual(['Nieuws'])
  })

  it('shows the bar on an article of the editors, with Redactie as the current sub-page and Nieuws as the item that holds it', () => {
    const html = render('/redactie/een-artikel')

    expect(barLinks(html).map(([, text]) => text)).toEqual(['Podcasts', 'Redactie', 'Zoeken'])
    expect(currentLinks(html)).toEqual(['Redactie'])
    expect(linksWith(html, 'true')).toEqual(['Nieuws'])
  })

  it.each(['/wedstrijden', '/wedstrijden/2025-26'])(
    'marks Wedstrijden as the current page on %s, with the bar of its sub-pages and none of them current',
    (path) => {
      const html = render(path)

      expect(currentLinks(html)).toEqual(['Wedstrijden'])
      expect(barLinks(html)).toEqual(matchesBarLinks)
      expect(linksWith(html, 'true')).toEqual([])
    },
  )

  it.each([
    ['/wedstrijden/seizoen', 'Seizoen'],
    ['/wedstrijden/seizoen/2025-26', 'Seizoen'],
    ['/wedstrijden/resultaten', 'Resultaten'],
    ['/wedstrijden/resultaten/alle', 'Resultaten'],
    ['/wedstrijden/doelpunten/2025-26', 'Doelpunten'],
    ['/wedstrijden/rondom', 'Rondom'],
    ['/wedstrijden/historie', 'Historie'],
    ['/wedstrijden/beker', 'Beker'],
    ['/wedstrijden/europa', 'Europa'],
  ])('marks %s as the current sub-page %s, and Wedstrijden as the item that holds it', (path, label) => {
    const html = render(path)

    expect(currentLinks(html)).toEqual([label])
    expect(linksWith(html, 'true')).toEqual(['Wedstrijden'])
    expect(barLinks(html)).toEqual(matchesBarLinks)
  })

  it.each(['/spelers', '/spelers/2025-26', '/spelers/jan-de-vries'])(
    'marks Spelers as the current page on %s, with the bar of five links and none of them current',
    (path) => {
      const html = render(path)

      expect(currentLinks(html)).toEqual(['Spelers'])
      expect(linksWith(html, 'true')).toEqual([])
      expect(barLinks(html)).toEqual(playersBarLinks)
    },
  )

  it.each([
    ['/spelers/doelpunten', 'Doelpunten'],
    ['/spelers/doelpunten/2025-26', 'Doelpunten'],
    ['/spelers/doelpunten/alle', 'Doelpunten'],
    ['/spelers/doelpunten/kies', 'Doelpunten'],
    ['/spelers/doelpunten/hattricks', 'Doelpunten'],
    ['/spelers/doelpunten/matchwinnaars', 'Doelpunten'],
    ['/spelers/speeltijd', 'Speeltijd'],
    ['/spelers/speeltijd/2025-26', 'Speeltijd'],
    ['/spelers/historie', 'Historie'],
    ['/spelers/overzicht', 'Overzicht'],
    ['/spelers/overzicht/land', 'Overzicht'],
    ['/spelers/zoeken', 'Zoeken'],
  ])('marks %s as the current sub-page %s, and Spelers as the item that holds it', (path, label) => {
    const html = render(path)

    expect(currentLinks(html)).toEqual([label])
    expect(linksWith(html, 'true')).toEqual(['Spelers'])
    expect(barLinks(html)).toEqual(playersBarLinks)
  })

  it('has no sub-page Cijfers any more', () => {
    expect(render('/spelers')).not.toContain('Cijfers')
  })

  it('marks Zoeken as the current sub-page on /wedstrijden/zoeken, and Wedstrijden as the item that holds it', () => {
    const html = render('/wedstrijden/zoeken')

    expect(currentLinks(html)).toEqual(['Zoeken'])
    expect(linksWith(html, 'true')).toEqual(['Wedstrijden'])
  })

  it('has exactly one item with aria-current on every page of the menu', () => {
    for (const path of [
      '/nieuws',
      '/wedstrijden',
      '/wedstrijden/zoeken',
      '/wedstrijden/historie',
      '/tegenstanders',
      '/spelers',
      '/spelers/2025-26',
      '/spelers/doelpunten/2025-26',
      '/spelers/speeltijd',
      '/spelers/historie',
    ]) {
      expect(render(path).match(/aria-current="page"/g)).toHaveLength(1)
    }
  })

  it.each(['/tegenstanders', '/tegenstanders/ado-den-haag'])(
    'marks Tegenstanders as the current sub-page on %s, and Wedstrijden as the item that holds it',
    (path) => {
      const html = render(path)

      expect(currentLinks(html)).toEqual(['Tegenstanders'])
      expect(linksWith(html, 'true')).toEqual(['Wedstrijden'])
      expect(barLinks(html)).toEqual(matchesBarLinks)
    },
  )

  describe('with the bar of Wedstrijden from the slot', () => {
    // What the slot @subnav draws for ?competitie=eredivisie on the page of a season.
    const bar = (
      <div className="hf-navigation-bar">
        <a href="/wedstrijden/resultaten?competitie=eredivisie">Resultaten</a>
        <a href="/tegenstanders?competitie=eredivisie">Tegenstanders</a>
        <a href="/wedstrijden/zoeken">Zoeken</a>
      </div>
    )

    it.each([
      '/wedstrijden',
      '/wedstrijden/2025-26',
      '/wedstrijden/resultaten',
      '/wedstrijden/resultaten/2025-26',
      '/tegenstanders',
      '/tegenstanders/ado-den-haag',
    ])('draws that bar instead of the fixed one on %s, in the item of Wedstrijden', (path) => {
      const html = render(path, bar)

      expect(barLinks(html)).toEqual([
        ['/wedstrijden/resultaten?competitie=eredivisie', 'Resultaten'],
        ['/tegenstanders?competitie=eredivisie', 'Tegenstanders'],
        ['/wedstrijden/zoeken', 'Zoeken'],
      ])
      expect(html.match(/hf-navigation-bar/g)).toHaveLength(1)
      expect(html).toMatch(/<a [^>]*href="\/wedstrijden[^"]*"[^>]*>Wedstrijden<\/a><div class="hf-navigation-bar">/)
    })

    it.each(['/spelers', '/spelers/2025-26', '/spelers/doelpunten/2025-26', '/spelers/historie'])(
      'draws the bar of the slot on %s too, in the item of Spelers',
      (path) => {
        const html = render(path, bar)

        expect(barLinks(html)).toEqual([
          ['/wedstrijden/resultaten?competitie=eredivisie', 'Resultaten'],
          ['/tegenstanders?competitie=eredivisie', 'Tegenstanders'],
          ['/wedstrijden/zoeken', 'Zoeken'],
        ])
        expect(html.match(/hf-navigation-bar/g)).toHaveLength(1)
        expect(html).toMatch(/<a [^>]*href="\/spelers[^"]*"[^>]*>Spelers<\/a><div class="hf-navigation-bar">/)
      },
    )

    it('takes the season of the page along in the main menu, and no choice', () => {
      const html = render('/wedstrijden/resultaten/2025-26', bar)
      const menu = html.replace(/<div class="hf-navigation-bar">.*?<\/div>/, '')

      expect([...menu.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([
        '/nieuws',
        '/wedstrijden/2025-26',
        '/spelers/2025-26',
        'https://forum.heerenveen.org',
      ])
    })

    it.each(['/', '/nieuws', '/nieuws/podcasts', '/bronnen'])(
      'leaves the other pages as they are, with their own bar or none, on %s',
      (path) => {
        expect(render(path, bar)).toBe(render(path))
      },
    )
  })

  it.each(['/bronnen', '/nieuws/bestaat-niet', '/podcasts', '/zoeken', '/redactiepagina', '/bestaat-niet'])(
    'marks nothing on %s, which is not in the menu, and shows no bar',
    (path) => {
      const html = render(path)

      expect(currentLinks(html)).toEqual([])
      expect(linksWith(html, 'true')).toEqual([])
      expect(html).not.toContain('hf-navigation-bar')
    },
  )

  it('has no link to Onze bronnen: that is in the footer', () => {
    expect(render('/bronnen')).not.toContain('/bronnen')
  })
})

/** The addresses of the links of the menu, without the bar. */
function menuAddresses(pathname: string) {
  const html = render(pathname).replace(/<div class="hf-navigation-bar">.*?<\/div>/, '')

  return [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)
}

describe('the addresses of the main menu', () => {
  const fixed = ['/nieuws', '/wedstrijden', '/spelers', 'https://forum.heerenveen.org']
  const inSeason = ['/nieuws', '/wedstrijden/2023-24', '/spelers/2023-24', 'https://forum.heerenveen.org']

  it.each([
    '/wedstrijden/2023-24',
    '/wedstrijden/seizoen/2023-24',
    '/wedstrijden/resultaten/2023-24',
    '/wedstrijden/doelpunten/2023-24',
    '/wedstrijden/rondom/2023-24',
    '/spelers/2023-24',
    '/spelers/doelpunten/2023-24',
    '/spelers/speeltijd/2023-24',
  ])('take the season of the page along on %s, in the HTML of the server', (path) => {
    expect(menuAddresses(path)).toEqual(inSeason)
  })

  it.each([
    '/',
    '/wedstrijden',
    '/wedstrijden/resultaten',
    '/wedstrijden/resultaten/alle',
    '/wedstrijden/historie',
    '/wedstrijden/beker',
    '/wedstrijden/europa',
    '/spelers',
    '/spelers/doelpunten',
    '/spelers/doelpunten/alle',
    '/spelers/doelpunten/doelpuntenmakers',
    '/spelers/speeltijd',
    '/spelers/historie',
    '/tegenstanders',
    '/tegenstanders/ado-den-haag',
    '/nieuws',
    '/nieuws/podcasts',
    '/redactie/een-artikel',
    '/bronnen',
    '/wedstrijden/kies',
    '/wedstrijden/onzin',
    '/wedstrijden/2023-25',
    '/wedstrijden/2023-24/',
    '/wedstrijden/2023-24/onzin',
    '/wedstrijden/resultaten/kies',
    '/wedstrijden/historie/2023-24',
    '/spelers/kies',
    '/spelers/doelpunten/kies',
    '/spelers/speeltijd/kies',
    '/spelers/historie/2023-24',
    '/spelers/onzin',
    '/spelers/2023-24/onzin',
    '/tegenstanders/2023-24',
  ])('stay as they are on %s: no season, no valid season, or not a page with a season', (path) => {
    expect(menuAddresses(path)).toEqual(fixed)
  })

  it('keeps the current item and the sub-page as the path says, whatever the address', () => {
    expect(currentLinks(render('/wedstrijden/2023-24'))).toEqual(['Wedstrijden'])
    expect(currentLinks(render('/wedstrijden/doelpunten/2023-24'))).toEqual(['Doelpunten'])
    expect(linksWith(render('/wedstrijden/doelpunten/2023-24'), 'true')).toEqual(['Wedstrijden'])
    expect(currentLinks(render('/spelers/2023-24'))).toEqual(['Spelers'])
    expect(linksWith(render('/spelers/2023-24'), 'true')).toEqual([])
  })
})

describe('seasonOfPath', () => {
  it.each([
    ['/wedstrijden/2023-24', '2023/24'],
    ['/wedstrijden/seizoen/2023-24', '2023/24'],
    ['/wedstrijden/resultaten/2023-24', '2023/24'],
    ['/wedstrijden/doelpunten/2023-24', '2023/24'],
    ['/wedstrijden/rondom/2023-24', '2023/24'],
    ['/wedstrijden/resultaten/alle', undefined],
    ['/wedstrijden/historie', undefined],
    ['/spelers/2023-24', '2023/24'],
    ['/spelers/doelpunten/2023-24', '2023/24'],
    ['/spelers/speeltijd/2023-24', '2023/24'],
    ['/spelers/doelpunten/alle', undefined],
    ['/spelers/historie', undefined],
    ['/wedstrijden', undefined],
    ['/spelers', undefined],
    ['/wedstrijden/2023-25', undefined],
    ['/wedstrijden/kies', undefined],
    ['/nieuws/2023-24', undefined],
    ['/', undefined],
  ])('reads %s as the season %s', (path, expected) => {
    expect(seasonOfPath(path)).toBe(expected)
  })
})

describe('hrefOf', () => {
  it('takes the season of a theme page along to Wedstrijden and Spelers, and the other way', () => {
    for (const theme of [
      'wedstrijden/seizoen',
      'wedstrijden/resultaten',
      'wedstrijden/doelpunten',
      'wedstrijden/rondom',
      'spelers/doelpunten',
      'spelers/speeltijd',
    ]) {
      const path = `/${theme}/2023-24`

      expect(hrefOf('/wedstrijden', path), theme).toBe('/wedstrijden/2023-24')
      expect(hrefOf('/spelers', path), theme).toBe('/spelers/2023-24')
    }

    expect(hrefOf('/spelers', '/wedstrijden/2023-24')).toBe('/spelers/2023-24')
    expect(hrefOf('/wedstrijden', '/spelers/2023-24')).toBe('/wedstrijden/2023-24')
  })

  it('gives Spelers and Wedstrijden their own address on a page without a season', () => {
    for (const path of [
      '/wedstrijden',
      '/spelers/kies',
      '/spelers/historie',
      '/spelers/doelpunten',
      '/spelers/speeltijd',
    ]) {
      expect(hrefOf('/spelers', path), path).toBe('/spelers')
    }

    expect(hrefOf('/wedstrijden', '/spelers/historie')).toBe('/wedstrijden')
  })

  it('takes "Alle seizoenen" along to the pages that have it and to no page that has no /alle', () => {
    for (const from of [
      '/wedstrijden/resultaten',
      '/wedstrijden/doelpunten',
      '/wedstrijden/rondom',
      '/spelers/doelpunten',
    ]) {
      const path = `${from}/alle`

      expect(hrefOf('/spelers/doelpunten', path), from).toBe('/spelers/doelpunten/alle')
      expect(hrefOf('/spelers/speeltijd', path), from).toBe('/spelers/speeltijd')
      expect(hrefOf('/spelers/historie', path), from).toBe('/spelers/historie')
      expect(hrefOf('/wedstrijden', path), from).toBe('/wedstrijden')
      expect(hrefOf('/spelers', path), from).toBe('/spelers')
      expect(hrefOf('/wedstrijden/resultaten', path), from).toBe('/wedstrijden/resultaten/alle')
      expect(hrefOf('/wedstrijden/doelpunten', path), from).toBe('/wedstrijden/doelpunten/alle')
      expect(hrefOf('/wedstrijden/rondom', path), from).toBe('/wedstrijden/rondom/alle')
      expect(hrefOf('/wedstrijden/seizoen', path), from).toBe('/wedstrijden/seizoen')
    }

    expect(hrefOf('/spelers/doelpunten', '/spelers/doelpunten')).toBe('/spelers/doelpunten')
  })

  // The list pages over all seasons have no `alle` in their address, so the menu names them.
  it.each([
    '/spelers/doelpunten/doelpuntenmakers',
    '/spelers/doelpunten/hattricks',
    '/spelers/doelpunten/matchwinnaars',
    '/wedstrijden/rondom/scheidsrechters',
  ])('holds "Alle seizoenen" on the list page %s', (path) => {
    for (const page of [
      '/wedstrijden/resultaten',
      '/wedstrijden/doelpunten',
      '/wedstrijden/rondom',
      '/spelers/doelpunten',
    ]) {
      expect(hrefOf(page, path), page).toBe(`${page}/alle`)
    }

    expect(hrefOf('/spelers', path)).toBe('/spelers')
    expect(hrefOf('/wedstrijden', path)).toBe('/wedstrijden')
  })

  it('takes "Alle seizoenen" along from no other page below a theme page', () => {
    // An address that only starts like the page of all seasons, a word that is no list, and an
    // address below the page of all seasons, where there is no page any more.
    for (const path of [
      '/spelers/doelpunten/alles',
      '/spelers/doelpunten/onzin',
      '/spelers/doelpunten/alle/een/lijst',
    ]) {
      expect(hrefOf('/spelers/doelpunten', path), path).toBe('/spelers/doelpunten')
    }
  })

  it('leaves the other items alone, also on the page of a season', () => {
    expect(hrefOf('/nieuws', '/wedstrijden/2023-24')).toBe('/nieuws')
    expect(hrefOf('https://forum.heerenveen.org', '/wedstrijden/2023-24')).toBe('https://forum.heerenveen.org')
  })
})

describe('Fans in the menu', () => {
  const games = { subitems: [{ href: '/fans/prognose', label: 'Prognose' }] }

  it('has no item without accounts', () => {
    expect(render('/')).not.toContain('Fans')
  })

  it('puts Fans between Spelers and Forum, and marks it on /fans without a bar when no game is on', () => {
    const html = render('/fans', undefined, { subitems: [] })

    expect(html.indexOf('>Spelers<')).toBeLessThan(html.indexOf('>Fans<'))
    expect(html.indexOf('>Fans<')).toBeLessThan(html.indexOf('>Forum<'))
    expect(currentLinks(html)).toEqual(['Fans'])
    expect(html).not.toContain('hf-navigation-bar')
  })

  it('has no bar on the pages of signing up, logging in, the account and the link of a reminder', () => {
    for (const path of [
      '/fans/aanmelden',
      '/fans/aanmelden/verstuurd',
      '/fans/herinnering/uitzetten',
      '/fans/inloggen/bevestigen',
      '/fans/mijn-account',
      '/fans/mijn-account/schermnaam',
    ]) {
      expect(barLinks(render(path, undefined, games))).toEqual([])
      expect(currentLinks(render(path, undefined, games))).toEqual(['Fans'])
    }

    expect(barLinks(render('/fans/aanmelden-nu', undefined, games))).toEqual([['/fans/prognose', 'Prognose']])
  })

  it('has a bar with the games that are on, without the page Fans itself, and marks the game', () => {
    expect(barLinks(render('/fans', undefined, games))).toEqual([['/fans/prognose', 'Prognose']])
    expect(currentLinks(render('/fans/prognose', undefined, games))).toEqual(['Prognose'])
    expect(currentOf('/fans/aanmelden')).toEqual({ item: '/fans' })
  })
})

describe('currentOf', () => {
  it.each([
    ['/', {}],
    ['/nieuws', { item: '/nieuws' }],
    ['/nieuws/podcasts', { item: '/nieuws', subitem: '/nieuws/podcasts' }],
    ['/nieuws/zoeken', { item: '/nieuws', subitem: '/nieuws/zoeken' }],
    ['/redactie', { item: '/nieuws', subitem: '/redactie' }],
    ['/redactie/een-artikel', { item: '/nieuws', subitem: '/redactie' }],
    ['/wedstrijden', { item: '/wedstrijden' }],
    ['/wedstrijden/2025-26', { item: '/wedstrijden' }],
    ['/wedstrijden/seizoen', { item: '/wedstrijden', subitem: '/wedstrijden/seizoen' }],
    ['/wedstrijden/resultaten/2025-26', { item: '/wedstrijden', subitem: '/wedstrijden/resultaten' }],
    ['/wedstrijden/doelpunten/alle', { item: '/wedstrijden', subitem: '/wedstrijden/doelpunten' }],
    ['/wedstrijden/rondom/kies', { item: '/wedstrijden', subitem: '/wedstrijden/rondom' }],
    ['/wedstrijden/historie', { item: '/wedstrijden', subitem: '/wedstrijden/historie' }],
    ['/wedstrijden/beker', { item: '/wedstrijden', subitem: '/wedstrijden/beker' }],
    ['/wedstrijden/europa', { item: '/wedstrijden', subitem: '/wedstrijden/europa' }],
    ['/spelers', { item: '/spelers' }],
    ['/spelers/2025-26', { item: '/spelers' }],
    ['/spelers/jan-de-vries', { item: '/spelers' }],
    ['/spelers/doelpunten', { item: '/spelers', subitem: '/spelers/doelpunten' }],
    ['/spelers/doelpunten/2025-26', { item: '/spelers', subitem: '/spelers/doelpunten' }],
    ['/spelers/doelpunten/alle', { item: '/spelers', subitem: '/spelers/doelpunten' }],
    ['/spelers/doelpunten/kies', { item: '/spelers', subitem: '/spelers/doelpunten' }],
    ['/spelers/doelpunten/doelpuntenmakers', { item: '/spelers', subitem: '/spelers/doelpunten' }],
    ['/wedstrijden/rondom/scheidsrechters', { item: '/wedstrijden', subitem: '/wedstrijden/rondom' }],
    ['/spelers/speeltijd', { item: '/spelers', subitem: '/spelers/speeltijd' }],
    ['/spelers/speeltijd/2025-26', { item: '/spelers', subitem: '/spelers/speeltijd' }],
    ['/spelers/historie', { item: '/spelers', subitem: '/spelers/historie' }],
    ['/spelers/historie/clubtopscorers', { item: '/spelers', subitem: '/spelers/historie' }],
    ['/spelers/overzicht/land', { item: '/spelers', subitem: '/spelers/overzicht' }],
    ['/spelers/zoeken', { item: '/spelers', subitem: '/spelers/zoeken' }],
    ['/wedstrijden/resultaten/spelers', { item: '/wedstrijden', subitem: '/wedstrijden/resultaten' }],
    ['/tegenstanders', { item: '/wedstrijden', subitem: '/tegenstanders' }],
    ['/tegenstanders/ado-den-haag', { item: '/wedstrijden', subitem: '/tegenstanders' }],
    ['/wedstrijden/seizoenen', { item: '/wedstrijden' }],
    ['/statistieken', {}],
    ['/statistieken/2025-26', {}],
    ['/bronnen', {}],
    ['/nieuws/bestaat-niet', {}],
    ['/podcasts', {}],
    ['/zoeken', {}],
  ])('puts %s in the item and the sub-page %j', (path, expected) => {
    expect(currentOf(path)).toEqual(expected)
  })
})
