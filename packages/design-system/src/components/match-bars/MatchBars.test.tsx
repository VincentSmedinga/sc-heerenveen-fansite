import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role, scale } from '../../tokens/colourRoles'
import { MatchBars, type MatchBarsPlace } from './MatchBars'

const placesOf = (row: Element) => [...row.querySelectorAll<HTMLElement>('.hf-match-bars-place')]

describe('MatchBars', () => {
  it('is hidden from a screen reader', () => {
    const { container } = render(<MatchBars places={34} rows={[{ label: '2026/27', places: ['not-played'] }]} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(container.firstElementChild?.className).toBe('hf-match-bars')
  })

  it('gives every row the number of places, and leaves the rest of a short row empty', () => {
    const { container } = render(
      <MatchBars
        places={34}
        rows={[
          { label: '2005/06', places: Array<MatchBarsPlace>(34).fill({ height: 1, tone: 'whole' }) },
          { label: '2026/27', places: ['not-played', { height: 1, tone: 'whole' }, 'no-line-up'] },
        ]}
      />,
    )
    const root = container.firstElementChild as HTMLElement
    const rows = [...container.querySelectorAll('.hf-match-bars-row')]

    expect(root.style.getPropertyValue('--hf-match-bars-places')).toBe('34')
    expect(rows.map((row) => placesOf(row).length)).toEqual([34, 3])
    expect(placesOf(rows[1]!).map((place) => place.className)).toEqual([
      'hf-match-bars-place hf-match-bars-not-played',
      'hf-match-bars-place hf-match-bars-bar hf-split-bar-tone-whole',
      'hf-match-bars-place hf-match-bars-no-line-up',
    ])
  })

  it('makes room for a row with more places than it was given', () => {
    const { container } = render(
      <MatchBars places={12} rows={[{ label: '1999/00', places: Array<MatchBarsPlace>(14).fill('not-played') }]} />,
    )

    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--hf-match-bars-places')).toBe('14')
  })

  it('gives a bar its share of the full height in its tone, held between 0 and 1', () => {
    const { container } = render(
      <MatchBars
        places={34}
        rows={[
          {
            label: '2026/27',
            places: [
              { height: 0.5, tone: 'substituted' },
              { height: 1.5, tone: 'came-on' },
              { height: -1, tone: 'sent-off' },
            ],
          },
        ]}
      />,
    )
    const bars = placesOf(container)

    expect(bars.map((bar) => bar.style.getPropertyValue('--hf-match-bars-share'))).toEqual(['0.5', '1', '0'])
    expect(bars.map((bar) => bar.classList[2])).toEqual([
      'hf-split-bar-tone-substituted',
      'hf-split-bar-tone-came-on',
      'hf-split-bar-tone-sent-off',
    ])
  })

  it('shows a text in place of the bars of a row', () => {
    const { container } = render(
      <MatchBars
        places={34}
        rows={[
          { label: '2006/07', places: ['no-line-up'] },
          { label: '2007/08', text: 'geen opstellingen' },
        ]}
      />,
    )
    const rows = [...container.querySelectorAll('.hf-match-bars-row')]

    expect(rows[1]?.textContent).toBe('2007/08geen opstellingen')
    expect(rows[1]?.querySelector('.hf-match-bars-places')).toBeNull()
    expect(rows[1]?.querySelector('.hf-match-bars-text')?.textContent).toBe('geen opstellingen')
  })
})

describe('MatchBars.Legend', () => {
  const tones = [
    { label: 'De hele wedstrijd', place: 'whole' },
    { label: 'Gewisseld', place: 'substituted' },
    { label: 'Ingevallen', place: 'came-on' },
  ] as const

  it('shows only the parts it gets, each with its swatch, hidden from a screen reader', () => {
    const { container } = render(<MatchBars.Legend parts={tones} />)

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect([...container.querySelectorAll('.hf-match-bars-legend-item')].map((item) => item.textContent)).toEqual([
      'De hele wedstrijd',
      'Gewisseld',
      'Ingevallen',
    ])
    expect([...container.querySelectorAll('.hf-match-bars-swatch')].map((swatch) => swatch.className)).toEqual([
      'hf-match-bars-swatch hf-match-bars-swatch-bar hf-split-bar-tone-whole',
      'hf-match-bars-swatch hf-match-bars-swatch-bar hf-split-bar-tone-substituted',
      'hf-match-bars-swatch hf-match-bars-swatch-bar hf-split-bar-tone-came-on',
    ])
  })

  it('shows Niet gespeeld with the baseline and Geen opstelling hatched, when it gets them', () => {
    const { container } = render(
      <MatchBars.Legend
        parts={[
          ...tones,
          { label: 'Weggestuurd', place: 'sent-off' },
          { label: 'Niet gespeeld', place: 'not-played' },
          { label: 'Geen opstelling', place: 'no-line-up' },
        ]}
      />,
    )
    const items = [...container.querySelectorAll('.hf-match-bars-legend-item')]

    expect(items.map((item) => item.textContent).slice(3)).toEqual(['Weggestuurd', 'Niet gespeeld', 'Geen opstelling'])
    expect(items.slice(4).map((item) => item.firstElementChild?.className)).toEqual([
      'hf-match-bars-swatch hf-match-bars-swatch-not-played',
      'hf-match-bars-swatch hf-match-bars-swatch-no-line-up',
    ])
  })
})

// jsdom doesn't apply rules in a cascade layer, so these read the text of the files.
const css = readFileSync(join(import.meta.dirname, 'match-bars.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const rule = (selector: string) =>
  css.match(new RegExp(`${selector.replaceAll('.', '\\.')} \\{[^}]*\\}`, 'u'))?.[0] ?? ''

describe('match-bars.css', () => {
  it('makes every place as wide, from the number of places', () => {
    expect(rule('.hf-match-bars-places')).toContain(
      'grid-template-columns: repeat(var(--hf-match-bars-places), minmax(0, 1fr));',
    )
  })

  it('gives a bar at least a sliver, so a very small share still shows', () => {
    expect(rule('.hf-match-bars-bar')).toContain('block-size: max(2px, calc(var(--hf-match-bars-share) * 100%));')
  })

  it('draws the hatching straight on the card, so its 3:1 on the soft surface holds', () => {
    expect(rule('.hf-match-bars-no-line-up')).toContain('var(--hf-colour-chart-hatch)')
    expect(rule('.hf-match-bars-no-line-up')).not.toContain('background-color')
    expect(rule('.hf-match-bars-swatch-no-line-up')).not.toContain('background-color')
  })

  it('takes the baseline and the hatching from their role tokens, never the scales', () => {
    expect(rule('.hf-match-bars-not-played')).toContain('var(--hf-colour-chart-baseline)')
    expect(rule('.hf-match-bars-no-line-up')).toContain('var(--hf-colour-chart-hatch)')
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|sand|steel)-\d/u)
  })

  it('puts the label above its row where the row is narrow', () => {
    expect(css).toMatch(
      /@container hf-match-bars \(inline-size < 13em\) \{\s*\.hf-match-bars-rows \{[^}]*display: flex;/u,
    )
  })

  it('draws the bars in CanvasText and the baseline and the hatching in GrayText in forced colours', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-match-bars-bar,\s*\.hf-match-bars-swatch-bar \{\s*background-color: CanvasText;/u)
    expect(forced).toMatch(
      /\.hf-match-bars-not-played,\s*\.hf-match-bars-swatch-not-played \{\s*background-color: GrayText;/u,
    )
    expect(forced).toMatch(
      /\.hf-match-bars-no-line-up,\s*\.hf-match-bars-swatch-no-line-up \{\s*--hf-colour-chart-hatch: GrayText;/u,
    )
    // A gradient is dropped in forced colours, so the hatching opts out and draws in GrayText.
    expect(forced).toMatch(
      /@supports \(forced-color-adjust: none\) \{\s*\.hf-match-bars-no-line-up,\s*\.hf-match-bars-swatch-no-line-up \{\s*forced-color-adjust: none;/u,
    )
  })
})

describe('the colours of the places', () => {
  const soft = role('background-surface-soft')

  it('give the bars 3:1 on the soft surface, in light and dark', () => {
    for (const tone of ['appearance-whole', 'appearance-substituted', 'appearance-came-on', 'card-red']) {
      const colour = role(tone)

      expect(contrast(colour.light, soft.light), `${tone}, light`).toBeGreaterThanOrEqual(3)
      expect(contrast(colour.dark, soft.dark), `${tone}, dark`).toBeGreaterThanOrEqual(3)
    }
  })

  it('give the hatching 3:1 on the soft surface, in light and dark', () => {
    const hatch = role('chart-hatch')

    expect(hatch).toEqual({ dark: scale('steel-500'), light: scale('grey-600') })
    expect(contrast(hatch.light, soft.light)).toBeGreaterThanOrEqual(3)
    expect(contrast(hatch.dark, soft.dark)).toBeGreaterThanOrEqual(3)
  })

  it('make the baseline a quiet tint, and are the light ones in a browser without light-dark()', () => {
    expect(role('chart-baseline')).toEqual({ dark: scale('blue-700'), light: scale('blue-100') })
    expect(fallback('chart-baseline')).toBe(scale('blue-100'))
    expect(fallback('chart-hatch')).toBe(scale('grey-600'))
  })
})
