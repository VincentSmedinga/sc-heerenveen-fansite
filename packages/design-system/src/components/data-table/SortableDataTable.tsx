'use client'

import { type ComponentPropsWithoutRef, type ReactNode, useMemo, useState, useSyncExternalStore } from 'react'

import type { DataTableColumn, DataTableRow, DataTableTextColumn, DataTableTextRow } from './dataTableTypes'

import { classNames } from '../classNames'
import { Icon } from '../icon/Icon'
import { SegmentedControl } from '../segmented-control/SegmentedControl'
import { tableLegend } from '../table-columns'
import {
  ColumnText,
  footnotesOf,
  groupColumnClass,
  keyColumnOf,
  needsFoldContainer,
  numberColumnClass,
  PlaceHeader,
  RowNumberHeader,
  TableContainer,
  TableRows,
  textColumnClass,
  TextColumnText,
  textFootnotesOf,
  TextTableRows,
} from './dataTableParts'
import {
  describeSorting,
  firstDirection,
  type SortableRow,
  type Sorting,
  sortKindOf,
  sortRows,
  sortWay,
} from './sortRows'

/** A group of columns, with the indexes of its columns in the table (see `DataTable`). */
export type ColumnGroup = { columns: readonly number[]; name: string }

/** The words of a list of names: `a, b en c`. */
const listOf = (names: readonly string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} en ${names.at(-1) ?? ''}`

export type SortableDataTableProps =
  | (SortableDataTableBase & {
      appearance: 'numbers'
      columns: readonly DataTableColumn[]
      /** The order the table starts in, and the third click gives back (see `DataTable`). */
      defaultSorting?: Sorting | undefined
      /** The groups of columns, which a narrow block shows one at a time (see `DataTable`). */
      groups?: readonly ColumnGroup[] | undefined
      /** The text that goes with the legend, and the id of the paragraph that holds it. */
      legendParts?: undefined | { footnotes: ReactNode; id: string; text: ReactNode }
      /** Whether the rows have a `position`, which travels with them (`sortablePlaces`). */
      places?: boolean
      /** Whether each row starts with its number on the screen (see `DataTable`). */
      rowNumbers?: boolean
      rows: readonly DataTableRow[]
    })
  | (SortableDataTableBase & {
      appearance: 'text'
      columns: readonly DataTableTextColumn[]
      defaultSorting?: never
      groups?: never
      legendParts?: never
      places?: never
      rowNumbers?: never
      rows: readonly DataTableTextRow[]
    })

type SortableDataTableBase = Omit<ComponentPropsWithoutRef<'table'>, 'children'> & {
  caption: string
  /** The name of the block that scrolls (see `TableContainer`). */
  label?: string | undefined
  /** For each column whether it can sort, as `DataTable` worked it out on the server. */
  sortableColumns: readonly boolean[]
}

const subscribeToNothing = () => () => undefined

/**
 * The table of a `DataTable` that can sort, with numbers or with text. Without JavaScript, and
 * in the first render of the browser, it is the plain table in the order of `rows`, so the
 * server sends the whole table and nothing is dead. With JavaScript the headers of the columns
 * that can sort become buttons.
 * A click sorts on the column: the first time the biggest number first, A to Z for text, or
 * the oldest first for a column with `date`.
 * The second click turns the direction round, and the third gives the order of `rows` back,
 * with no arrow and `aria-sort="none"` on every header. A table with a `defaultSorting` starts
 * sorted, so the server draws that order with its arrow and `aria-sort`, and the third click
 * gives that back instead. The sorted header has `aria-sort` and
 * an arrow, the other sortable headers have `aria-sort="none"`, and a line that is not shown,
 * in a polite live region, says what happened. The focus stays on the button, because the
 * header is not rebuilt.
 * The column that is sorted on is the key figure of a table with numbers, in the heaviest
 * weight, and so is the column with `key` before the visitor has sorted. Bold is never the
 * only sign: the button and `aria-sort` say it too.
 */
export const SortableDataTable = ({
  appearance,
  caption,
  className,
  columns,
  defaultSorting,
  groups,
  label: blockLabel,
  legendParts,
  places = false,
  rowNumbers = false,
  rows,
  sortableColumns,
  ...props
}: SortableDataTableProps) => {
  // Whether script runs: only then the headers are buttons. The server and the first render of
  // the browser say no, so the page is the same for both.
  const scripted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
  const [sorting, setSorting] = useState<Sorting | undefined>(defaultSorting)
  const [announcement, setAnnouncement] = useState('')
  // The group that is shown starts as the one with the column the table is sorted on.
  const [chosen, setChosen] = useState(() =>
    Math.max(
      0,
      (groups ?? []).findIndex(
        (group) => defaultSorting !== undefined && group.columns.includes(defaultSorting.column),
      ),
    ),
  )
  const text = appearance === 'text'
  // The key figure is the column the visitor sorted on. Before that, and without script, it is
  // the column with `key`. A table sorted on its first column, which holds the row headers, has
  // none: the row headers are already the semibold of a header.
  const declaredKey = text ? -1 : keyColumnOf(columns as readonly DataTableColumn[])
  const keyColumn = sorting === undefined ? declaredKey : sorting.column
  const sorted = useMemo(
    // Equal values stand in the order of the row headers in a table with numbers, and in the
    // order of the page in a table with text.
    () => (sorting === undefined ? rows : sortRows<SortableRow>(rows, sorting, { byHeader: !text })),
    [rows, sorting, text],
  )

  // The columns the chosen group leaves out. A column in no group, and the first, always stay.
  const hiddenColumns = columns.map(
    (_column, index) =>
      groups !== undefined &&
      index > 0 &&
      groups.some((group) => group.columns.includes(index)) &&
      groups[chosen]?.columns.includes(index) !== true,
  )

  const sortOn = (column: number) => {
    const kind = sortKindOf(rows as readonly SortableRow[], column, columns[column]?.date)
    const first = firstDirection(kind, !text && (columns[column] as DataTableColumn).startLow === true)
    const second = first === 'ascending' ? 'descending' : 'ascending'
    // The first click sorts, the second turns round, the third gives the starting order back.
    let next: Sorting | undefined =
      sorting?.column !== column
        ? { column, direction: first }
        : sorting.direction === first
          ? { column, direction: second }
          : defaultSorting

    // At the start the column is already in its starting direction: the click turns it round.
    if (next?.column === sorting?.column && next?.direction === sorting?.direction) {
      next = { column, direction: sorting?.direction === 'ascending' ? 'descending' : 'ascending' }
    }

    const back =
      defaultSorting !== undefined &&
      next?.column === defaultSorting.column &&
      next.direction === defaultSorting.direction
    const shown = next ?? undefined

    setSorting(shown)
    setAnnouncement(describeSorting(columns[column]?.name ?? '', shown?.direction, kind, back))
  }

  const header = (column: DataTableColumn | DataTableTextColumn, index: number) => {
    const active = sorting?.column === index
    const sortable = scripted && sortableColumns[index] === true
    const arrow = active && <Icon name={sorting.direction === 'ascending' ? 'arrow-up' : 'arrow-down'} />
    const label = text ? (
      <TextColumnText column={column as DataTableTextColumn} named={sortable} />
    ) : (
      <ColumnText column={column as DataTableColumn} named={sortable} />
    )
    // A column of figures ends where its figures end; a column that folds holds text.
    const atEnd =
      !text && index > 0 && (column as DataTableColumn).fold !== true && (column as DataTableColumn).text !== true

    return (
      <th
        aria-sort={
          sortableColumns[index] === true && (sortable || active) ? (active ? sorting.direction : 'none') : undefined
        }
        className={classNames(
          text ? textColumnClass(column as DataTableTextColumn) : numberColumnClass(column as DataTableColumn, index),
          groupColumnClass(hiddenColumns, index),
        )}
        key={column.name}
        scope="col"
      >
        {sortable ? (
          <button
            className="hf-data-table-sort"
            onClick={() => {
              sortOn(index)
            }}
            type="button"
          >
            {atEnd && arrow}
            <span className="hf-data-table-sort-text">{label}</span>
            {!atEnd && arrow}
          </button>
        ) : (
          // Without script the sorted header has no button, but it still shows its arrow.
          <>
            {atEnd && arrow}
            {label}
            {!atEnd && arrow}
          </>
        )}
      </th>
    )
  }

  const table = (
    <table
      {...props}
      className={classNames('hf-data-table', text ? 'hf-data-table-text' : 'hf-data-table-sortable', className)}
    >
      <caption className="hf-visually-hidden">{caption}</caption>
      <thead>
        <tr>
          {rowNumbers && <RowNumberHeader />}
          {places && <PlaceHeader />}
          {columns.map(header)}
        </tr>
      </thead>
      {text ? (
        <TextTableRows
          columns={columns as readonly DataTableTextColumn[]}
          footnotes={textFootnotesOf(rows as unknown as readonly DataTableTextRow[])}
          rows={sorted as unknown as readonly DataTableTextRow[]}
        />
      ) : (
        <TableRows
          columns={columns as readonly DataTableColumn[]}
          footnotes={footnotesOf(rows as readonly DataTableRow[])}
          hiddenColumns={hiddenColumns}
          keyColumn={keyColumn}
          markShared={sorting === undefined}
          rowNumbers={rowNumbers}
          rows={sorted as unknown as readonly DataTableRow[]}
          withPosition={places}
        />
      )}
    </table>
  )

  // The message for screen readers stays next to the table, inside its block.
  const block = (
    <TableContainer fold={text && needsFoldContainer(columns as readonly DataTableTextColumn[])} label={blockLabel}>
      {table}
      {scripted && (
        <div className="hf-data-table-status hf-visually-hidden" role="status">
          {announcement}
        </div>
      )}
    </TableContainer>
  )

  if (groups === undefined || groups.length === 0) {
    return block
  }

  const chooseGroup = (value: string) => {
    const index = Number(value)
    const group = groups[index]

    setChosen(index)
    setAnnouncement(
      `Toont de kolommen van ${group?.name ?? ''}: ${listOf((group?.columns ?? []).map((column) => columns[column]?.name ?? ''))}.`,
    )
  }
  // The sorted column may be in a group that is not shown: a line above the table says so.
  const sortedHidden = sorting !== undefined && hiddenColumns[sorting.column] === true
  const sortedKind = sorting === undefined ? 'text' : sortKindOf(rows as readonly SortableRow[], sorting.column)
  const groupItems = (groups[chosen]?.columns ?? []).flatMap((column) => {
    const { icon, name } = columns[column] as DataTableColumn

    return icon === undefined ? [] : [{ icon, name }]
  })

  return (
    <div className="hf-data-table-groups hf-flow" data-ready={scripted ? '' : undefined}>
      {scripted && (
        <div className="hf-data-table-group-buttons">
          <SegmentedControl
            label="Kolommen"
            onChange={chooseGroup}
            options={groups.map((group, index) => ({ label: group.name, value: String(index) }))}
            size="small"
            value={String(chosen)}
          />
        </div>
      )}
      {sortedHidden && (
        <p className="hf-meta hf-data-table-group-sorted">
          Gesorteerd op {columns[sorting.column]?.name}, {sortWay(sortedKind, sorting.direction)}
        </p>
      )}
      {block}
      {legendParts !== undefined && (
        <p className="hf-meta hf-bar-legend" id={legendParts.id}>
          <span className="hf-data-table-legend-all">{legendParts.text}</span>
          <span className="hf-data-table-legend-group">{tableLegend(groupItems, { fullStop: true })}</span>
          {legendParts.footnotes}
        </p>
      )}
    </div>
  )
}
