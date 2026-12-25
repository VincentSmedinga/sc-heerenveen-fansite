import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { DataFormsTable } from './DataFormsTable'

describe('DataFormsTable', () => {
  it('names each column in its header and again before each value', () => {
    render(<DataFormsTable />)

    const columns = screen.getAllByRole('columnheader').map((header) => header.textContent)
    const rows = screen.getAllByRole('row').slice(1)

    expect(columns).toEqual(['De gegevens', 'Vorm', 'Eerst', 'Naar meer', 'Op een telefoon', 'Kleur'])
    expect(rows).toHaveLength(10)

    for (const row of rows) {
      expect(within(row).getAllByRole('rowheader')).toHaveLength(1)
      expect(
        within(row)
          .getAllByRole('cell')
          .map((cell) => cell.querySelector('[aria-hidden="true"]')?.textContent),
      ).toEqual(columns.slice(1).map((column) => `${column}: `))
    }
  })
})
