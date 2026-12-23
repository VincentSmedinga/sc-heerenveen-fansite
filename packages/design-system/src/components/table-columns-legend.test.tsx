import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { tableColumns, tableLegend } from './table-columns'

describe('tableLegend', () => {
  it('shows the icon and the word of each column in order, without commas, and a note in brackets', () => {
    const { drawn, goals, lost, played, points, won } = tableColumns
    const { container } = render(
      <p>{tableLegend([played, won, drawn, lost, { ...goals, note: 'voor–tegen' }, points])}</p>,
    )
    const items = [...container.querySelectorAll('.hf-table-legend-item')]

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'gespeeld',
      'winst',
      'gelijk',
      'verlies',
      'doelpunten (voor–tegen)',
      'punten',
    ])
    expect(container.textContent).not.toContain(',')
    for (const item of items) {
      expect(item.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1)
    }
  })

  it('ends without a full stop, also when a sentence follows', () => {
    const { assists, played, red, started } = tableColumns
    const columns = [played, { ...started, more: true }, assists, { ...red, more: 'narrow' as const }]
    const { container } = render(<div>{tableLegend(columns)}Een zin.</div>)

    expect(container.querySelector('.hf-table-legend')?.textContent).not.toContain('.')
  })

  it('lets a sign of letters break as text, so a long one never makes the page wider', () => {
    const { container } = render(
      <p>{tableLegend([{ abbreviation: 'Resultaat:', name: 'gewonnen–gelijk–verloren' }])}</p>,
    )

    expect(container.querySelector('.hf-table-legend-head')).toBeNull()
  })

  it('takes letters and other signs as items of the same legend as the icons', () => {
    const { container } = render(
      <p>{tableLegend([{ abbreviation: 'W', name: 'wedstrijden' }, tableColumns.points])}</p>,
    )
    const items = [...container.querySelectorAll('.hf-table-legend-item')]

    expect(items.map((item) => item.textContent?.trim())).toEqual(['W wedstrijden', 'punten'])
  })

  it('keeps one full stop for the card "Hoe hij speelde", until that card goes (#2474)', () => {
    const { container } = render(<p>{tableLegend([tableColumns.played, tableColumns.goals], { fullStop: true })}</p>)

    expect(container.querySelector('.hf-table-legend-item:last-child')?.textContent?.trim()).toBe('doelpunten.')
  })

  it('keeps the icon with the first word of an item, and the rest of the item after it', () => {
    const { container } = render(
      <p>{tableLegend([{ ...tableColumns.points, note: '3 per winst, 1 per gelijkspel' }])}</p>,
    )
    const item = container.querySelector('.hf-table-legend-item')
    const head = item?.querySelector('.hf-table-legend-head')

    expect(head?.textContent).toBe(' punten')
    expect(head?.querySelector('svg')).not.toBeNull()
    expect(item?.textContent).toBe(' punten (3 per winst, 1 per gelijkspel)')
    expect(
      render(<p>{tableLegend([tableColumns.pointsPerMatch])}</p>).container.querySelector('.hf-table-legend-item')
        ?.lastChild?.textContent,
    ).toBe(' per wedstrijd')
  })

  it('breaks an item only when it is longer than the line, and never between the icon and its word', () => {
    const css = readFileSync(join(import.meta.dirname, 'table-columns.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const item = css.slice(css.indexOf('.hf-table-legend-item {'))

    expect(item.slice(0, item.indexOf('}'))).toContain('display: inline-block;')
    expect(item.slice(0, item.indexOf('}'))).toContain('inline-size: max-content;')
    expect(item.slice(0, item.indexOf('}'))).toContain('max-inline-size: 100%;')
    expect(item.slice(0, item.indexOf('}'))).not.toContain('nowrap')
    // A block, so a sentence that follows starts on its own line.
    expect(css).toMatch(/\.hf-table-legend \{\s*display: block;/)
    expect(css).toMatch(/\.hf-table-legend-head \{\s*white-space: nowrap;/)
  })
})
