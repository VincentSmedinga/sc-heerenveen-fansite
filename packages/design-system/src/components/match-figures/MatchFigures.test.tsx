import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, role } from '../../tokens/colourRoles'
import { MatchFigures, type MatchFiguresRow } from './MatchFigures'

const home = { name: 'Testdorp FC', tone: 'theirs' } as const
const away = { name: 'sc Heerenveen', tone: 'ours' } as const

const rows: MatchFiguresRow[] = [
  { away: 2.04, home: 0.6, label: 'Verwachte doelpunten (xG)', unit: 'decimal' },
  { away: 62, home: 38, label: 'Balbezit', unit: 'percent' },
  { away: 6, home: 0, label: 'Schoten op doel' },
]

describe('MatchFigures', () => {
  it('has a bar for each row, in order, with the home club on the left', () => {
    const { container } = render(<MatchFigures away={away} home={home} rows={rows} />)
    const bars = [...container.querySelectorAll('.hf-match-figures-row')]

    expect(bars.map((bar) => bar.querySelector('.hf-match-figures-label')?.textContent)).toEqual(
      rows.map((row) => row.label),
    )
    expect(bars[1]?.querySelectorAll('.hf-split-bar-part')[0]?.className).toContain('hf-split-bar-tone-theirs')
    expect(bars[1]?.querySelectorAll('.hf-split-bar-part')[1]?.className).toContain('hf-split-bar-tone-ours')
  })

  it('writes xG with a decimal comma and one decimal, possession with a percent sign, the rest whole', () => {
    const { container } = render(<MatchFigures away={away} home={home} rows={rows} />)
    const written = [...container.querySelectorAll('.hf-match-figures-row')].map((row) =>
      [...row.querySelectorAll('.hf-split-bar-part')].map((part) => part.textContent),
    )

    expect(written).toEqual([
      ['0,6', '2,0'],
      ['38%', '62%'],
      ['0', '6'],
    ])
  })

  it('writes an average with two decimals and a comma', () => {
    const { container } = render(
      <MatchFigures
        away={away}
        home={home}
        rows={[{ away: 1, home: 2.1, label: 'Puntengemiddelde', unit: 'average' }]}
      />,
    )

    expect([...container.querySelectorAll('.hf-split-bar-part')].map((part) => part.textContent)).toEqual([
      '2,10',
      '1,00',
    ])
  })

  it('takes another caption for the table of a screen reader', () => {
    render(<MatchFigures away={away} caption="De uitslagen thuis en uit" home={home} rows={rows} />)

    expect(screen.getByRole('table', { name: 'De uitslagen thuis en uit' })).toBeDefined()
  })

  it('keeps a part of 0 as an empty part with its number', () => {
    const { container } = render(<MatchFigures away={away} home={home} rows={rows} />)
    const empty = container.querySelectorAll('.hf-split-bar-part-empty')

    expect(empty).toHaveLength(1)
    expect(empty[0]?.textContent).toBe('0')
  })

  it('gives a screen reader a table and no bars', () => {
    const { container } = render(<MatchFigures away={away} home={home} rows={rows} />)

    expect(container.querySelector('.hf-match-figures-clubs')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.hf-match-figures-rows')?.getAttribute('aria-hidden')).toBe('true')

    const table = screen.getByRole('table', { name: 'Cijfers van de wedstrijd' })

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Testdorp FC', 'sc Heerenveen'])
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent),
    ).toEqual(rows.map((row) => row.label))
    expect(
      within(screen.getByRole('row', { name: /Balbezit/u }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['38%', '62%'])
  })
})

describe('MatchFigures with a side in the middle (#2966)', () => {
  const sides = {
    away: { name: 'Uit', tone: 'away' },
    home: { name: 'Thuis', tone: 'ours' },
    neutral: { name: 'Neutraal', tone: 'neutral' },
  } as const
  const rows = [{ away: undefined, home: 700, label: 'Doelpuntengemiddelde', neutral: 1 }]

  it('has three parts and columns, home, neutral ground and away, and a dash without a number', () => {
    const { container } = render(<MatchFigures {...sides} rows={rows} />)
    const parts = [...container.querySelectorAll('.hf-split-bar-part')]

    expect(parts.map((part) => part.textContent)).toEqual(['700', '1', '–'])
    expect(parts.map((part) => part.className)).toEqual([
      'hf-split-bar-part hf-split-bar-tone-ours',
      'hf-split-bar-part hf-chart-tone-neutral',
      'hf-split-bar-part hf-split-bar-tone-away hf-split-bar-part-empty',
    ])
    expect([...container.querySelectorAll('.hf-match-figures-club')].map((club) => club.textContent)).toEqual([
      'Thuis',
      'Neutraal',
      'Uit',
    ])
    expect([...container.querySelectorAll('thead th')].map((header) => header.textContent)).toEqual([
      'Thuis',
      'Neutraal',
      'Uit',
    ])
    expect([...container.querySelectorAll('tbody td')].map((cell) => cell.textContent)).toEqual(['700', '1', '–'])
  })
})

describe('the colours of the clubs', () => {
  const surfaces = ['surface', 'surface-soft', 'surface-warm'] as const
  const clubs = {
    away: role('venue-away'),
    neutral: role('outcome-draw-fill'),
    ours: role('club-ours'),
    theirs: role('club-theirs'),
  }

  it('reach 3:1 against every surface, in light and dark', () => {
    for (const [name, colour] of Object.entries(clubs)) {
      for (const surface of surfaces) {
        const background = role(`background-${surface}`)

        expect(contrast(colour.light, background.light), `${name} on ${surface}, light`).toBeGreaterThanOrEqual(3)
        expect(contrast(colour.dark, background.dark), `${name} on ${surface}, dark`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('gives the opponent the lighter grey of the light theme, 3:1 on every surface of a card', () => {
    expect(clubs.theirs.light).toBe('#77726a')

    for (const surface of [...surfaces, 'surface-strong'] as const) {
      expect(contrast(clubs.theirs.light, role(`background-${surface}`).light), surface).toBeGreaterThanOrEqual(3)
    }
  })

  it('give their number 4.5:1, in light and dark', () => {
    const ink = role('text-on-part')

    for (const [name, colour] of Object.entries(clubs)) {
      expect(contrast(ink.light, colour.light), `${name}, light`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(ink.dark, colour.dark), `${name}, dark`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('give the number of an empty part 4.5:1 on every surface, in light and dark', () => {
    const ink = role('text-default')

    for (const surface of surfaces) {
      const background = role(`background-${surface}`)

      expect(contrast(ink.light, background.light), `${surface}, light`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(ink.dark, background.dark), `${surface}, dark`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('match-figures.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'match-figures.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

  it('takes the colours of the clubs from their role tokens, never the scales', () => {
    expect(css).toContain('var(--hf-colour-club-ours)')
    expect(css).toContain('var(--hf-colour-club-theirs)')
    expect(css).not.toMatch(/--hf-colour-(?:blue|grey)-\d/u)
  })

  // jsdom lays nothing out, so these tests read the rules.
  const rule = (selector: string) =>
    css.match(new RegExp(String.raw`\n +${selector.replaceAll('.', String.raw`\.`)} \{([^{}]*)\}`))?.[1] ?? ''

  it('gives the squares of neutral ground and away their own colour', () => {
    expect(rule('.hf-match-figures-swatch-neutral')).toContain('--hf-chart-colour: var(--hf-colour-outcome-draw-fill);')
    expect(rule('.hf-match-figures-swatch-away')).toContain('--hf-chart-colour: var(--hf-colour-venue-away);')
  })

  it('keeps the name of a club whole: each on its own line where both do not fit side by side', () => {
    const clubs = rule('.hf-match-figures-clubs')

    expect(clubs).toContain('display: flex;')
    expect(clubs).toContain('flex-wrap: wrap;')
    expect(clubs).not.toContain('grid-template-columns')
    // The away club stays on the right on a line of its own.
    expect(rule('.hf-match-figures-club:last-child')).toContain('margin-inline-start: auto;')
    expect(rule('.hf-match-figures-club')).toContain('hyphens: manual;')
  })

  it('lets a long label break rather than widen the card', () => {
    expect(rule('.hf-match-figures-rows')).toContain('grid-template-columns: minmax(0, 1fr);')
    expect(rule('.hf-match-figures-row')).toContain('grid-template-columns: minmax(0, 1fr);')
  })

  it('tells the clubs apart in forced colours by a heavy and a thin rim, on swatches and parts', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(
      /\.hf-match-figures-swatch \{[^}]*background-color: Canvas;[^}]*border: 1px solid CanvasText;/,
    )
    expect(forced).toMatch(/\.hf-match-figures-swatch-ours \{\s*border-width: 3px;/)
    // Scoped to this component, so other bars keep the rim of split-bar.css. The selector also
    // takes a part of 0.
    expect(forced).toMatch(/\.hf-match-figures \.hf-split-bar-part\.hf-split-bar-tone-ours \{\s*border-width: 3px;/)
    expect(forced).toMatch(
      /\.hf-match-figures \.hf-split-bar-part\.hf-split-bar-tone-theirs,\s*\.hf-match-figures \.hf-split-bar-part\.hf-split-bar-tone-away \{\s*border-width: 1px;/,
    )
    expect(forced).toMatch(/\.hf-match-figures-swatch-neutral \{\s*border-style: dashed;/)
    expect(forced).toMatch(/\.hf-match-figures \.hf-split-bar-part\.hf-chart-tone-neutral \{\s*border-style: dashed;/)
  })

  it('keeps a label with its bar on one page on paper', () => {
    const print = css.slice(css.indexOf('@layer hf.print'))

    expect(print).toMatch(/@media print \{\s*\.hf-match-figures-row \{\s*break-inside: avoid;/)
  })
})
