import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import type { MailBlock } from './mail-frame.ts'

import { frameMail, mailColours, mailSizes, mailSpace } from './mail-frame.ts'

const tokens = path.join(import.meta.dirname, '../../design-system/src/tokens')
const colourCss = readFileSync(path.join(tokens, 'colour.css'), 'utf8')
const spaceCss = readFileSync(path.join(tokens, 'space.css'), 'utf8')
const typeCss = readFileSync(path.join(tokens, 'typography.css'), 'utf8')

/** The value of the first declaration of a custom property. */
const declared = (css: string, name: string) => new RegExp(`--hf-${name}:\\s*([^;]+);`, 'u').exec(css)?.[1]?.trim()

const hexOf = (reference: string) => {
  const name = /var\(--hf-([a-z0-9-]+)\)/u.exec(reference)?.[1] ?? ''
  const value = declared(colourCss, name) ?? ''

  // The short form of white and black.
  return value.length === 4 ? `#${[...value.slice(1)].map((sign) => sign + sign).join('')}` : value
}

/** The contrast of two colours, as WCAG measures it. */
function contrast(one: string, other: string) {
  const luminance = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
      const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255

      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })

    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [high = 0, low = 0] = [luminance(one), luminance(other)].toSorted((a, b) => b - a)

  return (high + 0.05) / (low + 0.05)
}

const inverted = (hex: string) =>
  `#${[1, 3, 5].map((at) => (255 - Number.parseInt(hex.slice(at, at + 2), 16)).toString(16).padStart(2, '0')).join('')}`

const blocks: MailBlock[] = [
  { text: 'Een zin met <b> en &.\nEen tweede regel.', type: 'paragraph' },
  {
    columns: ['Verschil', 'Onze invoer', 'Wikipedia'],
    name: 'Wat er verschilt',
    rows: [['Minuut', '75’ Sem <de> Vries', 'Tom & Jansen']],
    type: 'table',
  },
  { href: 'https://acc.sc.heerenveen.org/beheer/wedstrijden/1', text: 'Beslis op de pagina', type: 'link' },
  { text: 'Alle doelpunten', type: 'heading' },
  { quiet: true, text: 'Zie https://example.org', type: 'paragraph' },
]

const frame = (environment: 'acceptance' | 'production' = 'acceptance') =>
  frameMail({ blocks, environment, subject: '[acceptatie] Kop <1> & meer' })

