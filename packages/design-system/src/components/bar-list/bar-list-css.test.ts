import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role, scale } from '../../tokens/colourRoles'

// jsdom doesn't apply rules in a cascade layer, so the test reads the files' text, without the
// comments.
const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('the track of a bar list', () => {
  it('is the colour of a bar track, or the track of the card it is on', () => {
    expect(read('bar-list/bar-list.css')).toContain(
      'background-color: var(--hf-card-track, var(--hf-colour-background-bar-track));',
    )
  })

  it('stays grey-100 in light, a step darker than the page, so it shows on a white card too', () => {
    expect(role('background-bar-track').light).toBe(scale('grey-100'))
    expect(fallback('background-bar-track')).toBe(scale('grey-100'))
    expect(role('background-page').light).toBe(scale('grey-50'))
    expect(fallback('background-page')).toBe(scale('grey-50'))
  })

  it('stays the colour of the page in dark', () => {
    expect(role('background-bar-track').dark).toBe(role('background-page').dark)
  })

  it('is the tint of the track of a switch on a soft card, so it shows against the blue', () => {
    const soft = read('card/card.css').match(/\.hf-card-soft \{[^}]*\}/s)?.[0] ?? ''

    expect(soft).toContain('--hf-card-track: var(--hf-colour-background-track);')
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
    expect(list.match(/border-radius: var\(--hf-radius-bar\)/g)).toHaveLength(2)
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
        /\.hf-bar-list-highlight \.hf-bar-list-track:not\(\.hf-bar-list-parts\),\s*\.hf-bar-list-highlight \.hf-bar-list-whole:not\(\.hf-bar-list-segments\),\s*\.hf-bar-list-highlight \.hf-bar-list-known \{[^}]*\}/s,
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
  const rule = (selector: string) => css.match(new RegExp(`\\n {2}\\.${selector} \\{[^}]*\\}`))?.[0] ?? ''

  it('differ by their shape: the grey is filled, no line-up a line on the floor, to play an outline', () => {
    expect(rule('hf-bar-list-known')).toContain('background-color')
    expect(rule('hf-bar-list-unknown')).toContain('border-block-end: 2px solid var(--hf-colour-chart-unknown);')
    expect(rule('hf-bar-list-unknown')).not.toContain('background')
    expect(rule('hf-bar-list-to-play')).toContain('border: 1px solid var(--hf-colour-chart-unknown);')
    expect(rule('hf-bar-list-to-play')).not.toContain('background')
  })

  it.each(['light', 'dark'] as const)('hold 3:1 on a card and on a soft card in %s', (theme) => {
    for (const surface of ['background-surface', 'background-surface-soft'] as const) {
      expect(contrast(role('chart-unknown')[theme], role(surface)[theme])).toBeGreaterThanOrEqual(3)
    }
  })

  it('keep their shapes in forced colours', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-bar-list-known \{\s*background-color: GrayText;/)
    expect(forced).toMatch(/\.hf-bar-list-unknown \{\s*border-block-end-color: GrayText;/)
    expect(forced).toMatch(/\.hf-bar-list-to-play \{\s*border-color: CanvasText;/)
  })
})
