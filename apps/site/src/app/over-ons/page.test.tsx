import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { headingAnchors, withoutHeadingLinks, withoutIcons } from '#src/without-icons'

import AboutPage, { generateMetadata } from './page'

const html = renderToStaticMarkup(<AboutPage />)

// Without the links that the headings are, for the tests about the other links and icons.
const plain = withoutHeadingLinks(html)

/** The text as a visitor reads it, one line for each heading, paragraph and item. */
const readText = (part: string) =>
  withoutIcons(withoutHeadingLinks(part))
    .replace(/<\/(h[1-6]|p|li)>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .trim()
    .split('\n')

/** The sidebar, and the main column without it. */
const [mainHtml = '', sidebarHtml = ''] = html.split('<section class="hf-page-section"')

/** The card with the data, and the card with the steps for the Home Screen. */
const [dataHtml = '', homeScreenHtml = ''] = sidebarHtml.split(
  '<section class="hf-card hf-card-soft" aria-labelledby="als-app">',
)

/** The words of the text in the card with the data, without the heading. */
const sidebarWords = dataHtml
  .replace(/^[^>]*>/, '')
  .replace(/<h2.*?<\/h2>/, '')
  .replace(/<[^>]*>/g, ' ')
  .split(/\s+/)
  .filter((word) => /[\p{L}\p{N}]/u.test(word))

/** The href and the text of each link, in the order of the page. */
const links = [...withoutIcons(plain).matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [
  href,
  label,
])

describe('the page Over ons', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is titled Over ons, with a description and a canonical URL of its own', () => {
    vi.stubEnv('SITE_ENV', 'acceptance')

    expect(generateMetadata()).toMatchObject({
      alternates: { canonical: 'https://acc.sc.heerenveen.org/over-ons' },
      description: expect.stringMatching(/^Wie we zijn en hoe we werken/),
      openGraph: { title: 'Over ons', url: 'https://acc.sc.heerenveen.org/over-ons' },
      title: 'Over ons',
    })
  })

  it('is the one main of the page, with the h1 and all its content in a cell each, and the section after them', () => {
    expect(html.match(/<main/g)).toHaveLength(1)
    expect(html).not.toContain('<aside')
    expect(html.match(/<section class="hf-page-section"/g)).toHaveLength(1)
    expect(mainHtml).toMatch(
      /^<main class="hf-page-main hf-page-main-grid"[^>]*><div class="hf-page-cell" style="grid-area:head"><h1[^>]*>Over ons<\/h1><\/div><div class="hf-page-cell" style="grid-area:main">.*<\/div>$/,
    )
    expect(sidebarHtml).toMatch(/^ style="grid-area:side" aria-label="Over de gegevens">.*<\/section><\/main>$/)
  })

  it('has a section for the sidebar with two cards, the first named by its h2 Waar de gegevens vandaan komen, with an anchor', () => {
    expect(sidebarHtml.match(/<section/g)).toHaveLength(2)
    expect(sidebarHtml).toContain('<section class="hf-card hf-card-soft" aria-labelledby="gegevens">')
    expect(plain).toContain(
      '<h2 class="hf-heading-3 hf-heading-anchored" id="gegevens">Waar de gegevens vandaan komen</h2>',
    )
  })

  it('names the sources and what can go wrong: Wikipedia and its licence, a late result, other spelling and the filter', () => {
    const text = dataHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')

    expect(text).toContain('Nederlandse Wikipedia (CC BY-SA 4.0)')
    expect(text).toContain('een uitslag kan achterlopen')
    expect(text).toContain('soms anders dan bij de club')
    expect(text).toContain('Het mist soms een kop of laat er een te veel staan')
    expect(text).toContain('hoogstens één keer per uur')
    expect(text).toContain('forum')
    expect(text).toContain('podcasts')
  })

  it('keeps the card compact: about 100 words, with a heading per subject and no list', () => {
    expect(sidebarWords.length).toBeLessThanOrEqual(110)
    expect(dataHtml).not.toMatch(/<[ou]l[ >]/)
    expect(dataHtml.match(/<h3 class="hf-heading-4">/g)).toHaveLength(4)
  })

  it('has a second card in the sidebar, Als app op je startscherm, under the data, with the steps to put the site on the Home Screen', () => {
    const text = withoutHeadingLinks(homeScreenHtml)
      .replace(/<\/h2>/, ' ')
      .replace(/<[^>]*>/g, '')

    expect(sidebarHtml.indexOf('id="gegevens"')).toBeLessThan(sidebarHtml.indexOf('id="als-app"'))
    expect(homeScreenHtml).toContain('<h2 class="hf-heading-3 hf-heading-anchored" id="als-app">')
    expect(text).toContain('Als app op je startscherm')
    expect(text).toContain('Zo open je de Fansite voortaan met één tik.')
    expect(text).toContain('Op een iPhone: tik op Deel, kies Zet op beginscherm en tik op Voeg toe.')
    expect(text).toContain(
      'Op Android: tik op het menu met de drie puntjes, kies Toevoegen aan startscherm en tik op Toevoegen.',
    )
    expect(text.indexOf('Op Android')).toBeLessThan(text.indexOf('Op een iPhone'))
    expect(withoutHeadingLinks(homeScreenHtml)).not.toMatch(/<(a|button|[ou]l|h3)[ >]/)
  })

  it('has exactly the approved text in the main column, in that order', () => {
    expect(readText(mainHtml)).toEqual([
      'Over ons',
      'Wie we zijn',
      'De sc Heerenveen Fansite zet de koppen over sc Heerenveen op één plek, met de wedstrijden en de spelers erbij.',
      'Vincent Smedinga begon de site in 1997. In die jaren hielpen veel mensen mee, aan de site en aan het forum, en ook nu weer. De laatste versie liep tot 2006, en in 2026 is de site terug. Bij de site hoort ook ons forum, waar fans met elkaar praten.',
      'Waar we voor staan',
      'Voor en door fans. We doen dit voor niks, omdat we het leuk vinden. Geen advertenties, geen abonnementen en geen cookies die je volgen.',
      'Het verhaal lees je bij de schrijver. We tonen de kop, de link en de naam van de bron. We kopiëren en plakken niks.',
      'De hele geschiedenis telt. Niet alleen de finale, ook die ene invalbeurt in 1998. Weet jij meer? Help gerust mee.',
      'Iedereen moet erbij kunnen. Ook als je grote letters, duidelijk contrast, een toetsenbord of een schermlezer gebruikt.',
      'We zijn open over hoe we het doen. AI helpt ons bouwen en schrijven, wij kiezen wat erop komt. Een fout? Zeg het, dan zoeken we het uit.',
      'Goed om te weten',
      'Welke media we volgen, lees je bij Onze bronnen. Wat we met je gegevens doen, lees je bij Privacy.',
      'Ben je uitgever en wil je dat we iets veranderen of weghalen? Vul het formulier bij Contact in, of mail naar fansite@heerenveen.org. We pakken je verzoek zo snel mogelijk op.',
    ])
  })

  it('lists the five principles as a loose list, each with its first sentence in bold', () => {
    expect(mainHtml.match(/<ul class="[^"]*hf-list-loose/g)).toHaveLength(1)
    expect([...mainHtml.matchAll(/<li[^>]*><strong>([^<]*)<\/strong>/g)].map(([, sentence]) => sentence)).toEqual([
      'Voor en door fans.',
      'Het verhaal lees je bij de schrijver.',
      'De hele geschiedenis telt.',
      'Iedereen moet erbij kunnen.',
      'We zijn open over hoe we het doen.',
    ])
  })

  it('shows the first paragraph under the h1, below the h2 Wie we zijn, as the intro, and no other paragraph', () => {
    expect(plain).toContain(
      '<h2 class="hf-heading-2 hf-heading-anchored" id="wie-we-zijn">Wie we zijn</h2><p class="hf-intro"><b>De sc Heerenveen Fansite zet de koppen',
    )
    expect(html.match(/class="hf-intro"/g)).toHaveLength(1)
    expect(mainHtml.match(/<b>/g)).toHaveLength(1)
  })

  it('has one h1 and an h2 per section, and no section or anchor for privacy', () => {
    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Over ons</h1>'])
    expect(html).not.toContain('id="privacy"')
    expect(plain.match(/<h2[^>]*>.*?<\/h2>/g)).toEqual([
      '<h2 class="hf-heading-2 hf-heading-anchored" id="wie-we-zijn">Wie we zijn</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="waar-we-voor-staan">Waar we voor staan</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="goed-om-te-weten">Goed om te weten</h2>',
      '<h2 class="hf-heading-3 hf-heading-anchored" id="gegevens">Waar de gegevens vandaan komen</h2>',
      '<h2 class="hf-heading-3 hf-heading-anchored" id="als-app">Als app op je startscherm</h2>',
    ])
  })

  it('makes each h2 a link to itself, with a Dutch anchor that the page chose', () => {
    expect(headingAnchors(html)).toEqual([
      ['wie-we-zijn', 'Wie we zijn'],
      ['waar-we-voor-staan', 'Waar we voor staan'],
      ['goed-om-te-weten', 'Goed om te weten'],
      ['gegevens', 'Waar de gegevens vandaan komen'],
      ['als-app', 'Als app op je startscherm'],
    ])
  })

  it('links to the forum, Help mee, the sources, the page Privacy, the contact form and the editors by email, and from the sidebar to the contact form', () => {
    expect(links).toEqual([
      ['https://forum.heerenveen.org', 'ons forum'],
      ['/meehelpen', 'Help gerust mee'],
      ['/bronnen', 'Onze bronnen'],
      ['/privacy', 'Privacy'],
      ['/contact', 'Contact'],
      ['mailto:fansite@heerenveen.org', 'fansite@heerenveen.org'],
      ['/bronnen#wedstrijden-en-spelers', 'Nederlandse Wikipedia'],
      ['/contact', 'Contact'],
    ])
  })

  it('draws the icon for a link to another site behind "ons forum" only, hidden from screen readers', () => {
    const iconLinks = [
      ...plain.matchAll(
        /<a href="([^"]*)">(?:[^<]*)<span class="hf-icon-word">[^<]*<span class="hf-icon-tail">[^<]*<svg aria-hidden="true"/g,
      ),
    ]

    expect(iconLinks.map(([, href]) => href)).toEqual(['https://forum.heerenveen.org'])
    // The other icon is the envelope before the address.
    expect(plain.match(/<svg /g)).toHaveLength(2)
  })

  it('draws the envelope in front of the address, hidden from screen readers', () => {
    expect(html).toMatch(
      /<a href="mailto:fansite@heerenveen\.org"><span class="hf-icon-head"><svg aria-hidden="true" class="hf-icon"[^>]*>.*?<\/svg>f<\/span>ansite@heerenveen\.org<\/a>/,
    )
  })

  it('names the founder without the old name of the site, and writes the club as sc Heerenveen', () => {
    expect(html).toContain('Vincent Smedinga begon de site in 1997. In die jaren hielpen veel mensen mee')
    expect(html).not.toContain('Online')
    expect(html).not.toMatch(/SC Heerenveen/)
  })
})
