import type { DataTableColumn, DataTableRow } from './dataTableTypes'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { Marked } from './dataTableParts'

/** The widths in em that data-table.css has a container query for. */
export const stackWidths = { from: 12, to: 24 }

/**
 * The advance of a character in em, in the semibold of the text font: a little more than the
 * real one, so a table is not shown where it would not fit.
 */
const advance = (character: string) => {
  if (/[ijlI.,:;'!|]/u.test(character)) {
    return 0.31
  }

  if (/[frt() -]/u.test(character)) {
    return 0.39
  }

  if (/[mwMW]/u.test(character)) {
    return 0.89
  }

  return /\p{Lu}/u.test(character) ? 0.69 : 0.57
}

/** The width of the widest word: a word ends at a space or after a hyphen. */
const widestWord = (text: string) =>
  Math.max(
    0,
    ...(text.match(/[^\s-]+-?/gu) ?? []).map((word) =>
      [...word].reduce((width, character) => width + advance(character), 0),
    ),
  )

/** A mark beside the second line, with the space after it (data-table.css). */
const markWidth = 1.75

/** The space beside the text of a cell, both sides together. */
const cellPadding = 1

/**
 * The width in whole em that a table of these columns and rows needs when every text breaks
 * between its words, or nothing when it is wider than the widest place we ask about. It is an
 * estimate from the characters, because the server does not know the font.
 */
export const stackWidth = (columns: readonly DataTableColumn[], rows: readonly DataTableRow[]) => {
  const total = columns.reduce((sum, column, index) => {
    const texts =
      index === 0
        ? rows.flatMap((row) => [row.header, typeof row.secondary === 'string' ? row.secondary : ''])
        : rows.map((row) => {
            const cell = row.cells[index - 1]

            return typeof cell === 'number' ? formatNumber(cell) : typeof cell === 'string' ? cell : ''
          })

    // A mark stands on one line with the first word of its text.
    const marked =
      index === 0
        ? rows.map((row) =>
            row.secondaryMark === undefined || typeof row.secondary !== 'string'
              ? 0
              : widestWord(row.secondary) + markWidth,
          )
        : []

    return sum + Math.max(...marked, ...[column.name, ...texts].map((text) => widestWord(String(text)))) + cellPadding
  }, 0)
  const width = Math.max(stackWidths.from, Math.ceil(total))

  return width > stackWidths.to ? undefined : width
}

/**
 * The rows of a table with `stack` for a place that is too narrow for the table: a list with
 * the row header on a line of its own and the figures in words under it.
 */
export const StackedRows = ({ caption, rows }: { caption: string; rows: readonly DataTableRow[] }) => (
  <ul aria-label={caption} className="hf-data-table-stack-list" role="list">
    {rows.map((row) => (
      <li className={classNames(row.total === true && 'hf-data-table-total')} key={row.header}>
        <span>{row.display ?? row.header}</span>
        {row.secondary === undefined ? null : (
          <span className="hf-meta hf-data-table-stack-secondary">
            <Marked mark={row.secondaryMark}>{row.secondary}</Marked>
          </span>
        )}
        <span className="hf-data-table-stack-words">
          {row.words?.map((words) => (
            <span key={words}>{words}</span>
          ))}
        </span>
      </li>
    ))}
  </ul>
)
