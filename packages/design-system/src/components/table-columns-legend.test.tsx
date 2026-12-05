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

  it('has no full stop of its own unless a sentence follows', () => {
    const { container } = render(<p>{tableLegend([tableColumns.played, tableColumns.goals])}</p>)

    expect(container.textContent).not.toContain('.')
  })

  it('puts the full stop inside the last item, so it stays with the last word', () => {
    const { goals, played } = tableColumns
    const { container } = render(<p>{tableLegend([played, goals], { fullStop: true })}</p>)
    const items = [...container.querySelectorAll('.hf-table-legend-item')]

    expect(items.map((item) => item.textContent?.trim())).toEqual(['gespeeld', 'doelpunten.'])
    expect(container.querySelector('.hf-table-legend-stop-closed')).toBeNull()
  })

  it('has a second full stop after the last item that stays when the last items are hidden', () => {
    const { assists, played, red, started, yellow } = tableColumns
    const columns = [played, { ...started, more: true }, assists, { ...yellow, more: true }, { ...red, more: true }]
    const { container } = render(<p>{tableLegend(columns, { fullStop: true })}</p>)
    const itemOf = (selector: string) => container.querySelector(selector)?.parentElement?.textContent?.trim()

    expect(itemOf('.hf-table-legend-stop')).toBe('rood.')
    expect(itemOf('.hf-table-legend-stop-closed')).toBe('assists.')
    expect(container.querySelectorAll('[class^="hf-table-legend-stop"]')).toHaveLength(2)
  })

  it('gives each width its own full stop where columns go behind the button one step at a time', () => {
    const { cleanSheets, conceded, minutes, played, red, yellow } = tableColumns
    // Red goes first, then the minutes, then yellow: the last item that is left differs.
    const columns = [
      played,
      { ...minutes, more: 'narrow' as const },
      cleanSheets,
      conceded,
      { ...yellow, more: 'narrowest' as const },
      { ...red, more: true },
    ]
    const { container } = render(<p>{tableLegend(columns, { fullStop: true })}</p>)
    const stops = [...container.querySelectorAll('[class*="hf-table-legend-stop-"]')].map((stop) => [
      stop.className,
      stop.parentElement?.textContent?.trim(),
    ])

    expect(stops).toEqual([
      ['hf-table-legend-stop-3', 'tegendoelpunten.'],
      ['hf-table-legend-stop-1 hf-table-legend-stop-2', 'geel.'],
    ])
    expect(container.querySelector('.hf-table-legend-stop-closed')).toBeNull()
    expect(container.querySelector('.hf-table-legend-item.hf-more-narrow')?.textContent).toContain('minuten')
    expect(container.querySelector('.hf-table-legend-item.hf-more-narrowest')?.textContent).toContain('geel')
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
    expect(css).toMatch(/\.hf-table-legend \{[^}]*max-inline-size: 100%;/)
    expect(css).toMatch(/\.hf-table-legend-head \{\s*white-space: nowrap;/)
  })

  it('hides every full stop for a step until its width, where each step shows one', () => {
    const css = readFileSync(join(import.meta.dirname, 'table-columns.css'), 'utf8')
    const rule =
      /\.hf-table-legend-stop-closed,\s*\.hf-table-legend-stop-1,\s*\.hf-table-legend-stop-2,\s*\.hf-table-legend-stop-3 \{\s*display: none;/u

    expect(css).toMatch(rule)
  })
})
