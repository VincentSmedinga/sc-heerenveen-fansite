import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { MatchIcon, type MatchIconName } from '../match-icon/MatchIcon'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { moreColumnClass, signedNumber, type TableColumn, tableColumns, tableLegend } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'

export type RecordTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table and says what it holds, such as
   * `De uitslagen van sc Heerenveen tegen Demo Boys, thuis, uit en in totaal`. Only a screen
   * reader gets it: the caption is not shown.
   */
  caption: string
  /** A record table has no children: everything it shows comes from the props below. */
  children?: never
  /** The rows of the table, in the order they are shown. */
  rows: RecordTableRow[]
  /**
   * The row with the sums, such as `Totaal`, under the other rows and in bold. It is a `tfoot`,
   * so a screen reader knows it is the total of the rows above.
   */
  total?: RecordTableRow
}

export type RecordTableRow = {
  /** The matches drawn. */
  drawn: number
  /** The goals for minus the goals against, negative when we scored fewer. */
  goalDifference: number
  /**
   * An icon before the name, such as `home` before `Thuis`. It is hidden from assistive
   * technology: the name says it. When one row has an icon, the rows and the total without one
   * get an empty place as wide as an icon, so the names stand under each other.
   */
  icon?: MatchIconName | undefined
  /** The matches lost. */
  lost: number
  /** What the row is about, such as `Thuis`, `Uit` or `Totaal`. */
  name: string
  /** The matches played. */
  played: number
  /**
   * The points. The column of the points is there when every row, and the total, has them,
   * so a table of matches that give no points leaves them out.
   */
  points?: number | undefined
  /** The matches won. */
  won: number
}

type Column = TableColumn & {
  /** The class of the figures: the colour of the result, or the key figure (the points). */
  figureClass?: string
  /** What the column is, for the key of its cells. */
  id: 'drawn' | 'goalDifference' | 'lost' | 'played' | 'points' | 'won'
}

const columns: Column[] = [
  { ...tableColumns.played, id: 'played' },
  { ...tableColumns.won, figureClass: 'hf-match-win', id: 'won', more: true },
  { ...tableColumns.drawn, figureClass: 'hf-match-draw', id: 'drawn', more: true },
  { ...tableColumns.lost, figureClass: 'hf-match-loss', id: 'lost', more: true },
  { ...tableColumns.points, figureClass: 'hf-key', id: 'points' },
  { ...tableColumns.goalDifference, id: 'goalDifference' },
]

/**
 * The record of sc Heerenveen against one opponent: a real `table` with a row for each part
 * (at home and away) and a column for each figure, and under them the row with the total. It
 * has the look of the table of `StandingsTable`, with a caption that is not shown, column
 * headers with `scope`, a row header for each row, and under the table the legend with the
 * icons and their words (`tableLegend`). A screen reader hears the full word, not the icon.
 * The wins, draws and losses have the colours of the results (green, grey and red), as in
 * `Match`; the words in the header say what they are, so the colour is not alone. The
 * points are the key figure, in the heaviest weight, and so is the total row. A row can have
 * an icon before its name (`icon`), as a second sign beside the word. Put it in
 * `DataTable.More` to show the wins, draws and losses after a button where they don't fit.
 *
 * It is a form of its own next to `StandingsTable` and not a general version of it: a standings
 * table has a place, a club and points, with a bar, and this one has none of them. The two
 * share the look of the table (base/table.css) and of the legend and the place (bar/bar.css),
 * so they match without sharing code.
 */
export const RecordTable = ({ caption, className, rows, total, ...props }: RecordTableProps) => {
  const withPoints = [...rows, ...(total ? [total] : [])].every((row) => row.points !== undefined)
  // Wins, draws and losses only wait where the table does not fit, so a table without the
  // column of the points, which is narrower, keeps them on a narrower card (#2721).
  const step = withPoints ? 'narrower' : 'narrowest'
  const shown = columns
    .filter((column) => column.id !== 'points' || withPoints)
    .map((column) => (column.more === true ? { ...column, more: step as 'narrower' | 'narrowest' } : column))

  const withIcons = [...rows, ...(total ? [total] : [])].some((row) => row.icon !== undefined)

  const header = (row: RecordTableRow) => (
    <th scope="row">
      {withIcons && (
        <span className="hf-record-table-icon">{row.icon !== undefined && <MatchIcon name={row.icon} />}</span>
      )}
      {row.name}
    </th>
  )

  const cells = (row: RecordTableRow) =>
    shown.map((column) => (
      <td className={classNames('hf-numeric', column.figureClass, moreColumnClass(column.more))} key={column.id}>
        {column.id === 'goalDifference' ? signedNumber(row.goalDifference) : formatNumber(row[column.id] ?? 0)}
      </td>
    ))

  return (
    <div {...props} className={classNames('hf-record-table hf-bar-place', className)}>
      <TableScroll className="hf-table-block" label={caption}>
        <table className="hf-bar-table">
          <caption className="hf-visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="hf-visually-hidden">Onderdeel</span>
              </th>
              {shown.map((column) => (
                <th className={classNames('hf-numeric', moreColumnClass(column.more))} key={column.id} scope="col">
                  <TableColumnHead icon={column.icon} name={column.name} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                {header(row)}
                {cells(row)}
              </tr>
            ))}
          </tbody>
          {total && (
            <tfoot>
              <tr>
                {header(total)}
                {cells(total)}
              </tr>
            </tfoot>
          )}
        </table>
      </TableScroll>
      <p className="hf-meta hf-bar-legend">{tableLegend(shown)}</p>
    </div>
  )
}
