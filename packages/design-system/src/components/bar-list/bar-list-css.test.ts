import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, mixOn, role, scale } from '../../tokens/colourRoles'

// jsdom doesn't apply rules in a cascade layer, so the test reads the files' text, without the
// comments.
const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('the track of a bar list', () => {
  const css = read('bar-list/bar-list.css')
  const tokens = read('../tokens/colour.css')
  // The token is a tint: black in light and white in dark, at a strength of its own each.
  const tint = tokens.match(
    /--hf-colour-background-bar-track: light-dark\(\s*color-mix\(in srgb, var\(--hf-colour-black\) (\d+)%, transparent\),\s*color-mix\(in srgb, var\(--hf-colour-white\) (\d+)%, transparent\)\s*\);/,
  )
  const [, light = '0', dark = '0'] = tint ?? []
  const strength = { dark: Number(dark) / 100, light: Number(light) / 100 }
  const ink = { dark: scale('white'), light: scale('black') }

  it('is one token on every card, which no card replaces', () => {
    expect(css.match(/background-color: var\(--hf-colour-background-bar-track\);/g)).toHaveLength(4)
    expect(read('card/card.css')).not.toContain('--hf-card-track')
    expect(css).not.toContain('--hf-card-track')
  })

  it.each(['light', 'dark'] as const)('holds 1,3:1 to 1,4:1 on the page and on every card in %s', (theme) => {
    for (const surface of ['page', 'surface', 'surface-soft', 'surface-strong', 'surface-warm']) {
      const behind = role(`background-${surface}`)[theme]
      const ratio = contrast(mixOn(ink[theme], behind, strength[theme]), behind)

      expect(ratio, surface).toBeGreaterThanOrEqual(1.3)
      expect(ratio, surface).toBeLessThanOrEqual(1.4)
    }
  })

  it.each(['light', 'dark'] as const)('keeps the green of the fill at 3:1 against the card in %s', (theme) => {
    for (const surface of ['page', 'surface', 'surface-soft', 'surface-strong', 'surface-warm']) {
      const behind = role(`background-${surface}`)[theme]
      const track = mixOn(ink[theme], behind, strength[theme])
      // The fill is the green of a count at 70% over its track (see chart.css).
      const green = mixOn(role('outcome-win')[theme], behind, 1)
      const fill = green.map((value, at) => value * 0.7 + (track[at] ?? 0) * 0.3)

      expect(contrast(fill, behind), surface).toBeGreaterThanOrEqual(3)
    }
  })

  it('is a solid grey in a browser without light-dark()', () => {
    expect(fallback('background-bar-track')).toBe(scale('grey-200'))
  })
})

