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

describe('the colours of the clubs', () => {
  const surfaces = ['surface', 'surface-soft', 'surface-warm'] as const
  const clubs = { ours: role('club-ours'), theirs: role('club-theirs') }

  it('reach 3:1 against every surface, in light and dark', () => {
    for (const [name, colour] of Object.entries(clubs)) {
      for (const surface of surfaces) {
        const background = role(`background-${surface}`)

        expect(contrast(colour.light, background.light), `${name} on ${surface}, light`).toBeGreaterThanOrEqual(3)
        expect(contrast(colour.dark, background.dark), `${name} on ${surface}, dark`).toBeGreaterThanOrEqual(3)
      }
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
})
