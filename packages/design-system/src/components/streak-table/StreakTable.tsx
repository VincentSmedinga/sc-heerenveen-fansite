import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { TableScroll } from '../table-scroll/TableScroll'
import { Text } from '../text/Text'

export type StreakTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table and says what it holds, such as
   * `De langste reeksen zeges van sc Heerenveen sinds 1990/91, alle wedstrijden`. Only
   * a screen reader gets it: the caption is not shown.
   */
  caption: string
  /** A streak table has no children: everything it shows comes from the props below. */
  children?: never
  /**
   * The names of the two columns, such as `['Op rij', 'Wanneer']`. Only a screen reader gets
   * them: the column headers are not shown.
   */
  columns: readonly [figure: string, header: string]
  /** The rows of the table, in the order they are shown. The table doesn't sort. */
  rows: readonly StreakTableRow[]
}

export type StreakTableRow = {
  /** What is under the grey line, such as a plain `Disclosure` with the matches. */
  content?: ReactNode
  /** The number in the first column, such as the wins in a row. */
  figure: number
  /**
   * The row header, such as `19 sep 2026 tot 7 nov 2026`. It is the key of the row too, so
   * every row has a header of its own.
   */
  header: string
  /**
   * A label beside the header, such as a `Tag` with the tone `open` that says `Loopt nog`. It
   * is part of the row header: a screen reader hears it after a comma.
   */
  label?: ReactNode
  /** The grey line under the header, such as `Seizoen 2026/27.`. */
  meta?: ReactNode
}

/**
 * A table of series, such as the longest series of wins: a real `table` with two columns. The
 * first is the number, large and bold in the colour of the headings. The second is the row
 * header, in ordinary text, with a label beside it, and under it a grey line and free content,
 * such as a button with the matches. The column headers and the caption are only for a screen
 * reader. The table has no sorting buttons: the page gives the order.
 *
 * Only the header and the label are the header of the row. The grey line and the content stand
 * in a second row of the same series, and the number spans both rows (`rowspan`), so a screen
 * reader names the series by its header alone and not by the button under it. Each series is a
 * `tbody` of its own, with the thin line above it.
 */
export const StreakTable = ({ caption, className, columns, rows, ...props }: StreakTableProps) => (
  <div {...props} className={classNames('hf-streak-table', className)}>
    <TableScroll className="hf-table-block" label={caption}>
      <table>
        <caption className="hf-visually-hidden">{caption}</caption>
        <thead className="hf-visually-hidden">
          <tr>
            <th scope="col">{columns[0]}</th>
            <th scope="col">{columns[1]}</th>
          </tr>
        </thead>
        {rows.map((row) => {
          const more = row.meta !== undefined || row.content !== undefined

          return (
            <tbody key={row.header}>
              <tr>
                <td className="hf-numeric hf-streak-table-figure" rowSpan={more ? 2 : undefined}>
                  <span className="hf-streak-table-number">{formatNumber(row.figure)}</span>
                </td>
                <th className="hf-streak-table-header" scope="row">
                  <span className="hf-streak-table-header-line">
                    <span>{row.header}</span>
                    {row.label !== undefined && (
                      <>
                        <span className="hf-visually-hidden">, </span>
                        {row.label}
                      </>
                    )}
                  </span>
                </th>
              </tr>
              {more && (
                <tr className="hf-streak-table-more">
                  <td>
                    {row.meta !== undefined && <Text appearance="meta">{row.meta}</Text>}
                    {row.content}
                  </td>
                </tr>
              )}
            </tbody>
          )
        })}
      </table>
    </TableScroll>
  </div>
)
