import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { tableColumns, tableLegend } from '../table-columns'
import { DataTable } from './DataTable'

const figures = [tableColumns.played, { ...tableColumns.won, more: true }, tableColumns.points]
const columns = [{ name: 'Club' }, ...figures]
const rows = [
  { cells: [4, 2, 6], header: 'Alkmaar' },
  { cells: [10, 6, 18], header: 'Breda' },
]

const table = (
  <DataTable.More>
    <DataTable caption="De tegenstanders" columns={columns} rows={rows} />
    {tableLegend(figures)}
  </DataTable.More>
)

describe('DataTable.More', () => {
  it('marks the header, the cells and the legend item of a column with more, and no other', () => {
    const { container } = render(table)

    expect(container.querySelectorAll('th.hf-more-column')).toHaveLength(1)
    expect(container.querySelectorAll('td.hf-more-column')).toHaveLength(2)
    expect(container.querySelectorAll('.hf-table-legend-item.hf-more-column')).toHaveLength(1)
    expect(container.querySelector('th.hf-more-column')?.textContent).toContain('winst')
  })

  it('hides the empty cells of a gap row with their column, and the steps too', () => {
    const steps = [
      { ...tableColumns.played, more: 'narrow' as const },
      { ...tableColumns.won, more: 'narrowest' as const },
      { ...tableColumns.lost, more: true },
      tableColumns.points,
    ]
    const { container } = render(
      <DataTable.More>
        <DataTable
          caption="De seizoenen"
          columns={['Seizoen', ...steps]}
          rows={[
            { cells: [4, 2, 1, 6], header: '2004/05' },
            { cells: [], gap: true, header: 'niet bij sc Heerenveen' },
            { cells: [10, 6, 2, 18], header: '2001/02' },
          ]}
          sortable={false}
        />
      </DataTable.More>,
    )

    // Without the class the empty cells would stay while the column is hidden, and each adds
    // the room of a column to the table that the button was meant to narrow (#1851).
    expect(
      [...container.querySelectorAll('tr.hf-data-table-gap > td')].map((cell) => cell.className || undefined),
    ).toEqual(['hf-more-narrow', 'hf-more-narrowest', 'hf-more-column', undefined])
  })

  it('sends the button but no data-ready, so the CSS goes by whether script is on', () => {
    const html = renderToStaticMarkup(table)

    // The button has its place from the first paint; data-table.css hides it until it works.
    expect(html).toContain('<button')
    expect(html).not.toContain('data-ready')
    expect(html).not.toContain('data-open')
    expect(html).toContain('hf-more-column')
  })

  it('has a button that says Toon meer, closed, and turns it into Toon minder, open', () => {
    render(table)

    const button = screen.getByRole('button', { name: 'Toon meer' })

    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.hf-data-table-more')?.hasAttribute('data-ready')).toBe(true)
    expect(document.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(false)

    act(() => {
      fireEvent.click(button)
    })

    expect(screen.getByRole('button', { name: 'Toon minder' }).getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(true)

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Toon minder' }))
    })

    expect(screen.getByRole('button', { name: 'Toon meer' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('has the arrow on its button, and leaves the button out of the image of a card', () => {
    render(table)
    const button = screen.getByRole('button', { name: 'Toon meer' })

    expect(button.classList.contains('hf-button-expands')).toBe(true)
    expect(button.classList.contains('hf-button-widens')).toBe(true)
    expect(button.querySelector('.hf-icon')?.getAttribute('aria-hidden')).toBe('true')
    expect(button.hasAttribute('data-hf-card-share-skip')).toBe(true)
  })

  it('names the table after the text for a screen reader, when it gets the words', () => {
    render(
      <DataTable.More about="kolommen van De tegenstanders">
        <DataTable caption="De tegenstanders" columns={columns} rows={rows} />
      </DataTable.More>,
    )
    const button = screen.getByRole('button', { name: 'Toon meer, kolommen van De tegenstanders' })

    expect(button.querySelector('.hf-visually-hidden')?.textContent).toBe(', kolommen van De tegenstanders')
    // The arrow stays with the last word that shows, not with the words for a screen reader.
    expect(button.querySelector('.hf-icon-word')?.textContent).toBe('meer')
    expect(button.querySelector('.hf-icon-tail .hf-icon')).not.toBeNull()
  })

  it('takes other texts for the button', () => {
    render(
      <DataTable.More less="Minder" more="Meer">
        <DataTable caption="De tegenstanders" columns={columns} rows={rows} />
      </DataTable.More>,
    )

    expect(screen.getByRole('button', { name: 'Meer' })).toBeTruthy()
  })

  it('has no button with button={false}, and hides the columns without JavaScript too', () => {
    const without = (
      <DataTable.More button={false}>
        <DataTable caption="De tegenstanders" columns={columns} rows={rows} />
      </DataTable.More>
    )
    const html = renderToStaticMarkup(without)

    expect(html).toContain('data-ready=""')
    expect(html).not.toContain('<button')
    render(without)
    expect(screen.queryByRole('button', { name: /Toon meer/u })).toBeNull()
  })

  it('puts two tables and their legend in one block beside each other, under the button', () => {
    const { container } = render(
      <DataTable.More beside>
        <DataTable caption="Thuis" columns={columns} rows={rows} />
        <DataTable caption="Uit" columns={columns} legend={tableLegend(figures)} rows={rows} />
      </DataTable.More>,
    )
    const more = container.querySelector('.hf-data-table-more') as HTMLElement
    const beside = more.querySelector(':scope > .hf-data-table-beside') as HTMLElement

    // The button stays above both tables, and the tables and the legend are the parts that are
    // laid out.
    expect(more.firstElementChild?.tagName).toBe('BUTTON')
    expect([...beside.children].map((child) => child.matches('.hf-bar-legend'))).toEqual([false, false, true])
    expect(beside.querySelectorAll('table')).toHaveLength(2)
  })

  it('has no such block without beside', () => {
    const { container } = render(table)

    expect(container.querySelector('.hf-data-table-beside')).toBeNull()
  })

  it('leaves a table without a more column as it was', () => {
    const { container } = render(
      <DataTable caption="Dagen" columns={['Dag', 'Weergaven']} rows={[{ cells: [1], header: 'ma' }]} />,
    )

    expect(container.querySelector('.hf-more-column')).toBeNull()
  })

  it.each([
    ['sorts', true],
    ['cannot sort', false],
  ])('hides a column of a table with text that %s, with its header and cells', (_, sortable) => {
    const { container } = render(
      <DataTable.More>
        <DataTable
          appearance="text"
          caption="De bekerseizoenen"
          columns={['Seizoen', 'Ronde', { more: true, name: 'Laatste wedstrijd' }]}
          rows={[
            { cells: ['Finale', <a href="#een">Testclub 2–1</a>], header: '2025/26' },
            { cells: ['Kwartfinale', 'FC Voorbeeld 0–1'], header: '2024/25' },
          ]}
          sortable={sortable}
        />
      </DataTable.More>,
    )

    expect([...container.querySelectorAll('th.hf-more-column')].map((cell) => cell.textContent)).toEqual([
      'Laatste wedstrijd',
    ])
    expect([...container.querySelectorAll('td.hf-more-column')].map((cell) => cell.textContent)).toEqual([
      'Testclub 2–1',
      'FC Voorbeeld 0–1',
    ])
    expect(screen.getByRole('button', { name: 'Toon meer' })).toBeTruthy()
  })

  it('puts the class on a column of a table that cannot sort as well', () => {
    const { container } = render(
      <DataTable caption="De tegenstanders" columns={columns} rows={rows} sortable={false} />,
    )

    expect(container.querySelectorAll('th.hf-more-column')).toHaveLength(1)
    expect(container.querySelectorAll('td.hf-more-column')).toHaveLength(2)
  })

  it('marks a tiny column, and a block that may reach further in a fold (#2981)', () => {
    const { container } = render(
      <DataTable.More bleed>
        <DataTable
          caption="De seizoenen"
          columns={['Seizoen', { ...tableColumns.won, more: 'tiny' as const }, tableColumns.points]}
          rows={[{ cells: [2, 6], header: '2004/05' }]}
          sortable={false}
        />
      </DataTable.More>,
    )

    expect(container.querySelector('.hf-data-table-more')?.className).toContain('hf-data-table-bleed')
    expect(container.querySelectorAll('.hf-more-tiny')).toHaveLength(2)
  })
})