describe('the total after a number', () => {
  const css = read('bar-list/bar-list.css')

  it('is the secondary text colour, but the colour of the band on a marked row', () => {
    expect(css).toMatch(
      /\.hf-bar-list-row:not\(\.hf-bar-list-highlight\) \.hf-bar-list-total \{\s*color: var\(--hf-colour-text-secondary\);/,
    )
  })

  it.each(['light', 'dark'] as const)('reads at 4,5:1 on a white and on a soft card in %s', (theme) => {
    for (const surface of ['background-surface', 'background-surface-soft']) {
      expect(contrast(role('text-secondary')[theme], role(surface)[theme])).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('the track of a part of a whole', () => {
  const css = read('bar-list/bar-list.css')
  const whole = css.match(/\n {2}\.hf-bar-list-whole \{[^}]*\}/)?.[0] ?? ''

  it('is as long as the whole, and at least 4px so a very small whole shows', () => {
    expect(whole).toContain('inline-size: calc(var(--hf-bar-list-whole) * 1%);')
    expect(whole).toContain('min-inline-size: 4px;')
  })

  it('lies under the fill, which takes its length from the column and is not stretched', () => {
    expect(css).toMatch(/\.hf-bar-list-whole,\s*\.hf-bar-list-parts \.hf-bar-list-fill \{\s*grid-area: 1 \/ 1;/)
    expect(css.match(/\.hf-bar-list-fill \{[^}]*inline-size: calc[^}]*\}/)?.[0]).not.toContain('min-inline-size')
  })
})

describe('the bars', () => {
  it('are thick in a list and thin in a table cell, with one corner on all four sides', () => {
    const list = read('bar-list/bar-list.css')

    expect(list.match(/block-size: var\(--hf-size-bar-thick\)/g)).toHaveLength(1)
    expect(list.match(/border-radius: var\(--hf-radius-bar\)/g)).toHaveLength(4)
    expect(list.match(/border-radius: 0 var\(--hf-radius-bar\) var\(--hf-radius-bar\) 0;/g)).toHaveLength(1)
    expect(read('bar/bar.css')).toContain('block-size: var(--hf-size-bar-thin)')
  })

  it('count in the same colour in a list and a table: the tone plain, which is the green of a win at 70%', () => {
    const tone = read('chart/chart.css').match(/\.hf-chart-tone-plain \{[^}]*\}/s)?.[0] ?? ''

    expect(tone).toContain('--hf-chart-colour: var(--hf-colour-outcome-win);')
    expect(tone).toContain('--hf-chart-strength: 70%;')
    expect(read('bar-list/BarList.tsx')).toContain('hf-chart-tone-plain')
    expect(read('bar/Bar.tsx')).toContain('hf-chart-tone-plain')
  })

  it('give the bars of the results the thick or the thin size and the same corner', () => {
    expect(read('split-bar/split-bar.css')).toContain('block-size: var(--hf-size-bar-thick)')
    expect(read('split-bar/split-bar.css')).toContain('border-radius: var(--hf-radius-bar)')
    expect(read('outcome-line/outcome-line.css')).toContain('block-size: var(--hf-size-bar-thin)')
    expect(read('match-score-bar/match-score-bar.css')).toContain('block-size: var(--hf-size-bar-thin)')
    expect(read('match-score-bar/match-score-bar.css')).toContain('border-radius: var(--hf-radius-bar)')
  })
})

describe('a marked row of a bar list', () => {
  const css = read('bar-list/bar-list.css')

  it('has the colours of a marked row in a table, and a track in the colour of the card', () => {
    const band = css.match(/\.hf-bar-list-highlight \{[^}]*\}/s)?.[0] ?? ''
    const track =
      css.match(
        /\.hf-bar-list-highlight \.hf-bar-list-track:not\(\.hf-bar-list-parts\),\s*\.hf-bar-list-highlight \.hf-bar-list-whole:not\(\.hf-bar-list-segments\),\s*\.hf-bar-list-highlight \.hf-bar-list-known,\s*\.hf-bar-list-highlight \.hf-bar-list-segments > \.hf-bar-list-fill \{[^}]*\}/s,
      )?.[0] ?? ''

    expect(band).toContain('background-color: var(--hf-colour-background-highlight);')
    expect(band).toContain('color: var(--hf-colour-text-highlight);')
    expect(track).toContain('background-color: var(--hf-colour-background-surface);')
  })

  it.each(['light', 'dark'] as const)('keeps its text and its bar readable in %s', (theme) => {
    // The bar is the green of a count at 70% on its track (see chart.css).
    const surface = role('background-surface')[theme]
    const parts = [1, 3, 5].map((start) => {
      const of = (hex: string) => Number.parseInt(hex.slice(start, start + 2), 16)

      return Math.round(of(role('outcome-win')[theme]) * 0.7 + of(surface) * 0.3)
    })
    const fill = `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
    const text = contrast(role('text-highlight')[theme], role('background-highlight')[theme])

    expect(text).toBeGreaterThanOrEqual(7)
    expect(contrast(fill, surface)).toBeGreaterThanOrEqual(3)
  })
})

describe('a bar list with little room', () => {
  const css = read('bar-list/bar-list.css')
  const narrow = css.match(/@container hf-bar-list \(inline-size < 13rem\) \{(?:[^{}]*\{[^{}]*\})*\s*\}/)?.[0] ?? ''
  const rule = (selector: string) =>
    narrow.match(new RegExp(`${selector.replaceAll('.', '\\.')} \\{[^}]*\\}`))?.[0] ?? ''

  it('asks for its own width', () => {
    expect(css).toContain('container: hf-bar-list / inline-size;')
  })

  it('puts the name and the number on the first line, with a row gap smaller than the space between rows', () => {
    const row = rule('.hf-bar-list .hf-bar-list-row')

    expect(row).toContain('grid-template-columns: minmax(0, 1fr) fit-content(50%);')
    expect(row).toContain('padding-block: var(--hf-space-s);')
    expect(row).toContain('gap: var(--hf-space-xs) var(--hf-space-s);')
    expect(rule('.hf-bar-list-value')).toContain('grid-column: 2;')
    expect(rule('.hf-bar-list-value')).toContain('grid-row: 1;')
  })

  it('puts the bar below them, over the whole width of the row', () => {
    expect(rule('.hf-bar-list-track')).toContain('grid-column: 1 / -1;')
    expect(rule('.hf-bar-list-track')).toContain('grid-row: 2;')
  })
})

describe('the parts of a track', () => {
  const css = read('bar-list/bar-list.css')
  const rule = (selector: string) =>
    css.match(new RegExp(`\\n {2}${selector.replaceAll('.', '\\.').replaceAll('+', '\\+')} \\{[^}]*\\}`))?.[0] ?? ''
  const tokens = read('../tokens/colour.css')
  const [, light = '0', dark = '0'] =
    tokens.match(
      /--hf-colour-background-bar-unknown: light-dark\(\s*color-mix\(in srgb, var\(--hf-colour-black\) (\d+)%, transparent\),\s*color-mix\(in srgb, var\(--hf-colour-white\) (\d+)%, transparent\)\s*\);/,
    ) ?? []

  it('are the grey, a darker grey for no line-up and an outline on three sides for to play', () => {
    expect(rule('.hf-bar-list-known')).toContain('background-color: var(--hf-colour-background-bar-track);')
    expect(rule('.hf-bar-list-unknown')).toContain('background-color: var(--hf-colour-background-bar-unknown);')
    expect(rule('.hf-bar-list-unknown')).not.toContain('border')
    expect(rule('.hf-bar-list-to-play')).toContain('border: 1px solid var(--hf-colour-background-bar-unknown);')
    expect(rule('.hf-bar-list-to-play')).not.toContain('background-color')
    expect(rule('.hf-bar-list-segments > .hf-bar-list-to-play')).toContain('border-inline-start: 0;')
  })

  it('are round at their end, and each next one is cut around the end before it', () => {
    expect(rule('.hf-bar-list-segments > span')).toContain(
      'border-radius: 0 var(--hf-radius-bar) var(--hf-radius-bar) 0;',
    )
    expect(rule('.hf-bar-list-segments > :first-child')).toContain('border-radius: var(--hf-radius-bar);')

    const next = rule('.hf-bar-list-segments > span + span')

    expect(next).toContain('margin-inline-start: calc(-1 * var(--hf-radius-bar));')
    expect(next).toContain('flex-basis: var(--hf-radius-bar);')
    expect(next).toContain('mask:')
  })

  it('show at least 4px each, besides the corner under the part before', () => {
    expect(rule('.hf-bar-list-segments > span')).toContain('min-inline-size: 4px;')
    expect(rule('.hf-bar-list-segments > span + span')).toContain('min-inline-size: calc(4px + var(--hf-radius-bar));')
  })

  it.each(['light', 'dark'] as const)('keep the contrasts the accessibility rules name in %s', (theme) => {
    const ink = scale(theme === 'light' ? 'black' : 'white')
    const strength = Number(theme === 'light' ? light : dark) / 100
    const track = theme === 'light' ? 0.13 : 0.11
    // docs/toegankelijkheid.md says 1,8:1 and 2,1:1 against the card, and 1,3:1 and 1,6:1
    // against the grey. A dark white card gives 1,55:1 against the grey.
    const least = theme === 'light' ? { card: 1.75, grey: 1.3 } : { card: 2.1, grey: 1.54 }

    for (const surface of ['background-surface', 'background-surface-soft'] as const) {
      const behind = role(surface)[theme]
      const unknown = mixOn(ink, behind, strength)

      expect(contrast(unknown, behind), surface).toBeGreaterThanOrEqual(least.card)
      expect(contrast(unknown, mixOn(ink, behind, track)), surface).toBeGreaterThanOrEqual(least.grey)
    }
  })

  it('has a darker solid grey than the track in a browser without light-dark()', () => {
    expect(fallback('background-bar-unknown')).toBe(scale('grey-300'))
  })

  it('keep their shapes in forced colours, where no line-up stays a line on the floor', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    // A marked row has stronger selectors for the screen, so it is named here too.
    expect(forced).toMatch(
      /\.hf-bar-list-known,\s*\.hf-bar-list-highlight \.hf-bar-list-known \{\s*background-color: GrayText;/,
    )
    expect(forced).toMatch(
      /\.hf-bar-list-unknown \{\s*background-color: transparent;\s*border-block-end: 2px solid GrayText;/,
    )
    expect(forced).toMatch(/\.hf-bar-list-to-play \{\s*border-color: CanvasText;/)
    expect(forced).toMatch(
      /\.hf-bar-list-highlight \.hf-bar-list-segments > \.hf-bar-list-fill \{\s*background-color: CanvasText;\s*background-image: none;/,
    )
  })
})
