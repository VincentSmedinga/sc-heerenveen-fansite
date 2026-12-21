import { describe, expect, it } from 'vitest'

import {
  allPlayersColumns,
  allPlayersGroups,
  cellsOf,
  missingSentences,
  rowsOf,
  startingOrder,
} from './all-players-table'
import { seasonFigureColumns, seasonFigureTable } from './player-season-figures'
import { figuresData } from './test-report-figures'

const table = seasonFigureTable(figuresData, figuresData)
// Fewer reports than half of the matches: Minuten per doelpunt is missing too.
const thin = seasonFigureTable({ ...figuresData, known: 3 }, figuresData)
const complete = { ...table.columns, goalInvolvement: { available: true } } as const

describe('the columns of all players', () => {
  it('has each of the fifteen figures once, and a groups that holds every column once', () => {
    expect(allPlayersColumns.map(({ figure }) => figure).toSorted()).toEqual([...seasonFigureColumns].toSorted())
    expect(allPlayersGroups.flatMap(({ columns }) => columns)).toEqual(
      allPlayersColumns.map(({ column }) => column.name),
    )
  })

  it('has a different word in ?sorteer= for each column', () => {
    expect(new Set(allPlayersColumns.map(({ slug }) => slug)).size).toBe(15)
  })
})

describe('the order the table starts in', () => {
  it('is the minutes, the most first, without ?sorteer=', () => {
    expect(startingOrder(undefined, complete)).toEqual({ column: 'minuten', direction: 'descending' })
  })

  it('is the column of ?sorteer=, the most first', () => {
    expect(startingOrder('assists', complete)).toEqual({ column: 'assists', direction: 'descending' })
    expect(startingOrder('doelpunten-als-invaller', complete)).toEqual({
      column: 'doelpunten als invaller',
      direction: 'descending',
    })
  })

  it('has the lowest first for minutes per goal', () => {
    expect(startingOrder('minuten-per-doelpunt', complete)).toEqual({
      column: 'minuten per doelpunt',
      direction: 'ascending',
    })
  })

  it('is the minutes for a value that is no column, one given twice and a column that is missing', () => {
    const start = { column: 'minuten', direction: 'descending' }

    expect(startingOrder('onzin', complete)).toEqual(start)
    expect(startingOrder(['assists', 'rood'], complete)).toEqual(start)
    expect(startingOrder('totaal', table.columns)).toEqual(start)
    expect(startingOrder('minuten-per-doelpunt', thin.columns)).toEqual(start)
  })
})

describe('the cells', () => {
  it('has one cell for each column, the share with its own text and a sign for what is not known', () => {
    const [oyen, , , , reserve] = table.rows

    expect(cellsOf(oyen!)).toHaveLength(15)
    expect(cellsOf(oyen!)[2]).toEqual({ sortValue: 930 / 1080, text: '86,1%' })
    expect(cellsOf(oyen!)[10]).toEqual({ missing: 'niet bekend' })
    expect(cellsOf(oyen!)[14]).toEqual({ missing: 'geen keeper' })
    expect(cellsOf(reserve!)[14]).toBe(0)
  })

  it('gives the row the name to sort on', () => {
    expect(rowsOf(table.rows).map((row) => row.sortHeader)).toEqual(['Oyen', 'Mees', 'Vos', 'Bank', 'Reserve'])
  })
})

describe('the sentences under the table', () => {
  it('has one for each column that is missing for the season', () => {
    expect(missingSentences(table.columns)).toEqual([
      'Het totaal van doelpunten en assists staat er niet: van dit seizoen kennen we de assists niet allemaal.',
    ])
    expect(missingSentences(thin.columns)).toEqual([
      'Het totaal van doelpunten en assists staat er niet: van dit seizoen kennen we de assists niet allemaal.',
      'Minuten per doelpunt staat er niet: de verslagen dekken minder dan de helft van de wedstrijden.',
    ])
    expect(missingSentences(complete)).toEqual([])
  })
})