describe('the colours, the space and the letters of a mail', () => {
  it('are the values of the design tokens, in light and in dark', () => {
    for (const { dark, light, token } of Object.values(mailColours)) {
      const [, lightToken = '', darkToken = ''] =
        /^light-dark\((var\([^)]+\)),\s*(var\([^)]+\))\)$/u.exec(declared(colourCss, `colour-${token}`) ?? '') ?? []

      expect({ dark: hexOf(darkToken), light: hexOf(lightToken), token }).toEqual({ dark, light, token })
    }
  })

  it('has space and sizes of letters from the tokens', () => {
    const pixels = (css: string, name: string) => Number.parseFloat(declared(css, name) ?? '') * 16

    expect(mailSpace).toEqual({
      l: pixels(spaceCss, 'space-l'),
      m: pixels(spaceCss, 'space-m'),
      s: pixels(spaceCss, 'space-s'),
      xs: pixels(spaceCss, 'space-xs'),
    })
    expect(mailSizes).toMatchObject({
      body: pixels(typeCss, 'body-font-size'),
      name: pixels(typeCss, 'headline-font-size'),
      small: pixels(typeCss, 'meta-font-size'),
      table: pixels(typeCss, 'heading-4-font-size'),
    })

    const [least = 0, most = 0] = [...(declared(typeCss, 'heading-2-font-size') ?? '').matchAll(/([\d.]+)rem/gu)]
      .map((match) => Number(match[1]) * 16)
      .filter((_, at) => at !== 1)

    expect(mailSizes.title).toBeGreaterThanOrEqual(least)
    expect(mailSizes.title).toBeLessThanOrEqual(most)
  })

  it('gives text 4.5:1 on the page in light, in dark and when a mail program inverts them', () => {
    const { heading, link, page, secondary, text } = mailColours

    for (const colour of [heading, link, secondary, text]) {
      expect(contrast(colour.light, page.light)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(colour.dark, page.dark)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(inverted(colour.light), inverted(page.light))).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('the frame of a mail', () => {
  it('escapes what comes from outside, in the body, the table, the heading and the title', () => {
    const { html } = frame()

    expect(html).toContain('Een zin met &#60;b&#62; en &#38;.<br>Een tweede regel.')
    expect(html).toContain('Sem &#60;de&#62; Vries')
    expect(html).toContain('Tom &#38; Jansen')
    expect(html).toContain('>Kop &#60;1&#62; &#38; meer</h1>')
    expect(html).not.toContain('<de>')
    expect(html).not.toContain('<1>')
  })

  it('asks no server for anything: the only addresses are those of links a reader may click', () => {
    const html = frameMail({ blocks: blocks.slice(0, 4), environment: 'acceptance', subject: 'Kop' }).html ?? ''
    const withoutLinks = html.replaceAll(/<a [^>]*href="https:\/\/[^"]*"[^>]*>/gu, '')

    expect(withoutLinks).not.toMatch(/https?:/u)
    expect(html).not.toMatch(/url\(|@import|<link|<script|data:/u)
    expect([...html.matchAll(/ src="([^"]+)"/gu)].map((match) => match[1])).toEqual(['cid:schild@fansite'])
  })

  it('has the shield as an attached PNG of 96 pixels with an empty text alternative', () => {
    const { attachments, html } = frame()
    const [shield] = attachments ?? []
    const bytes = Buffer.from(shield?.content ?? '', 'base64')

    expect(shield).toMatchObject({ cid: 'schild@fansite', contentType: 'image/png' })
    expect(bytes.subarray(1, 4).toString()).toBe('PNG')
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([96, 96])
    expect(html).toContain('<img src="cid:schild@fansite" width="32" height="32" alt=""')
  })

  it('is Dutch, has heads with a scope and marks the layout tables as layout', () => {
    const html = frame().html ?? ''

    expect(html).toContain('<html lang="nl">')
    expect(html.match(/scope="col"/gu)).toHaveLength(3)
    expect(html.match(/scope="row"/gu)).toHaveLength(1)
    expect(html.match(/<table role="presentation"/gu)).toHaveLength(3)
    expect(html).toContain('<table aria-label="Wat er verschilt"')
    expect(html).toContain('prefers-color-scheme: dark')
  })

  it('says the same in plain text, without the heading, with the signature at the end', () => {
    expect(frame().text).toBe(
      [
        'Een zin met <b> en &.\nEen tweede regel.',
        '',
        'WAT ER VERSCHILT',
        '',
        'Minuut',
        'Onze invoer: 75’ Sem <de> Vries',
        'Wikipedia: Tom & Jansen',
        '',
        'Beslis op de pagina:',
        'https://acc.sc.heerenveen.org/beheer/wedstrijden/1',
        '',
        'ALLE DOELPUNTEN',
        'Zie https://example.org',
        '',
        'Omgeving: acceptatie (https://acc.sc.heerenveen.org).',
        '',
        '--',
        'sc Heerenveen Fansite',
        'https://acc.sc.heerenveen.org',
        '',
      ].join('\n'),
    )
  })

  it('takes the environment out of the heading and names it only outside production', () => {
    expect(frame().html).toContain('Omgeving: acceptatie (acc.sc.heerenveen.org).')
    expect(frame().subject).toBe('[acceptatie] Kop <1> & meer')

    const live = frame('production')

    expect(live.html).not.toContain('Omgeving')
    expect(live.text).not.toContain('Omgeving')
    expect(live.text).toContain('https://sc.heerenveen.org\n')
  })

  it('refuses a link that is no web address', () => {
    expect(() =>
      frameMail({
        blocks: [{ href: 'javascript:alert(1)', text: 'x', type: 'link' }],
        environment: 'local',
        subject: 'x',
      }),
    ).toThrow('http or https')
  })
})

describe('the parts of a mail that asks or passes something on', () => {
  const parts: MailBlock[] = [
    { plain: 'Zonder knop.', text: 'Gebruik de knop.', type: 'paragraph' },
    { href: 'https://example.org/in?t=a&u=b', plain: 'Open deze link', text: 'Inloggen', type: 'button' },
    { code: '012345', type: 'code' },
    { lead: 'Niet zelf?', text: 'Doe niets.', type: 'paragraph' },
    {
      rows: [
        { label: 'Naam', value: '<i>Jan</i>' },
        { href: 'mailto:jan@example.org', label: 'E-mailadres', value: 'jan@example.org' },
      ],
      type: 'fields',
    },
    {
      items: [
        {
          links: [{ href: 'https://example.org/a', text: 'Bij de bron' }],
          meta: 'Bron & zoon',
          title: 'Kop <b>',
        },
      ],
      type: 'list',
    },
    { link: { href: 'https://example.org/uit', text: 'Zet hem uit' }, quiet: true, text: 'Genoeg?', type: 'paragraph' },
    { href: 'https://example.org/in?t=a&u=b', type: 'address' },
  ]
  const mail = () => frameMail({ blocks: parts, environment: 'acceptance', environmentLine: false, subject: 'Kop' })

  it('has a button, the code, a table of fields with row heads and a numbered list', () => {
    const html = mail().html ?? ''

    expect(html).toContain('<td class="m-button" style="background-color:#05326f;border-radius:6px">')
    expect(html).toContain('<a class="m-button-text" href="https://example.org/in?t=a&#38;u=b"')
    expect(html).toContain('Werkt de knop niet? Open dit adres:<br>')
    expect(html).toContain('>012345</strong>')
    expect(html).toContain('<strong>Niet zelf?</strong> Doe niets.')
    expect(html.match(/<th [^>]*scope="row"/gu)).toHaveLength(2)
    // A label never breaks inside a word, however long the value beside it is.
    expect(html.match(/<th [^>]*scope="row" style="[^"]*white-space:nowrap/gu)).toHaveLength(2)
    expect(html).toContain('<ol ')
    expect(html).not.toContain('<i>')
    expect(html).not.toContain('<b>')
    expect(html).toContain('Bron &#38; zoon')
  })

  it('puts the bullets of a paragraph in a list under it, and on lines of their own in text', () => {
    const { html, text } = frameMail({
      blocks: [{ bullets: ['/ (96)', '<b>'], text: 'Meest bekeken:', type: 'paragraph' }],
      environment: 'production',
      subject: 'Kop',
    })

    expect(html).toContain('<li>/ (96)</li><li>&#60;b&#62;</li></ul>')
    expect(text).toContain('Meest bekeken:\n• / (96)\n• <b>\n')
  })

  it('gives the text of the button 4.5:1 on it, and has its dark colours only with a button', () => {
    const { button, buttonText } = mailColours

    expect(contrast(buttonText.light, button.light)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(buttonText.dark, button.dark)).toBeGreaterThanOrEqual(4.5)
    expect(mail().html).toContain('.m-button { background-color: #8fbbf0 !important; }')
    expect(frameMail({ blocks: [], environment: 'local', subject: 'x' }).html).not.toContain('.m-button')
  })

  it('says it in plain text, with its own wording where a part has one', () => {
    expect(mail().text).toBe(
      [
        'Zonder knop.',
        '',
        'Open deze link:',
        'https://example.org/in?t=a&u=b',
        '',
        '012345',
        '',
        'Niet zelf? Doe niets.',
        '',
        'Naam: <i>Jan</i>',
        'E-mailadres: jan@example.org',
        '',
        '1. Kop <b>',
        'Bron & zoon',
        'Bij de bron: https://example.org/a',
        '',
        'Genoeg? Zet hem uit: https://example.org/uit',
        '',
        '--',
        'sc Heerenveen Fansite',
        'https://acc.sc.heerenveen.org',
        '',
      ].join('\n'),
    )
  })

  it('takes a heading of its own and leaves the environment out when asked', () => {
    const { html, subject, text } = frameMail({
      blocks: [],
      environment: 'acceptance',
      environmentLine: false,
      heading: 'Kort',
      subject: 'Lang onderwerp',
    })

    expect(subject).toBe('Lang onderwerp')
    expect(html).toContain('>Kort</h1>')
    expect(`${html}${text}`).not.toContain('Omgeving')
  })
})
