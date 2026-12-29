import { fireEvent, render, screen, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import type { DataTableProps } from './DataTable'

import { tableColumns } from '../table-columns'
import { DataTable } from './DataTable'

// Made-up players: Visser has no figure for the goals per minute, and Bos has no assists known.
const rows: DataTableProps['rows'] = [
  { cells: [34, 3060, 0, 0, { missing: 'niet bekend' }], header: 'Visser', sortHeader: 'Visser' },
  { cells: [30, 2610, 9, 5, 290], header: 'Jansen' },
  { cells: [30, 2610, 5, 8, 496], header: 'De Vries', sortHeader: 'Vries, de' },
  { cells: [22, 980, 2, 2, 490], header: 'Peters' },
  { cells: [19, 610, 1, { missing: 'niet bekend' }, 610], header: 'Bos' },
]

const columns: DataTableProps['columns'] = [
  'Speler',
  tableColumns.played,
  tableColumns.minutes,
  tableColumns.goals,
  tableColumns.assists,
  { ...tableColumns.minutesPerGoal, startLow: true },
]

const base: DataTableProps = { caption: 'Alle spelers van Testclub', columns, rows }

const order = () => screen.getAllByRole('rowheader').map((header) => header.textContent)
const numbers = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('td')?.textContent)
const button = (name: string) => screen.getByRole('button', { name })

describe('DataTable with rowNumbers', () => {
  it('starts each row with its number and a header # that a screen reader says as nummer', () => {
    render(<DataTable {...base} rowNumbers />)

    expect(screen.getByRole('columnheader', { name: 'nummer' }).textContent).toBe('#nummer')
    expect(numbers()).toEqual(['1', '2', '3', '4', '5'])
  })

  it('keeps the number with the row on the screen after every sort, and gives equal values a number each', () => {
    render(<DataTable {...base} rowNumbers />)

    fireEvent.click(button('assists'))

    expect(order()).toEqual(['De Vries', 'Jansen', 'Peters', 'Visser', 'Bos'])
    expect(numbers()).toEqual(['1', '2', '3', '4', '5'])

    fireEvent.click(button('minuten'))

    // Jansen and De Vries have the same minutes: each gets a number, in the order of the names.
    expect(order()).toEqual(['Visser', 'Jansen', 'De Vries', 'Peters', 'Bos'])
    expect(numbers()).toEqual(['1', '2', '3', '4', '5'])
  })

  it('does not sort on the number, and has no button in its header', () => {
    render(<DataTable {...base} rowNumbers />)

    expect(within(screen.getByRole('columnheader', { name: 'nummer' })).queryByRole('button')).toBeNull()
  })

  it('numbers the rows of a table that does not sort, from the server', () => {
    const html = new DOMParser().parseFromString(
      renderToStaticMarkup(<DataTable {...base} rowNumbers sortable={false} />),
      'text/html',
    )

    expect([...html.querySelectorAll('tbody tr')].map((row) => row.querySelector('td')?.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ])
    expect(html.querySelector('thead th')?.textContent).toBe('#nummer')
  })

  it('has no number column without the option', () => {
    render(<DataTable {...base} />)

    expect(screen.queryByRole('columnheader', { name: 'nummer' })).toBeNull()
  })

  it('throws, with the name of the table, with a position or places that sort', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(() =>
      render(<DataTable {...base} rowNumbers rows={[{ cells: [1, 1, 1, 1, 1], header: 'A', position: 1 }]} />),
    ).toThrow('Alle spelers van Testclub')
    expect(() => render(<DataTable {...base} rowNumbers sortablePlaces />)).toThrow('Alle spelers van Testclub')

    quiet.mockRestore()
  })
})

