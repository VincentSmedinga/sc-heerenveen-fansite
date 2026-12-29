import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { tableColumns } from '../table-columns'
import { YearCards } from './YearCards'

const years = [
  { rows: [{ cells: ['4,1'], header: 'oktober', href: '/oktober' }], year: 2005 },
  {
    rows: [
      { cells: ['4,4'], header: 'december', href: '/december' },
      { cells: ['5,1'], header: 'november', href: '/november' },
    ],
    year: 2004,
  },
]

const draw = () => render(<YearCards figure={tableColumns.average} label="Maand" name="Fankwis" years={years} />)

describe('YearCards', () => {
  it('gives each year a card named by its heading, in the order given', () => {
    draw()

    const cards = screen.getAllByRole('region')

    expect(cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual(['2005', '2004'])
  })

  it('puts a table of months under each heading, with a link for each month and the figure', () => {
    draw()

    const table = screen.getByRole('table', { name: 'Fankwis 2004' })

    expect(
      within(table)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['december', 'november'])
    expect(within(table).getByRole('cell', { name: '4,4' })).toBeTruthy()
  })

  it('names the column of the figure for a screen reader, as it has an icon and no word', () => {
    draw()

    const [table] = screen.getAllByRole('table')
    const header = within(table as HTMLElement).getByRole('columnheader', { name: /gemiddelde score/u })

    expect(header.querySelector('svg')).toBeTruthy()
    expect(within(table as HTMLElement).getByRole('columnheader', { name: 'Maand' })).toBeTruthy()
  })

  it('says in each table that the month is only context (#2859)', () => {
    draw()

    for (const table of screen.getAllByRole('table')) {
      expect(table.classList).toContain('hf-data-table-context')
    }
  })

  it('stands in three columns where there is room', () => {
    expect(draw().container.querySelector('.hf-card-columns-three')).toBeTruthy()
  })
})
