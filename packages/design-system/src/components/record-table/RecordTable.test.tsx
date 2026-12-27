import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { RecordTable, type RecordTableRow } from './RecordTable'

const rows: RecordTableRow[] = [
  { drawn: 0, goalDifference: 5, lost: 0, name: 'Thuis', played: 2, points: 6, won: 2 },
  { drawn: 1, goalDifference: 1, lost: 1, name: 'Uit', played: 3, points: 4, won: 1 },
]
const total: RecordTableRow = { drawn: 1, goalDifference: 6, lost: 1, name: 'Totaal', played: 5, points: 10, won: 3 }

const props = { caption: 'De uitslagen van sc Heerenveen tegen Demo Boys, thuis, uit en in totaal', rows, total }

/** The figures of the row with this name, in the order of the columns. */
const figures = (name: string) =>
  within(screen.getByRole('row', { name: new RegExp(`^${name}`, 'u') }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

/** The items of a legend: the word of each column, without the icon beside it. */
const legendOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-bar-legend .hf-table-legend-item')].map((item) => item.textContent?.trim())

describe('RecordTable', () => {
  it('is a real table with the caption that names it, for a screen reader only', () => {
    render(<RecordTable {...props} />)

    expect(screen.getByRole('table', { name: props.caption })).toBeTruthy()
    expect(document.querySelector('caption')?.className).toBe('hf-visually-hidden')
  })

  it('has the columns gespeeld, winst, gelijk, verlies, punten and doelsaldo, with an icon and a header with scope for each', () => {
    render(<RecordTable {...props} />)

    expect(
      screen.getAllByRole('columnheader').map((header) => header.querySelector('.hf-visually-hidden')?.textContent),
    ).toEqual(['Onderdeel', 'gespeeld', 'winst', 'gelijk', 'verlies', 'punten', 'doelsaldo'])
    expect(screen.getAllByRole('columnheader').filter((header) => header.querySelector('svg')).length).toBe(6)
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true)
  })

  it('has no column for the goals for and against: only their difference', () => {
    render(<RecordTable {...props} />)

    expect(screen.queryByRole('columnheader', { name: 'doelpunten voor' })).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'doelpunten tegen' })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'doelsaldo' })).toBeTruthy()
  })

  it('names every column header by its full word for a screen reader', () => {
    render(<RecordTable {...props} />)

    for (const name of ['gespeeld', 'winst', 'gelijk', 'verlies', 'punten', 'doelsaldo']) {
      expect(screen.getByRole('columnheader', { name })).toBeTruthy()
    }
  })

  it('has a row header for each row, with the total in a foot under the body', () => {
    const { container } = render(<RecordTable {...props} />)

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Thuis', 'Uit', 'Totaal'])
    expect([...container.querySelectorAll('tbody th')].map((header) => header.textContent)).toEqual(['Thuis', 'Uit'])
    expect([...container.querySelectorAll('tfoot th')].map((header) => header.textContent)).toEqual(['Totaal'])
    expect(container.querySelectorAll('th[scope="row"]')).toHaveLength(3)
  })

  it('draws the icon of a row before its name, hidden, and an empty place in a row without one', () => {
    render(
      <RecordTable
        {...props}
        rows={[
          { ...rows[0]!, icon: 'home' },
          { ...rows[1]!, icon: 'away' },
        ]}
      />,
    )
    const places = screen.getAllByRole('rowheader').map((header) => header.firstElementChild)

    expect(places.map((place) => place?.className)).toEqual(Array(3).fill('hf-record-table-icon'))
    expect(places.map((place) => place?.querySelector('svg')?.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
      undefined,
    ])
    // The name of each row stays the word alone.
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Thuis', 'Uit', 'Totaal'])
  })

  it('has no place for icons when no row has one', () => {
    const { container } = render(<RecordTable {...props} />)

    expect(container.querySelector('.hf-record-table-icon')).toBeNull()
  })

  it('keeps the place of an empty icon as wide as an icon', () => {
    const css = readFileSync(join(import.meta.dirname, 'record-table.css'), 'utf8')

    expect(css).toMatch(/\.hf-record-table-icon \{\s*display: inline-block;\s*inline-size: 1em;/u)
  })

  it('writes the figures of a row in the columns of the headers', () => {
    render(<RecordTable {...props} />)

    expect(figures('Thuis')).toEqual(['2', '2', '0', '0', '6', '+5'])
    expect(figures('Uit')).toEqual(['3', '1', '1', '1', '4', '+1'])
    expect(figures('Totaal')).toEqual(['5', '3', '1', '1', '10', '+6'])
  })

  it('writes the goal difference with its sign: plus, a real minus sign, or a bare zero', () => {
    render(
      <RecordTable
        {...props}
        rows={[
          { ...rows[0]!, goalDifference: -2 },
          { ...rows[1]!, goalDifference: 0 },
        ]}
      />,
    )

    expect(figures('Thuis').at(-1)).toBe('−2')
    expect(figures('Uit').at(-1)).toBe('0')
  })

  it('shows zeros as figures', () => {
    render(
      <RecordTable
        {...props}
        rows={[{ ...rows[0]!, drawn: 0, goalDifference: 0, lost: 0, played: 0, points: 0, won: 0 }]}
      />,
    )

    expect(figures('Thuis')).toEqual(['0', '0', '0', '0', '0', '0'])
  })

  it('gives the wins, draws and losses the colour of the result, and no other figure', () => {
    render(<RecordTable {...props} />)

    expect(
      within(screen.getByRole('row', { name: /^Totaal/u }))
        .getAllByRole('cell')
        .map((cell) => cell.className),
    ).toEqual([
      'hf-numeric',
      'hf-numeric hf-match-win hf-more-narrower',
      'hf-numeric hf-match-draw hf-more-narrower',
      'hf-numeric hf-match-loss hf-more-narrower',
      'hf-numeric hf-key',
      'hf-numeric',
    ])
  })

  it('marks the wins, draws and losses to wait behind the button of DataTable.More, with their words', () => {
    const { container } = render(<RecordTable {...props} />)

    expect(
      [...container.querySelectorAll('thead th.hf-more-narrower')].map((header) => header.textContent?.trim()),
    ).toEqual(['winst', 'gelijk', 'verlies'])
    expect(container.querySelectorAll('.hf-table-legend-item.hf-more-narrower')).toHaveLength(3)
  })

  it('lets them wait only on a narrower card without the column of the points (#2721)', () => {
    const { container } = render(
      <RecordTable
        {...props}
        rows={rows.map((row) => ({ ...row, points: undefined }))}
        total={{ ...total, points: undefined }}
      />,
    )

    expect(container.querySelectorAll('thead th.hf-more-narrowest')).toHaveLength(3)
    expect(container.querySelectorAll('thead th.hf-more-narrower')).toHaveLength(0)
  })

  it('has no column for points, and no word for them, when the rows have none', () => {
    const { container } = render(
      <RecordTable
        {...props}
        rows={rows.map((row) => ({ ...row, points: undefined }))}
        total={{ ...total, points: undefined }}
      />,
    )

    expect(screen.queryByRole('columnheader', { name: 'punten' })).toBeNull()
    expect(figures('Totaal')).toEqual(['5', '3', '1', '1', '+6'])
    expect(legendOf(container)).toEqual(['gespeeld', 'winst', 'gelijk', 'verlies', 'doelsaldo'])
  })

  it('has no foot without a total', () => {
    const { container } = render(<RecordTable caption={props.caption} rows={rows} />)

    expect(container.querySelector('tfoot')).toBeNull()
  })

  it('gives every icon its full word, in the title and under the table', () => {
    const { container } = render(<RecordTable {...props} />)

    expect([...container.querySelectorAll('thead th span[title]')].map((head) => head.getAttribute('title'))).toEqual([
      'Gespeeld',
      'Winst',
      'Gelijk',
      'Verlies',
      'Punten',
      'Doelsaldo',
    ])
    expect(legendOf(container)).toEqual(['gespeeld', 'winst', 'gelijk', 'verlies', 'punten', 'doelsaldo'])
  })

  it('has no bars, no link and no image, and stands in a block that scrolls when it does not fit', () => {
    const { container } = render(<RecordTable {...props} />)

    expect(container.querySelector('.hf-bar')).toBeNull()
    expect(container.querySelector('.hf-table-scroll')?.getAttribute('aria-label')).toBe(props.caption)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    // The icons of the headers are drawings, hidden from assistive technology: no image.
    expect(container.querySelector('img, picture, [role="img"]')).toBeNull()
  })

  it('shows the names of rows as text, not as HTML', () => {
    const { container } = render(<RecordTable {...props} rows={[{ ...rows[0]!, name: '<b>Thuis</b>' }]} />)

    expect(container.querySelector('tbody th')?.textContent).toBe('<b>Thuis</b>')
    expect(container.querySelector('tbody b')).toBeNull()
  })

  it('passes other props on and adds its own class to a given one', () => {
    const { container } = render(<RecordTable {...props} className="extra" id="uitslagen" />)

    expect(container.firstElementChild?.className).toBe('hf-record-table hf-bar-place extra')
    expect(container.firstElementChild?.id).toBe('uitslagen')
  })
})