describe('DataTable with a defaultSort', () => {
  const sorted: DataTableProps = { ...base, defaultSort: { column: 'minuten', direction: 'descending' } }

  it('draws the order, aria-sort and the key figure on the server, without JavaScript', () => {
    const html = new DOMParser().parseFromString(renderToStaticMarkup(<DataTable {...sorted} />), 'text/html')

    expect([...html.querySelectorAll('tbody th')].map((header) => header.textContent)).toEqual([
      'Visser',
      'Jansen',
      'De Vries',
      'Peters',
      'Bos',
    ])
    expect(html.querySelectorAll('button')).toHaveLength(0)
    expect(html.querySelectorAll('th[aria-sort]')).toHaveLength(1)
    expect(html.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe('descending')
    expect(html.querySelector('th[aria-sort] svg')).not.toBeNull()
    expect(html.querySelectorAll('td.hf-key')).toHaveLength(5)
  })

  it('shows aria-sort and the arrow on the header of the starting order once the script has run', () => {
    render(<DataTable {...sorted} />)

    expect(screen.getByRole('columnheader', { name: 'minuten' }).getAttribute('aria-sort')).toBe('descending')
    expect(screen.getByRole('columnheader', { name: 'assists' }).getAttribute('aria-sort')).toBe('none')
    expect(order()[0]).toBe('Visser')
  })

  it('gives the starting order back on the third click, and says so', () => {
    render(<DataTable {...sorted} />)

    fireEvent.click(button('assists'))
    expect(order()[0]).toBe('De Vries')

    fireEvent.click(button('assists'))
    expect(screen.getByRole('columnheader', { name: 'assists' }).getAttribute('aria-sort')).toBe('ascending')

    fireEvent.click(button('assists'))

    expect(order()).toEqual(['Visser', 'Jansen', 'De Vries', 'Peters', 'Bos'])
    expect(screen.getByRole('columnheader', { name: 'minuten' }).getAttribute('aria-sort')).toBe('descending')
    expect(screen.getByRole('status').textContent).toBe('De tabel staat weer in de beginvolgorde')
  })

  it('turns the starting column round on a click, and back on the next', () => {
    render(<DataTable {...sorted} />)

    fireEvent.click(button('minuten'))
    expect(screen.getByRole('columnheader', { name: 'minuten' }).getAttribute('aria-sort')).toBe('ascending')

    fireEvent.click(button('minuten'))
    expect(screen.getByRole('columnheader', { name: 'minuten' }).getAttribute('aria-sort')).toBe('descending')
  })

  it('throws for a column that does not exist or cannot sort, and for a table that does not sort', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(() => render(<DataTable {...base} defaultSort={{ column: 'nergens', direction: 'ascending' }} />)).toThrow(
      'Alle spelers van Testclub',
    )
    expect(() => render(<DataTable {...sorted} sortable={false} />)).toThrow('Alle spelers van Testclub')

    quiet.mockRestore()
  })

  it('without a defaultSort the third click still gives the order of the rows back', () => {
    render(<DataTable {...base} />)

    fireEvent.click(button('minuten'))
    fireEvent.click(button('minuten'))
    fireEvent.click(button('minuten'))

    expect(order()).toEqual(['Visser', 'Jansen', 'De Vries', 'Peters', 'Bos'])
    expect(screen.getByRole('status').textContent).toBe('Niet meer gesorteerd, in de volgorde van de pagina')
  })
})

