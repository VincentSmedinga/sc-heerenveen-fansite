import { describe, expect, it } from 'vitest'

import type { DataTableRow } from './dataTableTypes'

import {
  describeSorting,
  firstDirection,
  isNumericColumn,
  isSortableColumn,
  sortKindOf,
  sortRows,
  sortValueOf,
} from './sortRows'

const headers = (rows: readonly DataTableRow[]) => rows.map((row) => row.header)

describe('sortRows', () => {
  it('sorts numbers as numbers, not as text', () => {
    const rows = [
      { cells: [9], header: 'A' },
      { cells: [10], header: 'B' },
      { cells: [100], header: 'C' },
    ]

    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }))).toEqual(['A', 'B', 'C'])
    expect(headers(sortRows(rows, { column: 1, direction: 'descending' }))).toEqual(['C', 'B', 'A'])
  })

  it('sorts text by the Dutch rules, where a capital and an accent do not count', () => {
    const rows = [
      { cells: ['b'], header: 'Rij 1' },
      { cells: ['É'], header: 'Rij 2' },
      { cells: ['a'], header: 'Rij 3' },
      { cells: ['Z'], header: 'Rij 4' },
      { cells: ['e'], header: 'Rij 5' },
    ]

    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }))).toEqual([
      'Rij 3',
      'Rij 1',
      'Rij 2',
      'Rij 5',
      'Rij 4',
    ])
  })

  it('sorts the row headers as text when the first column is chosen, and numbers inside them in order', () => {
    const rows = [
      { cells: [1], header: 'ajax' },
      { cells: [2], header: 'Zwolle' },
      { cells: [3], header: 'Étoile' },
      { cells: [4], header: 'Club 10' },
      { cells: [5], header: 'Club 2' },
    ]

    expect(headers(sortRows(rows, { column: 0, direction: 'ascending' }))).toEqual([
      'ajax',
      'Club 2',
      'Club 10',
      'Étoile',
      'Zwolle',
    ])
    expect(headers(sortRows(rows, { column: 0, direction: 'descending' })).at(0)).toBe('Zwolle')
  })

  it('keeps equal values in the order of the row headers, A to Z, with byHeader, whichever the direction', () => {
    const rows = [
      { cells: [3], header: 'Cees' },
      { cells: [5], header: 'Bas' },
      { cells: [3], header: 'Anne' },
      { cells: [5], header: 'Dirk' },
    ]

    expect(headers(sortRows(rows, { column: 1, direction: 'descending' }, { byHeader: true }))).toEqual([
      'Bas',
      'Dirk',
      'Anne',
      'Cees',
    ])
    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }, { byHeader: true }))).toEqual([
      'Anne',
      'Cees',
      'Bas',
      'Dirk',
    ])
    // Without it, equal values stay in the order of the page.
    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }))).toEqual(['Cees', 'Anne', 'Bas', 'Dirk'])
  })

  it('keeps the given order for rows that are equal in every way', () => {
    const rows = [
      { cells: [1, 'x'], header: 'Gelijk' },
      { cells: [1, 'y'], header: 'gelijk' },
    ]

    expect(sortRows(rows, { column: 1, direction: 'ascending' })).toEqual(rows)
    expect(sortRows(rows, { column: 1, direction: 'descending' })).toEqual(rows)
  })

  it('sorts on the sort value of a cell and not on its text', () => {
    const rows = [
      { cells: [{ sortValue: -3, text: '2–5' }], header: 'A' },
      { cells: [{ sortValue: 9, text: '10–1' }], header: 'B' },
      { cells: [{ sortValue: 0, text: '4–4' }], header: 'C' },
    ]

    expect(headers(sortRows(rows, { column: 1, direction: 'descending' }))).toEqual(['B', 'C', 'A'])
  })

  it('does not change the rows it is given', () => {
    const rows = [
      { cells: [2], header: 'A' },
      { cells: [1], header: 'B' },
    ]

    sortRows(rows, { column: 1, direction: 'ascending' })

    expect(headers(rows)).toEqual(['A', 'B'])
  })

  it('puts numbers before text in a column that holds both', () => {
    const rows = [
      { cells: ['n.v.t.'], header: 'A' },
      { cells: [7], header: 'B' },
    ]

    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }))).toEqual(['B', 'A'])
  })
})

