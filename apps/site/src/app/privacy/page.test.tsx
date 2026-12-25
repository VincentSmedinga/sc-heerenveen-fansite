import { graceDays, unusedMonths } from '@fansite/db/clean-up-supporters'
import { keepRecordDays } from '@fansite/db/send-reminders'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { monthsKept } from '#src/fans/blocked-addresses'
import { supporterKind } from '#src/fans/supporter-login'
import { headingAnchors, withoutHeadingLinks, withoutIcons } from '#src/without-icons'

import PrivacyPage, { generateMetadata } from './page'

const html = renderToStaticMarkup(<PrivacyPage />)

// Without the links that the headings are, for the tests about the other links and icons.
const plain = withoutHeadingLinks(html)

/** The href and the text of each link, in the order of the page. */
const links = [...withoutIcons(plain).matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [
  href,
  label,
])

describe('the page Privacy', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is titled Privacy, with a description and a canonical URL of its own', () => {
    vi.stubEnv('SITE_ENV', 'acceptance')

    expect(generateMetadata()).toMatchObject({
      alternates: { canonical: 'https://acc.sc.heerenveen.org/privacy' },
      description: expect.stringMatching(/^Wat we met gegevens doen/),
      openGraph: { title: 'Privacy', url: 'https://acc.sc.heerenveen.org/privacy' },
      title: 'Privacy',
    })
  })

  it('is the one main of the page, with the heading and the intro in a cell of their own', () => {
    expect(html.match(/<main/g)).toHaveLength(1)
    expect(html).toMatch(/^<main class="hf-page-main hf-page-main-grid"[^>]*><div class="hf-page-cell"[^>]*><h1/)
  })

  it('has the counting, the accounts and the messages in white cards, and the other five in the side column', () => {
    const cards = [...html.matchAll(/<section class="(hf-card[^"]*)" aria-labelledby="([^"]+)"/g)].map(
      ([, kind, id]) => [id, kind],
    )

    expect(cards).toEqual([
      ['tellen', 'hf-card'],
      ['account', 'hf-card'],
      ['berichten', 'hf-card'],
      ['hosting', 'hf-card'],
      ['cookies', 'hf-card'],
      ['sportcast', 'hf-card'],
      ['andere-sites', 'hf-card hf-card-soft'],
      ['vragen', 'hf-card hf-card-warm'],
    ])
    // The side column comes after the main column: on a phone the order is that of the code.
    // Its name for a screen reader covers all five cards.
    expect(html.indexOf('class="hf-page-section"')).toBeGreaterThan(html.indexOf('id="berichten"'))
    expect(html.indexOf('class="hf-page-section"')).toBeLessThan(html.indexOf('id="hosting"'))
    expect(html).toContain('aria-label="Wat de hosting en je browser bewaren, de Sportcast, andere sites en vragen"')
    expect(html.match(/class="hf-page-section"/g)).toHaveLength(1)
  })

  it('has one h1, and an h2 for each part, in order', () => {
    expect(plain.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)).toEqual([
      '<h1 class="hf-heading-1">Privacy</h1>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="tellen">Wat we tellen</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="account">Als je een account maakt</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="berichten">Als je ons een bericht stuurt</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="hosting">Wat de hosting bewaart</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="cookies">Wat je browser bewaart</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="sportcast">De Sportcast en YouTube</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="andere-sites">Andere sites</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="vragen">Vragen en klachten</h2>',
    ])
  })

  it('makes each h2 a link to itself, with a Dutch anchor that the page chose', () => {
    expect(headingAnchors(html)).toEqual([
      ['tellen', 'Wat we tellen'],
      ['account', 'Als je een account maakt'],
      ['berichten', 'Als je ons een bericht stuurt'],
      ['hosting', 'Wat de hosting bewaart'],
      ['cookies', 'Wat je browser bewaart'],
      ['sportcast', 'De Sportcast en YouTube'],
      ['andere-sites', 'Andere sites'],
      ['vragen', 'Vragen en klachten'],
    ])
  })

  it('shows the first paragraph under the h1 as the intro, in a b, and no other paragraph', () => {
    expect(html).toContain('</h1><p class="hf-intro"><b>Je bent welkom')
    expect(html.match(/class="hf-intro"/g)).toHaveLength(1)
    expect(html.match(/<b>/g)).toHaveLength(1)
  })

  it('welcomes the visitor and says that the site sets no cookies, follows nobody and loads nothing from another domain', () => {
    expect(html).toContain('<b>Je bent welkom en we willen zo weinig mogelijk van je weten.')
    expect(html).toContain(
      'De site zet geen cookies, tenzij je inlogt, volgt niemand en laadt niets van een ander domein.</b></p></div>',
    )
    expect(html).not.toContain('Toch moeten we')
    expect(html).not.toContain('niks van je te weten')
  })

  it('has the approved text about the counting, word for word', () => {
    const card = /<section class="hf-card" aria-labelledby="tellen">.*?<\/section>/s.exec(plain)?.[0] ?? ''
    const paragraphs = [...card.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, paragraph]) => paragraph)

    expect(paragraphs).toEqual([
      'We tellen hoeveel bezoekers de site heeft en welke pagina’s ze bekijken. Dat doen we met GoatCounter, een dienst uit Ierland met servers in Finland en Duitsland.',
      'Je browser vraagt dat alleen aan onze eigen site. Wij geven het door aan GoatCounter: de pagina en de titel ervan, waar je vandaan kwam, de breedte van je scherm, je IP-adres en de naam van je browser.',
      'GoatCounter gebruikt je IP-adres en je browser om te zien dat je vandaag al geweest bent, en onthoudt dat hoogstens acht uur, alleen in het geheugen. Het IP-adres en de volledige naam van je browser schrijft GoatCounter nergens op. Het bewaart alleen totalen, zoals hoeveel bezoekers Firefox gebruikten. Wij schrijven ze ook nergens op.',
      'De totalen zijn alleen voor de eigenaar. GoatCounter zet niets op je apparaat. Wij ook niet.',
      'Wil je niet geteld worden? Zet in je browser Do Not Track of Global Privacy Control aan. Dan sturen we niets door. Op de pagina’s van je account en op het beheer tellen we nooit.',
    ])
  })

  it('says that the hosting keeps logs with IP addresses and browser names, that the editors can see them and what we use them for', () => {
    const paragraph = html.match(/<p[^>]*>(Onze hosting.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain('logbestanden bij, met onder meer je IP-adres en de naam van je browser')
    expect(paragraph).toContain('De redactie kan ze zien in het beheerpaneel van de host.')
    expect(paragraph).toContain('We gebruiken ze alleen om te controleren of de site goed werkt')
    expect(paragraph).toContain('we bewaren er zelf niets van')
    expect(paragraph).not.toContain('Wij kunnen daar niet bij')
  })

  it('says that the browser keeps the choice of the theme button on the device, that we do not see it, and how to remove it', () => {
    const paragraph = html.match(/<p[^>]*>(Kies je met de knop.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain('bewaart je browser die keuze, alleen op dit apparaat')
    expect(paragraph).toContain('Wij zien dat niet.')
    expect(paragraph).toContain('Wis de gegevens van de site in je browser om ze weg te halen.')
  })

  it('says in one sentence that the browser keeps one page of the site for when there is no connection, with nothing about the visitor', () => {
    const paragraph = html.match(/<p[^>]*>(Kies je met de knop.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain(
      'Je browser bewaart ook één pagina van de site, zonder gegevens over jou, voor als je geen verbinding hebt.',
    )
    // The way to remove them comes after both, so it holds for the page too.
    expect(paragraph).toMatch(/geen verbinding hebt\. Wis de gegevens van de site in je browser om ze weg te halen\.$/)
  })

  it('says that an editor who logs in to the admin gets a cookie, with a number and nothing about the visitor', () => {
    const paragraph = html.match(/<p[^>]*>(Een redacteur die inlogt.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain('Een redacteur die inlogt in het beheer krijgt een cookie.')
    expect(paragraph).toContain('een nummer voor die sessie, niets over jou')
    expect(paragraph).toContain('hooguit 14 dagen, en 9 dagen zonder gebruik')
  })

  it('says that the browser of that editor also keeps a sign for the menu, which holds nothing and goes nowhere', () => {
    const paragraph = html.match(/<p[^>]*>(Een redacteur die inlogt.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain('bewaart de browser van die redacteur een teken dat zegt: hier is iemand ingelogd')
    expect(paragraph).toContain('Het teken bevat geen gegevens, gaat nergens heen en verandert alleen dat menu')
  })

  it('says that the browser of that editor keeps the input of a match report on the device, until it is saved', () => {
    const paragraph = html.match(/<p[^>]*>(Een redacteur die inlogt.*?)<\/p>/)?.[1] ?? ''

    expect(paragraph).toContain('bewaart ook de invoer van dat formulier op dit apparaat')
    expect(paragraph).toContain('tot het verslag is opgeslagen, hij uitlogt of er dertig dagen voorbij zijn')
    expect(paragraph).toContain('Die invoer gaat nergens heen.')
  })

  it('says in paragraphs, not a list, what the counting, the logs, the theme, the cookie of the admin, email, the Sportcast, other sites, questions and complaints are about', () => {
    const paragraphs = [...withoutIcons(plain).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, paragraph]) => paragraph)

    expect(html).not.toMatch(/<(ul|ol|li)[ >]/)
    expect(paragraphs).toHaveLength(27)
    expect(paragraphs[1]).toContain('We tellen hoeveel bezoekers')
    expect(paragraphs[6]).toContain('Met een account bewaren we')
    expect(paragraphs[8]).toContain('Schrijf je een verhaal voor Fan ’e tribune')
    expect(paragraphs[15]).toContain('herinnering voor de Foarsizzing')
    expect(paragraphs[16]).toContain('dan komt het in de mailbox van de redactie')
    expect(paragraphs[16]).toContain('bewaren het tot de zaak is afgehandeld, hoogstens een jaar')
    expect(paragraphs[16]).not.toContain('slaat niets op')
    expect(paragraphs[17]).toContain('Stuur je ons iets via een pagina, dan mailen we je bericht en het adres')
    expect(paragraphs[17]).toContain('Je naam en e-mailadres hoef je niet te geven. We bewaren het hoogstens een jaar')
    expect(paragraphs[18]).toContain(
      'Een bericht uit een formulier bewaren we ook op de site, hoogstens een jaar, en een AI-assistent (Claude) kan helpen het te verwerken.',
    )
    expect(paragraphs[19]).toContain('logbestanden bij, met onder meer je IP-adres')
    expect(paragraphs[20]).toContain('Kies je met de knop bovenaan een licht of donker thema')
    expect(paragraphs[21]).toContain('Een redacteur die inlogt')
    expect(paragraphs[22]).toContain('Een fan die inlogt')
    expect(paragraphs[23]).toContain('De afleveringen van de Sportcast halen we bij YouTube op')
    expect(paragraphs[24]).toContain('Klik je op een aflevering, dan ga je naar YouTube.')
    expect(paragraphs[25]).toContain('Klik je door naar een medium of naar ons forum, dan verlaat je deze site.')
    expect(paragraphs[26]).toContain('Vragen over je gegevens stel je aan de redactie')
    expect(paragraphs[26]).toContain('Autoriteit Persoonsgegevens')
  })

  it('says, word for word, what we do with the Sportcast and YouTube', () => {
    const card = /<section class="hf-card" aria-labelledby="sportcast">.*?<\/section>/s.exec(plain)?.[0] ?? ''
    const paragraphs = [...withoutIcons(card).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, paragraph]) =>
      paragraph!.replace(/<[^>]*>/g, ''),
    )

    expect(paragraphs).toEqual([
      'De afleveringen van de Sportcast halen we bij YouTube op, met YouTube API Services. Onze server doet dat. Je browser vraagt niets aan YouTube, en we sturen YouTube niets over jou. We bewaren alleen de titel, de link, de tijd en de duur van een aflevering.',
      'Klik je op een aflevering, dan ga je naar YouTube. Daar gelden de voorwaarden van YouTube en het privacybeleid van Google.',
    ])
  })

  it('no longer says that we have no data of the visitor', () => {
    expect(html).not.toContain('we hebben geen gegevens van je')
  })

  it('draws the icon for a link to another site behind the links to other sites only, hidden from screen readers', () => {
    const iconLinks = [
      ...plain.matchAll(
        /<a href="([^"]*)">(?:[^<]*)<span class="hf-icon-word">[^<]*<span class="hf-icon-tail">[^<]*<svg aria-hidden="true"/g,
      ),
    ]

    expect(iconLinks.map(([, href]) => href)).toEqual([
      'https://www.youtube.com/t/terms',
      'https://www.google.com/policies/privacy',
      'https://www.autoriteitpersoonsgegevens.nl',
    ])
    // The other icon is the envelope before the address.
    expect(plain.match(/<svg /g)).toHaveLength(4)
  })

  it('draws the envelope in front of the address, hidden from screen readers', () => {
    expect(html).toMatch(
      /<a href="mailto:fansite@heerenveen\.org"><span class="hf-icon-head"><svg aria-hidden="true" class="hf-icon"[^>]*>.*?<\/svg>f<\/span>ansite@heerenveen\.org<\/a>/,
    )
  })

  it('links to the contact form, the editors by email, YouTube, Google and the Autoriteit Persoonsgegevens, and to nothing else', () => {
    expect(links).toEqual([
      // To delete your own story, and to ask for one you can't delete yourself (#2230).
      ['/fans/mijn-account', 'Mijn account'],
      ['/contact?onderwerp=verwijderen', 'het contactformulier'],
      ['/fans/mijn-account', 'Mijn account'],
      ['/contact', 'Contact'],
      ['https://www.youtube.com/t/terms', 'voorwaarden van YouTube'],
      ['https://www.google.com/policies/privacy', 'privacybeleid van Google'],
      ['mailto:fansite@heerenveen.org', 'fansite@heerenveen.org'],
      ['https://www.autoriteitpersoonsgegevens.nl', 'Autoriteit Persoonsgegevens'],
    ])
  })
})

describe('the part of the page Privacy about accounts', () => {
  const day = 24 * 60 * 60 * 1000
  const text = withoutIcons(plain)

  it('says in the first sentence that the site sets no cookies unless you log in', () => {
    expect(html).toContain('De site zet geen cookies, tenzij je inlogt, volgt niemand en laadt niets')
  })

  it('has the part about accounts after the counting and before the messages, with the anchor account', () => {
    expect(plain.match(/<h2[^>]*id="([^"]*)"/g)?.map((tag) => tag.match(/id="([^"]*)"/)?.[1])).toEqual([
      'tellen',
      'account',
      'berichten',
      'hosting',
      'cookies',
      'sportcast',
      'andere-sites',
      'vragen',
    ])
    expect(headingAnchors(html)).toContainEqual(['account', 'Als je een account maakt'])
  })

  it('describes the cookie of supporters, its path, the sign in the browser and why there is no cookie notice', () => {
    expect(supporterKind.cookie).toMatchObject({ name: 'fans-sessie', path: '/fans' })
    expect(text).toContain(
      'Een fan die inlogt, krijgt ook een cookie. Het bevat een nummer voor die sessie, niets over jou.',
    )
    expect(text).toContain('alleen naar pagina&#x27;s onder /fans')
    expect(text).toContain('een teken met je schermnaam')
    expect(text).toContain('Een cookiemelding vragen we niet: dit cookie is nodig voor iets waar je zelf om vraagt')
  })

  it('gives the numbers of the code: 90 days idle, a year at most, 15 minutes, 24 months, 30 days, 12 months', () => {
    expect(supporterKind.idleLifetime / day).toBe(90)
    expect(text).toContain('tot 90 dagen na je laatste bezoek, en hoogstens een jaar na het inloggen')
    expect(supporterKind.absoluteLifetime / day).toBe(365)
    expect(supporterKind.linkLifetime / 60_000).toBe(15)
    expect(text).toContain('Een link of een code uit een mail werkt 15 minuten.')
    expect(unusedMonths).toBe(24)
    expect(text).toContain('Gebruik je het twee jaar niet')
    expect(graceDays).toBe(30)
    expect(text).toContain('het account verdwijnt 30 dagen later')
    expect(monthsKept).toBe(12)
    expect(text).toContain('bewaren we 12 maanden een code van het e-mailadres')
  })

  it('says what we keep, what we do not keep, what others see and what closing does', () => {
    expect(text).toContain('Met een account bewaren we je schermnaam, je e-mailadres')
    expect(text).toContain('We bewaren geen IP-adres, geen gegevens over je browser, geen echte naam')
    expect(text).toContain('Andere fans zien je schermnaam en je punten in de standen, tenzij je dat uitzet.')
    expect(text).toContain(
      'Een goedgekeurd verhaal staat met je schermnaam bij de wedstrijd of de speler, voor iedereen te zien.',
    )
    expect(text).toContain('Een account is een profiel dat je zelf maakt.')
    expect(text).toContain('Dan verdwijnen je schermnaam, je e-mailadres en je verhalen')
    expect(text).toContain('vraag het dan de redactie voordat je opheft')
    expect(text).toContain('Het adres zelf bewaren we niet.')
    expect(text).toContain('één keer als je account twee jaar niet is gebruikt')
  })

  it('says what the reminder is, how it is turned off and what we keep for it', () => {
    expect(text).toContain('Dat laatste is de herinnering voor de Foarsizzing.')
    expect(text).toContain('de dag voor een wedstrijd, als je nog niet hebt voorspeld')
    expect(text).toContain('een link om de herinnering zonder inloggen uit te zetten')
    expect(text).toContain('Daar staat geen adres bij. Het verdwijnt met je account, en een maand na de wedstrijd.')
    expect(keepRecordDays).toBe(30)
  })

  it('names the answers to the Fankwis among what an account keeps', () => {
    expect(text).toContain(
      'Doe je mee aan de Fankwis, dan bewaren we je antwoorden, je score en het moment waarop je ze verstuurde.',
    )
  })

  it('links to Mijn account', () => {
    expect(plain).toContain('<a href="/fans/mijn-account">Mijn account</a>')
  })
})
