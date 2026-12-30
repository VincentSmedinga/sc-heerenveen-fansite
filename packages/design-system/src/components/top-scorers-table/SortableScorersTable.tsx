'use client'

import { type ReactNode, useState, useSyncExternalStore } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { describeSorting, firstDirection, nextSorting, type Sorting, sortRows } from '../data-table/sortRows'
import { Icon } from '../icon/Icon'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { moreColumnClass, type TableColumn } from '../table-columns'
import { ExpandableScorerRow } from './ExpandableScorerRow'

/** A player of the sortable table: what the server drew of the row, and what it sorts on. */
export type SortableScorer = {
  /** What the two columns of figures sort on; `null` is a figure we lack. */
  goals: number
  /** The goals as they are shown, with their bar. */
  goalsCell: ReactNode
  /** The key of the row. */
  id: number | string
  /** The name of the button that opens the row, with `panel`. */
  label?: string | undefined
  minutesPerGoal: null | number
  /** The row header with the name, and the column Jaren when the table has it. */
  name: ReactNode
  /** The matches of the player, when the row opens. */
  panel?: ReactNode
  /** The place in the list of the goals. */
  position: number
}

const subscribeToNothing = () => () => undefined

/** The columns that sort, by their number for `sortRows`. */
const goalsColumn = 1
const minutesColumn = 2
const startOrder: Sorting = { column: goalsColumn, direction: 'descending' }

/**
 * The table of `TopScorersTable` with the column minutes per goal, which sorts on the goals and
 * on the minutes, as the table of all the players does (`SortableDataTable`). It starts on the
 * goals, the most first. Without JavaScript and in the first render of the browser the headers
 * are plain, so the server sends the table in that order. The place of a row follows the column
 * that sorts, with ⋮ when it is shared (see `PlaceCell`): the place of the goals, or the place
 * among the minutes, the fewest first. A player without a figure stands last, whichever way the
 * column is sorted, and has no place. It belongs to `TopScorersTable` and is not exported from
 * the package.
 */
export const SortableScorersTable = ({
  caption,
  columns,
  expandable,
  headEnd,
  headStart,
  players,
  span,
}: {
  caption: string
  /** The two columns of figures: the goals and the minutes per goal. */
  columns: readonly [TableColumn, TableColumn]
  /** Whether a row opens, so every row has the cell of the arrow. */
  expandable: boolean
  /** The header of the column of the arrows, when there is one. */
  headEnd: ReactNode
  /** The headers before the figures: the place, the player and Jaren. */
  headStart: ReactNode
  players: readonly SortableScorer[]
  /** The number of columns, for the row with the matches. */
  span: number
}) => {
  const scripted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
  const [sorting, setSorting] = useState(startOrder)
  const [announcement, setAnnouncement] = useState('')
  const sorted = sortRows(
    players.map((player) => ({ cells: [player.goals, player.minutesPerGoal], header: '', player })),
    sorting,
  ).map((row) => row.player)
  const minutes = players.flatMap((player) => (player.minutesPerGoal === null ? [] : [player.minutesPerGoal]))
  const places = sorted.map((player) => {
    if (sorting.column === goalsColumn) {
      return player.position
    }
    const own = player.minutesPerGoal

    return own === null ? null : minutes.filter((other) => other < own).length + 1
  })
  // A row without a place shares it with no other.
  const shared = sharedPlaces(places.map((place, index) => place ?? -index))

  const sortOn = (column: number) => {
    const first = firstDirection('numbers', column === minutesColumn)
    // With a start order there is always a next one.
    const next = nextSorting(sorting, column, first, startOrder) ?? startOrder
    const back = next.column === startOrder.column && next.direction === startOrder.direction

    setSorting(next)
    setAnnouncement(describeSorting(columns[column - 1]?.name ?? '', next.direction, 'numbers', back))
  }

  const header = (column: TableColumn, index: number) => {
    const number = index + 1
    const active = sorting.column === number
    const arrow = active && <Icon name={sorting.direction === 'ascending' ? 'arrow-up' : 'arrow-down'} />
    const label = <TableColumnHead icon={column.icon} name={column.name} />

    return (
      <th
        aria-sort={scripted || active ? (active ? sorting.direction : 'none') : undefined}
        className={classNames('hf-numeric', number === goalsColumn && 'hf-bar-head', moreColumnClass(column.more))}
        key={column.name}
        scope="col"
      >
        {scripted ? (
          <button
            className="hf-data-table-sort"
            onClick={() => {
              sortOn(number)
            }}
            type="button"
          >
            {arrow}
            <span className="hf-data-table-sort-text">{label}</span>
          </button>
        ) : (
          <>
            {arrow}
            {label}
          </>
        )}
      </th>
    )
  }

  return (
    <>
      <table className="hf-top-scorers-table hf-bar-table">
        <caption className="hf-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {headStart}
            {columns.map(header)}
            {headEnd}
          </tr>
        </thead>
        <tbody>
          {sorted.map((player, index) => {
            const cells = (
              <>
                {places[index] === null ? (
                  <td className="hf-numeric">
                    <span aria-hidden="true">–</span>
                    <span className="hf-visually-hidden">geen plaats</span>
                  </td>
                ) : (
                  <PlaceCell position={places[index]!} shared={shared[index]!} />
                )}
                {player.name}
                <td className={classNames('hf-numeric', sorting.column === goalsColumn && 'hf-key')}>
                  {player.goalsCell}
                </td>
                <td
                  className={classNames(
                    'hf-numeric',
                    sorting.column === minutesColumn && 'hf-key',
                    moreColumnClass(columns[1].more),
                  )}
                >
                  {player.minutesPerGoal === null ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="hf-visually-hidden">niet bekend</span>
                    </>
                  ) : (
                    formatNumber(player.minutesPerGoal)
                  )}
                </td>
              </>
            )

            return player.panel === undefined ? (
              <tr key={player.id}>
                {cells}
                {expandable ? <td className="hf-top-scorers-toggle" /> : null}
              </tr>
            ) : (
              <ExpandableScorerRow
                cells={cells}
                colSpan={span}
                key={player.id}
                label={player.label ?? ''}
                panel={player.panel}
              />
            )
          })}
        </tbody>
      </table>
      {scripted ? (
        <div className="hf-visually-hidden" role="status">
          {announcement}
        </div>
      ) : null}
    </>
  )
}
