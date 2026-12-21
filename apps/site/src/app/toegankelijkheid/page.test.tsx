import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { headingAnchors, withoutHeadingLinks, withoutIcons } from '#src/without-icons'

import AccessibilityPage, { generateMetadata } from './page'

const html = renderToStaticMarkup(<AccessibilityPage />)

// Without the links that the headings are, for the tests about the other links and icons.
const plain = withoutHeadingLinks(html)

/** The href and the text of each link, in the order of the page. */
const links = [...withoutIcons(plain).matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [
  href,
  label,
])

/** The words of the visible text, without the tags. */
const words = html
  .replaceAll(/<[^>]*>/g, ' ')
  .split(/\s+/)
  .filter(Boolean)

describe('the page Toegankelijkheid', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is titled Toegankelijkheid, with a description and a canonical URL of its own', () => {
    vi.stubEnv('SITE_ENV', 'acceptance')

    expect(generateMetadata()).toMatchObject({
      alternates: { canonical: 'https://acc.sc.heerenveen.org/toegankelijkheid' },
      description: expect.stringMatching(/^Wat we beloven/),
      openGraph: { title: 'Toegankelijkheid', url: 'https://acc.sc.heerenveen.org/toegankelijkheid' },
      title: 'Toegankelijkheid',
    })
  })

  it('is the one main of the page, with the statement in the wide column and the card after it', () => {
    expect(html.match(/<main/g)).toHaveLength(1)
    const statement = html.indexOf('id="nagekeken"')
    const card = html.indexOf('<section')
    expect(statement).toBeGreaterThan(-1)
    expect(card).toBeGreaterThan(statement)
  })

  it('has one h1 and the four parts of the statement as h2, in order, then the h2 of the card', () => {
    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Toegankelijkheid</h1>'])
    expect(plain.match(/<h2[^>]*>.*?<\/h2>/g)).toEqual([
      '<h2 class="hf-heading-2 hf-heading-anchored" id="belofte">Wat we beloven</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="wat-we-doen">Wat we al doen</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="contact">Hoe je ons bereikt</h2>',
      '<h2 class="hf-heading-2 hf-heading-anchored" id="nagekeken">Wanneer we het nakeken</h2>',
      '<h2 class="hf-heading-2" id="zo-testen-we">Zo testen we</h2>',
    ])
  })

  it('makes each h2 of the statement a link to itself, with a Dutch anchor that the page chose', () => {
    expect(headingAnchors(html)).toEqual([
      ['belofte', 'Wat we beloven'],
      ['wat-we-doen', 'Wat we al doen'],
      ['contact', 'Hoe je ons bereikt'],
      ['nagekeken', 'Wanneer we het nakeken'],
    ])
  })

  it('names the narrow column for a screen reader and puts the card in a soft surface', () => {
    expect(html).toMatch(/<section[^>]*aria-label="Wat we in de praktijk doen"/)
    expect(html).toContain('aria-labelledby="zo-testen-we"')
    expect(html).toMatch(/hf-card[^"]*soft|data-surface="soft"/)
  })

  it('lists what we do in practice as a real list in the card', () => {
    const list = html.match(/<ul[^>]*>(.*?)<\/ul>/)?.[1] ?? ''
    const items = [...list.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, item]) => item)

    expect(items).toEqual([
      'Een programma controleert elke pagina, in licht en donker.',
      'We meten het contrast van tekst en achtergrond.',
      'We kijken of een pagina op een smal scherm van 320 pixels breed niet zijwaarts schuift, ook met tekst op 200%.',
      'We lezen de pagina&#x27;s met grote tekst en letten op tekst die over elkaar loopt of wegvalt.',
      'Alles moet ook met alleen het toetsenbord kunnen. Dat staat op onze checklist.',
    ])
  })

  it('has no h3 to skip a level and is at most 260 words', () => {
    expect(html).not.toMatch(/<h[3-6]/)
    expect(words.length).toBeLessThanOrEqual(260)
  })

  it('aims for WCAG 2.2 AA and leaves out the sites of others', () => {
    expect(html).toContain('<p class="hf-intro"><b>We streven naar WCAG 2.2, niveau AA.')
    expect(html).toContain('niet van ons')
    expect(html).not.toMatch(/voldoet/)
  })

  it('says that accessibility matters and the measured numbers, without what the card says', () => {
    expect(html).toContain('We vinden toegankelijkheid belangrijk.')
    expect(html).toContain('Alles wat we toevoegen, maken we vanaf het begin toegankelijk.')
    expect(html).toContain('Lopende tekst haalt een contrast van 7:1')
    expect(html).not.toMatch(/een mens/)
  })

  it('says where colour is still the only difference, and that the figures of a chart are text too', () => {
    expect(html).toContain('in sommige grafieken en bij gele en rode kaarten is kleur nog het enige verschil.')
    expect(html).toContain('De cijfers van grafieken staan ook als tekst.')
  })

  it('links only to the editors by email', () => {
    expect(links).toEqual([['mailto:fansite@heerenveen.org', 'fansite@heerenveen.org']])
    expect(html).toContain('We pakken een melding zo snel mogelijk op.')
  })

  it('draws the envelope in front of the address, hidden from screen readers', () => {
    expect(html).toMatch(
      /<a href="mailto:fansite@heerenveen\.org"><span class="hf-icon-head"><svg aria-hidden="true" class="hf-icon"[^>]*>.*?<\/svg>f<\/span>ansite@heerenveen\.org<\/a>/,
    )
    expect(plain.match(/<svg /g)).toHaveLength(1)
  })

  it('shows the date of the statement in a time element with the full date', () => {
    expect(html).toContain('<time dateTime="2026-12-21">21 december 2026</time>')
  })

  it('writes the club as sc Heerenveen', () => {
    expect(html).not.toMatch(/SC Heerenveen/)
  })
})
