import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RecordList } from './RecordList'

const records = [
  {
    figure: '4',
    holders: [
      { detail: 'tegen Testclub, 12 mrt 1994', key: 'a', name: 'Testspeler Een' },
      { detail: 'seizoen 1999/00', key: 'b', name: 'Testspeler Twee' },
    ],
    key: 'most',
    name: 'Meeste doelpunten in één wedstrijd',
    word: 'doelpunten',
  },
  { figure: '1’', figureSpoken: 'minuut 1', holders: [], key: 'fastest', name: 'Snelste doelpunt' },
]

describe('RecordList', () => {
  it('has a term for each record, then the figure with its word and then the holders', () => {
    render(<RecordList records={records} />)

    const [term] = screen.getAllByRole('term')
    const [definition] = screen.getAllByRole('definition')

    expect(term?.textContent).toBe('Meeste doelpunten in één wedstrijd')
    expect(definition?.textContent).toMatch(/^4 doelpunten/)
    expect(
      within(definition!)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Testspeler Een tegen Testclub, 12 mrt 1994', 'Testspeler Twee seizoen 1999/00'])
  })

  it('hides the sign of a minute from a screen reader, which hears it in words', () => {
    render(<RecordList records={records} />)

    expect(screen.getByText('1’').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByText('minuut 1').classList).toContain('hf-visually-hidden')
  })
})
