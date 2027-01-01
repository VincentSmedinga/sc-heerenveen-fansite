import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role, scale } from '../../tokens/colourRoles'
import { SplitBar } from './SplitBar'

const results = (wins: number, draws: number, losses: number) =>
  [
    { count: wins, tone: 'positive' },
    { count: draws, tone: 'neutral' },
    { count: losses, tone: 'negative' },
  ] as const

describe('SplitBar with counts that are together below 1', () => {
  const grown = (ours: number, theirs: number) => {
    const { container } = render(
      <SplitBar
        numbers
        parts={[
          { count: ours, tone: 'ours' },
          { count: theirs, tone: 'theirs' },
        ]}
        showEmpty
      />,
    )

    return [...container.querySelectorAll<HTMLElement>('.hf-split-bar-part')].map((part) =>
      Number(part.style.getPropertyValue('--hf-split-bar-count')),
    )
  }

  it('fills the whole bar, each part by its share', () => {
    expect(grown(0.75, 0)).toEqual([1, 0])
    expect(grown(0.5, 0.25)).toEqual([0.5 / 0.75, 0.25 / 0.75])
  })

  it('keeps the counts as they are from 1 together', () => {
    expect(grown(0.75, 0.5)).toEqual([0.75, 0.5])
  })
})

describe('SplitBar with showEmpty', () => {
  const pair = (ours: number, theirs: number) =>
    [
      { count: ours, text: `${ours}%`, tone: 'ours' },
      { count: theirs, tone: 'theirs' },
    ] as const

  it('keeps a part of 0 as an empty part with its number', () => {
    const { container } = render(<SplitBar numbers parts={pair(3, 0)} showEmpty />)
    const parts = [...container.querySelectorAll('.hf-split-bar-part')]

    expect(parts.map((part) => part.className)).toEqual([
      'hf-split-bar-part hf-split-bar-tone-ours',
      'hf-split-bar-part hf-split-bar-tone-theirs hf-split-bar-part-empty',
    ])
    expect(parts.map((part) => part.textContent)).toEqual(['3%', '0'])
  })

  it('makes the parts equally long when all are 0', () => {
    const { container } = render(<SplitBar numbers parts={pair(0, 0)} showEmpty />)

    expect(
      [...container.querySelectorAll<HTMLElement>('.hf-split-bar-part')].map((part) =>
        part.style.getPropertyValue('--hf-split-bar-count'),
      ),
    ).toEqual(['1', '1'])
  })

  it('leaves a part of 0 out without it, as it always did', () => {
    const { container } = render(<SplitBar numbers parts={pair(3, 0)} />)

    expect(container.querySelectorAll('.hf-split-bar-part')).toHaveLength(1)
  })
})

