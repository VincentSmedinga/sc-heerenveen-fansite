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

  it('makes a label with an href a link, and hides only what is around the links', () => {
    const { container } = render(
      <MatchBars
        places={34}
        rows={[
          { href: '#a', label: '2005/06', linkPrefix: 'Speeltijd van', places: ['not-played'] },
          { label: '2006/07', text: 'geen opstellingen' },
        ]}
      />,
    )
    const link = container.querySelector('a')!

    expect(container.firstElementChild?.hasAttribute('aria-hidden')).toBe(false)
    expect(link.getAttribute('href')).toBe('#a')
    expect(link.textContent).toBe('Speeltijd van 2005/06')
    expect(link.closest('[aria-hidden]')).toBeNull()
    expect([...container.querySelectorAll('[aria-hidden="true"]')].map((element) => element.textContent)).toEqual([
      '',
      '2006/07',
      'geen opstellingen',
    ])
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

  describe('a match without a line-up', () => {
    const runs = (row: Element) =>
      placesOf(row).map((place) =>
        place.classList.contains('hf-match-bars-no-line-up')
          ? `run of ${place.style.getPropertyValue('--hf-match-bars-run')}`
          : place.classList.contains('hf-match-bars-not-played')
            ? 'not played'
            : 'bar',
      )
    const played = { height: 1, tone: 'whole' } as const

    it('is a run of one on its own', () => {
      const { container } = render(
        <MatchBars places={34} rows={[{ label: '2002/03', places: [played, 'no-line-up', played] }]} />,
      )

      expect(runs(container)).toEqual(['bar', 'run of 1', 'bar'])
    })

    it('takes the ones that follow each other together in one run, over as many columns', () => {
      const { container } = render(
        <MatchBars
          places={34}
          rows={[{ label: '2005/06', places: [played, 'no-line-up', 'no-line-up', 'no-line-up', played] }]}
        />,
      )

      expect(runs(container)).toEqual(['bar', 'run of 3', 'bar'])
      expect(container.querySelector('.hf-match-bars-no-line-up')?.className).toBe(
        'hf-match-bars-place hf-match-bars-no-line-up',
      )
    })

    it("starts a new run after a match he played or didn't play", () => {
      const { container } = render(
        <MatchBars
          places={34}
          rows={[
            {
              label: '2006/07',
              places: ['no-line-up', 'no-line-up', played, 'no-line-up', 'not-played', 'no-line-up', 'no-line-up'],
            },
          ]}
        />,
      )

      expect(runs(container)).toEqual(['run of 2', 'bar', 'run of 1', 'not played', 'run of 2'])
    })

    it('ends a short row with a run, and leaves the rest of the row empty', () => {
      const { container } = render(
        <MatchBars
          places={34}
          rows={[
            { label: '2005/06', places: Array<MatchBarsPlace>(34).fill(played) },
            { label: '2026/27', places: [played, 'not-played', 'no-line-up', 'no-line-up'] },
          ]}
        />,
      )
      const rows = [...container.querySelectorAll('.hf-match-bars-row')]

      expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--hf-match-bars-places')).toBe('34')
      expect(runs(rows[1]!)).toEqual(['bar', 'not played', 'run of 2'])
    })

    it('has no question mark in the text of the page', () => {
      const { container } = render(
        <MatchBars places={34} rows={[{ label: '2005/06', places: ['no-line-up', 'no-line-up', 'no-line-up'] }]} />,
      )

      expect(container.textContent).toBe('2005/06')
      expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    })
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

describe('a match whose minutes nobody knows', () => {
  it('is a sliver in its tone with a question mark, with a swatch of its own', () => {
    const { container } = render(
      <>
        <MatchBars places={1} rows={[{ label: '2005/06', places: [{ height: null, tone: 'came-on' }] }]} />
        <MatchBars.Legend parts={[{ label: 'Minuten onbekend', place: 'unknown' }]} />
      </>,
    )
    const bar = container.querySelector<HTMLElement>('.hf-match-bars-bar')!

    expect(bar.classList).toContain('hf-match-bars-unknown')
    expect(bar.classList).toContain('hf-split-bar-tone-came-on')
    expect(bar.style.getPropertyValue('--hf-match-bars-share')).toBe('0')
    expect(container.querySelector('.hf-match-bars-swatch.hf-match-bars-swatch-unknown')).not.toBeNull()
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

  it('gives the bench the grey of the part theirs of a SplitBar', () => {
    const { container } = render(<MatchBars.Legend parts={[{ label: 'Op de bank', place: 'bench' }]} />)

    expect(container.querySelector('.hf-match-bars-swatch')?.className).toBe(
      'hf-match-bars-swatch hf-match-bars-swatch-bar hf-split-bar-tone-theirs',
    )
  })

  it('shows Niet gespeeld with the baseline and Geen opstelling with the grey line, when it gets them', () => {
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

    // The question mark of the swatch comes from the CSS, so the text is only the words.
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

  it('spans a run over its columns, the full height of the row', () => {
    const run = rule('.hf-match-bars-no-line-up')

    expect(run).toContain('grid-column: span var(--hf-match-bars-run, 1);')
    expect(run).toContain('align-self: stretch;')
    expect(run).toContain('container: hf-match-bars-run / inline-size;')
    expect(run).not.toContain('background')
  })

  it('draws a run as a line of 2 pixels on the ground, with the question mark 4 pixels up', () => {
    const line = rule('.hf-match-bars-no-line-up::before,\\s*.hf-match-bars-swatch-no-line-up::before')
    const mark = rule('.hf-match-bars-no-line-up::after,\\s*.hf-match-bars-swatch-no-line-up::after')

    expect(line).toContain('background-color: var(--hf-colour-chart-unknown);')
    expect(line).toContain('block-size: 2px;')
    expect(line).toContain('inset-block-end: 0;')
    expect(mark).toContain("content: '?';")
    expect(mark).toContain('color: var(--hf-colour-chart-unknown);')
    expect(mark).toContain('font-size: var(--hf-match-bars-unknown-font-size);')
    expect(mark).toContain('font-weight: var(--hf-strong-font-weight);')
    expect(mark).toContain('inset-block-end: 4px;')
    expect(mark).toContain('text-align: center;')
  })

  it('gives the question mark a size in pixels, so it keeps its size when the text grows', () => {
    const typography = readFileSync(join(import.meta.dirname, '../../tokens/typography.css'), 'utf8')

    expect(typography).toContain('--hf-match-bars-unknown-font-size: 11px;')
  })

  it('hides the question mark of a run narrower than 8 pixels', () => {
    expect(css).toMatch(
      /@container hf-match-bars-run \(inline-size < 8px\) \{\s*\.hf-match-bars-no-line-up::after \{\s*display: none;/u,
    )
  })

  it('draws the swatch of minutes nobody knows as a line and a question mark, not a square', () => {
    expect(rule('.hf-match-bars-swatch-unknown::before')).toContain('block-size: 0.125rem')
    // A token that does not exist leaves the line transparent.
    expect(css).toContain('--hf-chart-colour: var(--hf-colour-text-default);')
    expect(css).not.toMatch(/\.hf-match-bars-swatch-unknown \{[^}]*background-color/u)
  })

  it('has no hatching left', () => {
    expect(css).not.toContain('gradient')
    expect(css).not.toContain('forced-color-adjust')
  })

  it('takes the baseline, the line and the question mark from their role tokens, never the scales', () => {
    expect(rule('.hf-match-bars-not-played')).toContain('var(--hf-colour-chart-baseline)')
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|sand|steel)-\d/u)
  })

  it('puts the label above its row where the row is narrow', () => {
    expect(css).toMatch(
      /@container hf-match-bars \(inline-size < 13em\) \{\s*\.hf-match-bars-rows \{[^}]*display: flex;/u,
    )
  })

  it('draws the bars in CanvasText, and the baseline, the line and the question mark in GrayText in forced colours', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-match-bars-bar,\s*\.hf-match-bars-swatch-bar \{\s*background-color: CanvasText;/u)
    expect(forced).toMatch(
      /\.hf-match-bars-not-played,\s*\.hf-match-bars-swatch-not-played \{\s*background-color: GrayText;/u,
    )
    expect(forced).toMatch(
      /\.hf-match-bars-no-line-up::before,\s*\.hf-match-bars-swatch-no-line-up::before \{\s*background-color: GrayText;/u,
    )
    expect(forced).toMatch(
      /\.hf-match-bars-no-line-up::after,\s*\.hf-match-bars-swatch-no-line-up::after \{\s*color: GrayText;/u,
    )
  })
})

describe('the colours of the places', () => {
  const soft = role('background-surface-soft')

  it('give the bars 3:1 on the soft surface, in light and dark', () => {
    for (const tone of ['appearance-whole', 'appearance-substituted', 'appearance-came-on', 'appearance-sent-off']) {
      const colour = role(tone)

      expect(contrast(colour.light, soft.light), `${tone}, light`).toBeGreaterThanOrEqual(3)
      expect(contrast(colour.dark, soft.dark), `${tone}, dark`).toBeGreaterThanOrEqual(3)
    }
  })

  it('give the line and the question mark 3:1 on the soft surface, in light and dark', () => {
    const unknown = role('chart-unknown')

    expect(unknown).toEqual({ dark: scale('steel-500'), light: scale('grey-600') })
    expect(contrast(unknown.light, soft.light)).toBeGreaterThanOrEqual(3)
    expect(contrast(unknown.dark, soft.dark)).toBeGreaterThanOrEqual(3)
  })

  it('make the baseline a quiet tint, and are the light ones in a browser without light-dark()', () => {
    expect(role('chart-baseline')).toEqual({ dark: scale('blue-700'), light: scale('blue-100') })
    expect(fallback('chart-baseline')).toBe(scale('blue-100'))
    expect(fallback('chart-unknown')).toBe(scale('grey-600'))
  })
})