describe('firstDirection', () => {
  const rows = [{ cells: [1, 'a', { sortValue: 2, text: '2–0' }], header: 'Rij' }]

  it('is descending for a column of numbers, with sort values, and ascending for text and the first column', () => {
    expect(isNumericColumn(rows, 1)).toBe(true)
    expect(firstDirection(sortKindOf(rows, 1))).toBe('descending')
    expect(firstDirection(sortKindOf(rows, 3))).toBe('descending')
    expect(firstDirection(sortKindOf(rows, 2))).toBe('ascending')
    expect(firstDirection(sortKindOf(rows, 0))).toBe('ascending')
  })

  it('is ascending, so the oldest first, for a column of dates, also with numbers as the value', () => {
    expect(sortKindOf(rows, 1, true)).toBe('date')
    expect(firstDirection(sortKindOf(rows, 1, true))).toBe('ascending')
  })
})

describe('describeSorting', () => {
  it('names the column with a capital and the direction in words that fit it', () => {
    expect(describeSorting('gespeeld', 'descending', 'numbers')).toBe('Gesorteerd op Gespeeld, van hoog naar laag')
    expect(describeSorting('gespeeld', 'ascending', 'numbers')).toBe('Gesorteerd op Gespeeld, van laag naar hoog')
    expect(describeSorting('Club', 'ascending', 'text')).toBe('Gesorteerd op Club, van A tot Z')
    expect(describeSorting('Club', 'descending', 'text')).toBe('Gesorteerd op Club, van Z tot A')
    expect(describeSorting('Wedstrijd', 'ascending', 'date')).toBe('Gesorteerd op Wedstrijd, van oud naar nieuw')
    expect(describeSorting('Wedstrijd', 'descending', 'date')).toBe('Gesorteerd op Wedstrijd, van nieuw naar oud')
  })
})

describe('empty cells and sort values', () => {
  const rows = [
    { cells: [''], header: 'Leeg 1' },
    { cells: [5], header: 'Vijf' },
    { cells: [{ sortValue: null, text: '?' }], header: 'Leeg 2' },
    { cells: [{ sortValue: 9, text: 'negen' }], header: 'Negen' },
  ]

  it('puts an empty cell last, whichever the direction', () => {
    expect(headers(sortRows(rows, { column: 1, direction: 'ascending' }))).toEqual([
      'Vijf',
      'Negen',
      'Leeg 1',
      'Leeg 2',
    ])
    expect(headers(sortRows(rows, { column: 1, direction: 'descending' }))).toEqual([
      'Negen',
      'Vijf',
      'Leeg 1',
      'Leeg 2',
    ])
  })

  it('counts a column with numbers and empty cells as numbers', () => {
    expect(isNumericColumn(rows, 1)).toBe(true)
    expect(firstDirection(sortKindOf(rows, 1))).toBe('descending')
  })

  it('sorts a row header on its sortHeader', () => {
    const named = [
      { cells: [], header: 'van Basten', sortHeader: 'Basten, van' },
      { cells: [], header: 'Aad' },
      { cells: [], header: 'de Jong', sortHeader: 'Jong, de' },
    ]

    expect(headers(sortRows(named, { column: 0, direction: 'ascending' }))).toEqual(['Aad', 'van Basten', 'de Jong'])
  })

  it('knows a cell without a value: a link or a sign has none, text and a sortValue have', () => {
    expect(sortValueOf(<a href="#a">x</a>)).toBeUndefined()
    expect(sortValueOf({ content: <a href="#a">x</a>, sortValue: 3 })).toBe(3)
    expect(sortValueOf('tekst')).toBe('tekst')
    expect(sortValueOf(undefined)).toBeNull()
    expect(
      isSortableColumn(
        [
          { cells: [<a href="#a">x</a>], header: 'A' },
          { cells: ['b'], header: 'B' },
        ],
        1,
      ),
    ).toBe(false)
  })
})