describe('SplitBar', () => {
  it('is hidden from a screen reader and has no text without numbers', () => {
    const { container } = render(<SplitBar parts={results(3, 1, 2)} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(container.firstElementChild?.className).toBe('hf-split-bar')
    expect(container.textContent).toBe('')
  })

  it('makes a part as wide as its count, in the colour of its tone, and leaves out a part of 0', () => {
    const { container } = render(<SplitBar parts={results(3, 0, 2)} />)
    const parts = [...container.querySelectorAll<HTMLElement>('.hf-split-bar-part')]

    expect(parts.map((part) => part.className)).toEqual([
      'hf-split-bar-part hf-chart-tone-positive',
      'hf-split-bar-part hf-chart-tone-negative',
    ])
    expect(parts.map((part) => part.style.getPropertyValue('--hf-split-bar-count'))).toEqual(['3', '2'])
  })

  it('gives the parts of how a player played a tone of their own, in the order it gets them', () => {
    const { container } = render(
      <SplitBar
        parts={[
          { count: 71, tone: 'whole' },
          { count: 18, tone: 'substituted' },
          { count: 9, tone: 'came-on' },
          { count: 2, tone: 'sent-off' },
        ]}
      />,
    )

    expect([...container.querySelectorAll('.hf-split-bar-part')].map((part) => part.className)).toEqual([
      'hf-split-bar-part hf-split-bar-tone-whole',
      'hf-split-bar-part hf-split-bar-tone-substituted',
      'hf-split-bar-part hf-split-bar-tone-came-on',
      'hf-split-bar-part hf-split-bar-tone-sent-off',
    ])
  })

  it('shows the number of each part, the Dutch way, when it has numbers', () => {
    const { container } = render(<SplitBar numbers parts={results(1250, 0, 25)} />)

    expect(container.firstElementChild?.className).toBe('hf-split-bar hf-split-bar-numbers')
    expect([...container.querySelectorAll('.hf-split-bar-part')].map((part) => part.textContent)).toEqual([
      '1.250',
      '25',
    ])
  })
})

// jsdom doesn't apply rules in a cascade layer, so these read the text of the files.
const css = readFileSync(join(import.meta.dirname, 'split-bar.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const rule = (selector: string) =>
  css.match(new RegExp(`${selector.replaceAll('.', '\\.')} \\{[^}]*\\}`, 'u'))?.[0] ?? ''

describe('split-bar.css', () => {
  it('takes the strength of a tone without numbers, and the full colour with numbers', () => {
    expect(rule('.hf-split-bar-part')).toContain('var(--hf-chart-strength, 100%)')
    expect(rule(':is\\(.hf-split-bar-numbers, .hf-split-bar-letters\\) .hf-split-bar-part')).toContain(
      'background-color: var(--hf-chart-colour);',
    )
    expect(rule(':is\\(.hf-split-bar-numbers, .hf-split-bar-letters\\) .hf-split-bar-part')).toContain(
      'color: var(--hf-colour-text-on-part);',
    )
  })

  it('lets the parts of a bar with numbers go to a next line when they do not fit', () => {
    expect(rule('.hf-split-bar-letters')).toContain('flex-wrap: wrap;')
  })

  it('takes the colours of how a player played from their role tokens, never the scales', () => {
    expect(rule('.hf-split-bar-tone-whole')).toContain('var(--hf-colour-appearance-whole)')
    expect(rule('.hf-split-bar-tone-substituted')).toContain('var(--hf-colour-appearance-substituted)')
    expect(rule('.hf-split-bar-tone-came-on')).toContain('var(--hf-colour-appearance-came-on)')
    expect(rule('.hf-split-bar-tone-sent-off')).toContain('var(--hf-colour-appearance-sent-off)')
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|sand)-\d/u)
  })
})

describe('split-bar.css for home and away', () => {
  it('takes the sand of our matches away from its role token', () => {
    expect(rule('.hf-split-bar-tone-away')).toContain('--hf-chart-colour: var(--hf-colour-venue-away);')
  })
})

describe('split-bar.css in forced colours', () => {
  const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

  it('fills a part without a number with the colour of the text', () => {
    expect(forced).toMatch(/\.hf-split-bar-part \{\s*background-color: CanvasText;/u)
  })

  it('gives a part with a number a rim, so the bar does not vanish and the number stays readable', () => {
    // A fill would be hidden by the box the browser draws behind the number.
    expect(forced).toMatch(
      /:is\(\.hf-split-bar-numbers, \.hf-split-bar-letters\) \.hf-split-bar-part \{\s*background-color: Canvas;\s*border: 2px solid CanvasText;\s*color: CanvasText;/u,
    )
  })
})

describe('the colours of the parts', () => {
  const surfaces = ['surface', 'surface-soft', 'surface-strong', 'surface-warm'] as const
  const parts = {
    'came-on': role('appearance-came-on'),
    draw: role('outcome-draw-fill'),
    loss: role('outcome-loss'),
    'sent-off': role('appearance-sent-off'),
    substituted: role('appearance-substituted'),
    whole: role('appearance-whole'),
    win: role('outcome-win'),
  }

  it('are one blue from strongest to weakest, and a red for sent off', () => {
    expect(role('appearance-whole')).toEqual({ dark: scale('blue-100'), light: scale('blue-900') })
    expect(role('appearance-substituted')).toEqual({ dark: scale('blue-300'), light: scale('blue-700') })
    expect(role('appearance-came-on')).toEqual({ dark: scale('blue-400'), light: scale('blue-500') })
    expect(role('appearance-sent-off')).toEqual({ dark: scale('red-400'), light: scale('red-600') })
  })

  it('reach 3:1 against every surface they stand on, in light and dark', () => {
    for (const [name, colour] of Object.entries(parts)) {
      for (const surface of surfaces) {
        const background = role(`background-${surface}`)

        expect(contrast(colour.light, background.light), `${name} on ${surface}, light`).toBeGreaterThanOrEqual(3)
        expect(contrast(colour.dark, background.dark), `${name} on ${surface}, dark`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('give their number 4.5:1, in light and dark', () => {
    const ink = role('text-on-part')

    for (const [name, colour] of Object.entries(parts)) {
      expect(contrast(ink.light, colour.light), `${name}, light`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(ink.dark, colour.dark), `${name}, dark`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('are the light ones in a browser without light-dark()', () => {
    expect(fallback('appearance-whole')).toBe(scale('blue-900'))
    expect(fallback('appearance-substituted')).toBe(scale('blue-700'))
    expect(fallback('appearance-came-on')).toBe(scale('blue-500'))
    expect(fallback('outcome-draw-fill')).toBe(scale('grey-550'))
    expect(fallback('appearance-sent-off')).toBe(scale('red-600'))
    expect(fallback('text-on-part')).toBe(scale('white'))
  })

  it('gives the grey part its share of the whole, for a line of its own (#2721)', () => {
    const { container } = render(
      <SplitBar
        numbers
        parts={[
          { count: 80, tone: 'whole' },
          { count: 20, tone: 'theirs' },
        ]}
      />,
    )
    const [whole, bench] = container.querySelectorAll<HTMLElement>('.hf-split-bar-part')

    expect(bench!.style.getPropertyValue('--hf-split-bar-share')).toBe('0.2')
    expect(whole!.style.getPropertyValue('--hf-split-bar-share')).toBe('')
  })
})

describe('SplitBar with letters', () => {
  const parts = [
    { count: 12, label: 'gewonnen', letter: 'W', tone: 'positive' },
    { count: 0, label: 'gelijk', letter: 'G', tone: 'neutral' },
    { count: 5, label: 'verloren', letter: 'V', tone: 'negative' },
  ] as const
  const textsOf = (container: HTMLElement, selector: string) =>
    [...container.querySelectorAll(selector)].map((element) => element.textContent)

  it('writes the letter before the number of a part, also of a part of 0 that stays', () => {
    const { container } = render(<SplitBar numbers parts={parts} showEmpty />)

    expect(textsOf(container, '.hf-split-bar-part')).toEqual(['W 12', 'G 0', 'V 5'])
  })

  it('shows the letter alone without numbers, as high as a bar with numbers, and leaves out a part of 0', () => {
    const { container } = render(<SplitBar parts={parts} />)

    expect(textsOf(container, '.hf-split-bar-part')).toEqual(['W', 'V'])
    expect(container.firstElementChild?.className).toBe('hf-split-bar hf-split-bar-letters hf-split-bar-lettered')
  })

  it('has the letter in the square of the legend, and the word in the colour of the tone', () => {
    const { container } = render(<SplitBar.Legend parts={parts} />)

    expect(textsOf(container, '.hf-split-bar-swatch')).toEqual(['W', 'V'])
    expect(container.querySelector('.hf-split-bar-legend-item')?.className).toBe(
      'hf-split-bar-legend-item hf-chart-tone-positive hf-chart-tone-text',
    )
  })

  it('leaves a bar without letters as it was', () => {
    const { container } = render(<SplitBar parts={results(3, 2, 1)} />)

    expect(container.firstElementChild?.className).toBe('hf-split-bar')
    expect(textsOf(container, '.hf-split-bar-part')).toEqual(['', '', ''])
  })
})
