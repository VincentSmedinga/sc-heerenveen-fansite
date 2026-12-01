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

  it('hides the second full stop until the items behind the button are hidden', () => {
    const css = readFileSync(join(import.meta.dirname, 'table-columns.css'), 'utf8')

    expect(css).toMatch(/\.hf-table-legend-stop-closed \{\s*display: none;/u)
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
})