describe('a column that starts low', () => {
  it('sorts from low to high on the first click, and says so', () => {
    render(<DataTable {...base} />)

    fireEvent.click(button('minuten per doelpunt'))

    expect(screen.getByRole('columnheader', { name: 'minuten per doelpunt' }).getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(order()).toEqual(['Jansen', 'Peters', 'De Vries', 'Bos', 'Visser'])
    expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Minuten per doelpunt, van laag naar hoog')
  })

  it('leaves the other columns of numbers starting high', () => {
    render(<DataTable {...base} />)

    fireEvent.click(button('doelpunten'))

    expect(screen.getByRole('columnheader', { name: 'doelpunten' }).getAttribute('aria-sort')).toBe('descending')
  })
})

describe('a cell that is missing', () => {
  it('shows a dash with a hidden word, and not as the red mark', () => {
    render(<DataTable {...base} />)

    const cell = screen.getAllByRole('cell', { name: 'niet bekend' })[0] as HTMLElement

    expect(cell.querySelector('[aria-hidden="true"]')?.textContent).toBe('–')
    expect(cell.querySelector('.hf-visually-hidden')?.textContent).toBe('niet bekend')
    expect(cell.classList.contains('hf-data-table-missing')).toBe(true)
    expect(cell.querySelector('.hf-data-table-mark')).toBeNull()
  })

  it('stands last in every direction', () => {
    render(<DataTable {...base} />)

    fireEvent.click(button('assists'))
    expect(order().at(-1)).toBe('Bos')

    fireEvent.click(button('assists'))
    expect(screen.getByRole('columnheader', { name: 'assists' }).getAttribute('aria-sort')).toBe('ascending')
    expect(order().at(-1)).toBe('Bos')
  })

  it('is no reason for a column to stop sorting', () => {
    render(<DataTable {...base} />)

    expect(button('minuten per doelpunt')).toBeTruthy()
  })
})

describe('DataTable with groups', () => {
  const groups: DataTableProps['groups'] = [
    { columns: ['gespeeld', 'minuten'], name: 'Speeltijd' },
    { columns: ['doelpunten', 'assists', 'minuten per doelpunt'], name: 'Doelpunten' },
  ]
  const grouped: DataTableProps = {
    ...base,
    defaultSort: { column: 'minuten', direction: 'descending' },
    groups,
    legend: 'De legenda van alles',
    rowNumbers: true,
  }
  const hidden = () => document.querySelectorAll('th.hf-group-hidden')

  it('sends the row of buttons from the server without `data-ready`, so the CSS keeps it away', () => {
    const html = new DOMParser().parseFromString(renderToStaticMarkup(<DataTable {...grouped} />), 'text/html')

    expect(html.querySelectorAll('.hf-data-table-group-buttons [aria-label="Kolommen"] button')).toHaveLength(2)
    expect(html.querySelector('.hf-data-table-groups')?.hasAttribute('data-ready')).toBe(false)
    // No header is a button to sort yet.
    expect(html.querySelectorAll('thead button')).toHaveLength(0)
    expect(html.querySelectorAll('thead th')).toHaveLength(7)
  })

  it('has a row of buttons with a name and aria-pressed once the script has run, on the group of the sorted column', () => {
    render(<DataTable {...grouped} />)

    const row = screen.getByRole('group', { name: 'Kolommen' })

    expect(
      within(row)
        .getAllByRole('button')
        .map((item) => item.textContent),
    ).toEqual(['Speeltijd', 'Doelpunten'])
    expect(within(row).getByRole('button', { name: 'Speeltijd' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(row).getByRole('button', { name: 'Doelpunten' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('gives the fields of the sorted column and direction to the form that takes the order along', () => {
    const { container } = render(
      <DataTable
        {...grouped}
        sortFields={{
          columns: {
            gespeeld: {
              ascending: { richting: 'omgekeerd', sorteer: 'gespeeld' },
              descending: { sorteer: 'gespeeld' },
            },
          },
          form: 'kies',
        }}
      />,
    )
    const fields = () =>
      [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map((input) => [
        input.getAttribute('form'),
        input.name,
        input.value,
      ])

    // The starting order, on a column that is not given, sends nothing.
    expect(fields()).toEqual([])
    fireEvent.click(button('gespeeld'))
    expect(fields()).toEqual([['kies', 'sorteer', 'gespeeld']])
    fireEvent.click(button('gespeeld'))
    expect(fields()).toEqual([
      ['kies', 'richting', 'omgekeerd'],
      ['kies', 'sorteer', 'gespeeld'],
    ])
  })

  it('marks the columns of the other groups and keeps the number and the name', () => {
    render(<DataTable {...grouped} />)

    expect([...hidden()].map((header) => header.textContent?.replace(/^.*?(?=[a-z]+$)/u, ''))).toHaveLength(3)
    expect(document.querySelectorAll('th.hf-group-hidden')[0]?.textContent).toContain('doelpunten')
    expect(document.querySelectorAll('td.hf-group-hidden')).toHaveLength(15)
    expect(screen.getByRole('columnheader', { name: 'nummer' }).classList.contains('hf-group-hidden')).toBe(false)
    expect(screen.getByRole('columnheader', { name: 'Speler' }).classList.contains('hf-group-hidden')).toBe(false)
  })

  it('shows the columns of a chosen group, announces it and keeps the focus on the button', () => {
    render(<DataTable {...grouped} />)

    const choice = button('Doelpunten')

    choice.focus()
    fireEvent.click(choice)

    expect(choice.getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(choice)
    expect(screen.getByRole('status').textContent).toBe(
      'Toont de kolommen van Doelpunten: doelpunten, assists en minuten per doelpunt.',
    )
    expect([...document.querySelectorAll('thead th.hf-group-hidden')].map((header) => header.textContent)).toEqual([
      expect.stringContaining('gespeeld'),
      expect.stringContaining('minuten'),
    ])
  })

  it('says what the table is sorted on when that column is in a group that is not shown', () => {
    render(<DataTable {...grouped} />)

    expect(document.querySelector('.hf-data-table-group-sorted')).toBeNull()

    fireEvent.click(button('Doelpunten'))

    expect(document.querySelector('.hf-data-table-group-sorted')?.textContent).toBe(
      'Gesorteerd op minuten, van hoog naar laag',
    )

    fireEvent.click(button('Speeltijd'))
    fireEvent.click(screen.getByRole('button', { name: 'gespeeld' }))
    fireEvent.click(button('Doelpunten'))

    expect(document.querySelector('.hf-data-table-group-sorted')?.textContent).toBe(
      'Gesorteerd op gespeeld, van hoog naar laag',
    )
  })

  it('has the legend of the chosen group beside the legend of all columns, in one paragraph', () => {
    render(<DataTable {...grouped} columns={['Speler', ...columns.slice(1)]} />)

    const legend = document.querySelector('p.hf-bar-legend') as HTMLElement

    expect(legend.querySelector('.hf-data-table-legend-all')?.textContent).toBe('De legenda van alles')
    expect(legend.querySelector('.hf-data-table-legend-group')?.textContent?.replaceAll('\u00a0', ' ').trim()).toBe(
      'gespeeld minuten',
    )

    fireEvent.click(button('Doelpunten'))

    expect(legend.querySelector('.hf-data-table-legend-group')?.textContent?.replaceAll('\u00a0', ' ').trim()).toBe(
      'doelpunten assists minuten per doelpunt',
    )
    expect(document.querySelector('table')?.getAttribute('aria-describedby')).toBe(legend.id)
  })

  it('throws for a group with a column that does not exist or the first column, and for a table that does not sort', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(() => render(<DataTable {...grouped} groups={[{ columns: ['nergens'], name: 'Niets' }]} />)).toThrow(
      'Alle spelers van Testclub',
    )
    expect(() => render(<DataTable {...grouped} groups={[{ columns: ['Speler'], name: 'Naam' }]} />)).toThrow(
      'Alle spelers van Testclub',
    )
    expect(() => render(<DataTable {...grouped} sortable={false} />)).toThrow('Alle spelers van Testclub')

    quiet.mockRestore()
  })
})
