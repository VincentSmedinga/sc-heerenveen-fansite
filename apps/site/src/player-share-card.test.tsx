// @vitest-environment node
import { isValidElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import type { PlayerSeason } from './player-seasons'

import { playerCardAlt, playerCardElement, playerCardOf } from './player-share-card'
import { shareCardVersion } from './share-card'
import { drawable } from './share-card-font'

// Made-up players and figures.
const season = (name: string, over: Partial<PlayerSeason> = {}) =>
  ({ assists: 2, cleanSheets: 3, conceded: 10, goals: 9, played: 8, season: name, ...over }) as PlayerSeason

type Page = Parameters<typeof playerCardOf>[0]

const pageOf = (givenName: string | undefined, surname: string, line: Page['line'] = 'aanvaller'): Page => ({
  line,
  nameParts: givenName === undefined ? { surname } : { givenName, surname },
  seasons: [],
})

/** The texts of the elements, in order. */
function textsOf(node: ReactNode): string[] {
  if (Array.isArray(node)) {
    return node.flatMap(textsOf)
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textsOf(node.props.children)
  }

  return typeof node === 'string' && node !== '' ? [node] : []
}

const cardOf = (page: Page, seasons: PlayerSeason[]) => {
  const card = playerCardOf(page, seasons)

  return { alt: playerCardAlt(card), texts: textsOf(playerCardElement(card)) }
}

const header = ['sc Heerenveen Fansite', 'sc.heerenveen.org']

describe('the share image of a player', () => {
  it('says the line, the years, the name and the figures of a full player', () => {
    const { alt, texts } = cardOf(pageOf('Jan', 'de Vries'), [season('2002/03'), season('2011/12')])

    expect(texts).toEqual([
      ...header,
      'Aanvaller',
      '2002–2012',
      'Jan',
      'de Vries',
      ...['2', 'seizoenen', '16', 'wedstrijden', '18', 'doelpunten', '4', 'assists'],
    ])
    expect(alt).toBe(
      'Jan de Vries, aanvaller, 2002–2012. 2 seizoenen; 16 wedstrijden; 18 doelpunten; 4 assists. sc.heerenveen.org',
    )
  })

  it('puts a long name on two lines, with everything in the alt text', () => {
    const page = pageOf('Jan-Willem', 'van der Heidenstra', 'verdediger')
    const card = playerCardElement(playerCardOf(page, [season('2004/05')]))
    const markup = JSON.stringify(card, (key, value: unknown) => (key.startsWith('_') ? undefined : value))

    expect(markup).toContain('"fontSize":64')
    expect(markup).not.toContain('"fontSize":84')
    expect(playerCardAlt(playerCardOf(page, [season('2004/05')]))).toMatch(
      /^Jan-Willem van der Heidenstra, verdediger, 2004\/05\. 1 seizoen; /,
    )
  })

  it('makes a very long name smaller, so it stays on the card', () => {
    const card = playerCardElement(
      playerCardOf(pageOf('Jan', 'van der Müller-Lüdenscheidt-Heidenstra-Étienne-de Vries'), [season('2004/05')]),
    )
    const sizes = [...JSON.stringify(card).matchAll(/"fontSize":(\d+),"whiteSpace"/g)].map(([, size]) => Number(size))

    expect(Math.min(...sizes)).toBeLessThan(64)
  })

  it('says under a figure that it misses seasons or assists', () => {
    const { alt, texts } = cardOf(pageOf('Jan', 'de Vries'), [
      season('2002/03', { played: undefined }),
      season('2003/04', { assistsPartly: true }),
    ])

    expect(texts).toContain('in 1 van 2 seizoenen')
    expect(texts).toContain('niet allemaal bekend')
    expect(alt).toContain('8 wedstrijden (in 1 van 2 seizoenen); 18 doelpunten; 4 assists (niet allemaal bekend).')
  })

  it('shows only the line, the years and the name without a row of figures', () => {
    const { alt, texts } = cardOf(pageOf('Jan', 'de Vries'), [])

    expect(texts).toEqual([...header, 'Aanvaller', 'Jan', 'de Vries'])
    expect(alt).toBe('Jan de Vries, aanvaller. sc.heerenveen.org')
  })

  it('names no nought we do not know, and has another mark without it (#2911)', () => {
    const nought = { assists: 0, goals: 0, played: 0 }
    const sure = cardOf(pageOf('Jan', 'de Vries'), [season('2002/03', nought)])
    const unsure = cardOf(pageOf('Jan', 'de Vries'), [season('2002/03', { ...nought, reportsPartly: true })])
    const mark = (over: Partial<PlayerSeason>) =>
      shareCardVersion(
        playerCardElement(playerCardOf(pageOf('Jan', 'de Vries'), [season('2002/03', { ...nought, ...over })])),
      )

    expect(sure.alt).toContain('0 wedstrijden; 0 doelpunten; 0 assists.')
    expect(unsure.texts).toEqual([
      ...header,
      'Aanvaller',
      '2002/03',
      'Jan',
      'de Vries',
      '1',
      'seizoen',
      '0',
      'doelpunten',
    ])
    expect(unsure.alt).toBe('Jan de Vries, aanvaller, 2002/03. 1 seizoen; 0 doelpunten. sc.heerenveen.org')
    expect(mark({ reportsPartly: true })).not.toBe(mark({}))
  })

  it('has only the line, the years and the name when no figure but the seasons is sure', () => {
    const { alt, texts } = cardOf(pageOf('Jan', 'de Vries'), [
      season('2002/03', { assists: 0, goals: 0, played: 0, reportsPartly: true, scorersPartly: true }),
    ])

    expect(texts).toEqual([...header, 'Aanvaller', '2002/03', 'Jan', 'de Vries'])
    expect(alt).toBe('Jan de Vries, aanvaller, 2002/03. sc.heerenveen.org')
  })

  it('leaves out a line we do not know, and takes the seasons of the page without figures', () => {
    const page = { ...pageOf(undefined, 'Pelé'), line: undefined, seasons: ['2002/03', '2003/04'] }
    const { alt, texts } = cardOf(page, [])

    expect(texts).toEqual([...header, '2002–2004', 'Pelé'])
    expect(alt).toBe('Pelé, 2002–2004. sc.heerenveen.org')
  })

  it('draws accents and the apostrophe, and only characters that the font has', () => {
    expect(drawable("é ć ş O'Brien Þórður")).toBe("é ć ş O'Brien Þórður")
    expect(drawable('tegen\u00addoelpunten')).toBe('tegendoelpunten')
    expect(drawable('Jan 😀中©')).toBe('Jan ')
  })

  it('has another mark when a word on it changes, and the same when nothing does', () => {
    const mark = (seasons: PlayerSeason[]) =>
      shareCardVersion(playerCardElement(playerCardOf(pageOf('Jan', 'de Vries'), seasons)))

    expect(mark([season('2002/03')])).toBe(mark([season('2002/03')]))
    expect(mark([season('2002/03')])).not.toBe(mark([season('2002/03', { goals: 10 })]))
  })
})
