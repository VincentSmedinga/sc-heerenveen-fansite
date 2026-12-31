import type { ReactNode } from 'react'

import { isValidElement } from 'react'

import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
  DataTableTextColumn,
  DataTableTextRow,
  DataTableTextValueCell,
} from './dataTableTypes'

import { formatNumber } from '../../number'
import { Bar } from '../bar/Bar'
import { classNames } from '../classNames'
import { DotLine } from '../dot-line/DotLine'
import { Link } from '../link/Link'
import { MatchIcon } from '../match-icon/MatchIcon'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { moreColumnClass } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'
import { isSortableColumn } from './sortRows'
import { wholeSeasons } from './wholeSeasons'

/** A column given as a string is a column with that name and nothing else. */
export const columnOf = (column: DataTableColumn | string): DataTableColumn =>
  typeof column === 'string' ? { name: column } : column

/**
 * The index of the column with `key`, or -1 when there is none. A table has at most one key
 * figure, so two is a mistake in the code of the page, and it throws.
 */
export const keyColumnOf = (columns: readonly { key?: boolean | undefined; name: string }[]) => {
  const keys = columns.flatMap((column, index) => (column.key === true ? [index] : []))

  if (keys.length > 1) {
    throw new Error(
      `A table has at most one key column, and these have key: ${keys.map((index) => columns[index]?.name).join(', ')}`,
    )
  }

  return keys[0] ?? -1
}

/** What a cell shows: a number the Dutch way, text as it is. */
const textOf = (cell: DataTableCell) => {
  if (typeof cell === 'number') {
    return formatNumber(cell)
  }

  if (typeof cell === 'string') {
    return cell
  }

  return cell.missing === undefined ? cell.text : '–'
}

/** Whether a cell says that its datum is not known or does not apply (`missing`). */
const isMissing = (cell: DataTableCell) => typeof cell === 'object' && cell.missing !== undefined

/**
 * The text of a column header: the icon, with the whole word for a screen reader (the name of
 * a button too, so speech control can say "click gespeeld", WCAG 2.5.3), or the abbreviation
 * with the whole word, or the name itself when the column has neither. A column with `shown`
 * has that text for the eye and `name` for a screen reader, in a table whose headers are no
 * buttons. A `marker` stands before any of them.
 */
export const ColumnText = ({ column, named = false }: { column: DataTableColumn; named?: boolean }) => (
  <>
    {column.marker}
    <ColumnWords column={column} named={named} />
  </>
)

/** The words of the header of a column, without its marker. */
const ColumnWords = ({ column, named }: { column: DataTableColumn; named: boolean }) =>
  column.shown !== undefined && !named ? (
    <>
      <span aria-hidden="true">{column.shown}</span>
      <span className="hf-visually-hidden">{column.name}</span>
    </>
  ) : column.icon !== undefined ? (
    <TableColumnHead icon={column.icon} name={column.name} />
  ) : column.abbreviation === undefined ? (
    column.name
  ) : (
    <abbr title={column.name.charAt(0).toUpperCase() + column.name.slice(1)}>
      <span aria-hidden={named ? undefined : 'true'}>{column.abbreviation}</span>
      {named && ' '}
      <span className="hf-visually-hidden">{column.name}</span>
    </abbr>
  )

/**
 * The footnotes of a table, each text once, in the order in which the rows are given, so a
 * table that sorts keeps the same asterisks.
 */
export const footnotesOf = (rows: readonly DataTableRow[]) => [
  ...new Set(
    rows
      .flatMap((row) => [
        row.footnote,
        ...row.cells.map((cell) => (typeof cell === 'object' ? cell.footnote : undefined)),
      ])
      .filter((footnote) => footnote !== undefined),
  ),
]

/** Whether a cell of a table with text is given as content with the value to sort on. */
const isValueCell = (cell: unknown): cell is DataTableTextValueCell =>
  typeof cell === 'object' && cell !== null && !isValidElement(cell) && 'sortValue' in cell

/** The footnotes of a table with text, each once, as `footnotesOf` gives them for numbers. */
export const textFootnotesOf = (rows: readonly DataTableTextRow[]) => [
  ...new Set(
    rows
      .flatMap((row) => row.cells.map((cell) => (isValueCell(cell) ? cell.footnote : undefined)))
      .filter((footnote) => footnote !== undefined),
  ),
]

/** The asterisks of a footnote: one for the first of a table, two for the second. */
export const footnoteSign = (index: number) => '*'.repeat(index + 1)

/** The asterisk after a header or a cell, and its footnote for a screen reader. */
const FootnoteMark = ({ footnote, footnotes }: { footnote: string; footnotes: readonly string[] }) => (
  <>
    <span aria-hidden="true">{footnoteSign(footnotes.indexOf(footnote))}</span>
    <span className="hf-visually-hidden">{`, ${footnote}`}</span>
  </>
)

/**
 * The classes of the header and the cells of a column of a table of numbers: the first holds
 * the row headers, and the others hold numbers, at the end, or with `fold` text at the start.
 */
export const numberColumnClass = (column: DataTableColumn | undefined, index: number) =>
  index === 0
    ? undefined
    : classNames(
        column?.fold === true
          ? 'hf-data-table-fold-column'
          : column?.text === true
            ? 'hf-data-table-text-column'
            : 'hf-numeric',
        moreColumnClass(column?.more),
      )

/** What a cell of a table of numbers shows, with what a screen reader hears and its mark. */
const CellText = ({ cell, footnotes }: { cell: DataTableCell; footnotes: readonly string[] }) => (
  <>
    {typeof cell === 'object' && cell.missing !== undefined ? (
      <>
        <span aria-hidden="true">–</span>
        <span className="hf-visually-hidden">{cell.missing}</span>
      </>
    ) : typeof cell === 'object' && cell.spoken !== undefined ? (
      <>
        <span aria-hidden="true">{wholeSeasons(textOf(cell))}</span>
        <span className="hf-visually-hidden">{cell.spoken}</span>
      </>
    ) : (
      wholeSeasons(textOf(cell))
    )}
    {typeof cell === 'object' && cell.footnote !== undefined ? (
      <FootnoteMark footnote={cell.footnote} footnotes={footnotes} />
    ) : null}
  </>
)

// A second line in parts, such as "interim · mrt 2025 – nu", gets the dots of a `DotLine`.
const Secondary = ({ text }: { text: ReactNode }) =>
  typeof text === 'string' && text.includes(' · ') ? (
    <DotLine parts={text.split(' · ').map(wholeSeasons)} spoken="," />
  ) : (
    wholeSeasons(text)
  )

/** The second line of a row header with its mark, which never stands on a line without it. */
export const Marked = ({ children, mark }: { children: ReactNode; mark: ReactNode }) =>
  mark === undefined ? (
    children
  ) : (
    <span className="hf-data-table-marked">
      {mark}
      {children}
    </span>
  )

/**
 * The text of the columns that fold, in one line under the row header, which is only there
 * where the columns are gone.
 */
const Folded = ({ cells }: { cells: readonly ReactNode[] }) =>
  cells.length === 0 ? null : (
    <span className="hf-meta hf-data-table-secondary hf-data-table-folded">
      <DotLine parts={cells} />
    </span>
  )

/** The header of the column with the places: `#`, which a screen reader says as `plaats`. */
export const PlaceHeader = () => (
  <th className="hf-numeric" scope="col">
    <abbr title="Plaats">
      <span aria-hidden="true">#</span>
      <span className="hf-visually-hidden">plaats</span>
    </abbr>
  </th>
)

/** The header of the row numbers: `#`, which a screen reader says as `nummer`. */
export const RowNumberHeader = () => (
  <th className="hf-numeric" scope="col">
    <abbr title="Nummer">
      <span aria-hidden="true">#</span>
      <span className="hf-visually-hidden">nummer</span>
    </abbr>
  </th>
)

/** The classes of a column that the table shows one group at a time: hidden when not chosen. */
export const groupColumnClass = (hidden: readonly boolean[] | undefined, index: number) =>
  hidden?.[index] === true ? 'hf-group-hidden' : undefined

/** The rows of the table: a row header, a link when the row has an `href`, and its cells. */
/** The content of a row header: its `display`, or the header, in a few letters where short. */
const rowHeaderContent = ({ abbreviation, display, header }: DataTableRow) =>
  display ??
  (abbreviation === undefined ? (
    header
  ) : (
    <span className="hf-data-table-whole">
      <span className="hf-data-table-row-long">{header}</span>
      <span aria-hidden="true" className="hf-data-table-row-short">
        {abbreviation}
      </span>
    </span>
  ))

export const TableRows = ({
  columns,
  footnotes,
  hiddenColumns,
  keyColumn,
  markShared = true,
  rowNumbers = false,
  rows,
  withPosition = true,
}: {
  columns: readonly DataTableColumn[]
  /** The footnotes of the table (see `footnotesOf`). */
  footnotes: readonly string[]
  /** For each column whether the group that is shown leaves it out (see `groupColumnClass`). */
  hiddenColumns?: readonly boolean[] | undefined
  /** The index of the column that is the key figure, in the heaviest weight. -1 is none. */
  keyColumn: number
  /** Whether a row that shares its place shows ⋮: not while the table is sorted. */
  markShared?: boolean
  /** Whether each row starts with its number on the screen, from 1. */
  rowNumbers?: boolean
  rows: readonly DataTableRow[]
  /** Whether a row shows its `position`. */
  withPosition?: boolean
}) => {
  // A gap row, or a row without a place, ends the places before it: the row after it starts
  // with a number, whatever place it has.
  const hasPositions = rows.some((row) => row.position !== undefined)
  const sharedRows = sharedPlaces(rows.map((row, index) => (row.gap === true ? -index : (row.position ?? -index))))
  // The number of a row is its place on the screen, so a row after a gap goes on counting.
  const numbers = rows.reduce<number[]>(
    (all, row, index) => [...all, (all[index - 1] ?? 0) + (row.gap === true ? 0 : 1)],
    [],
  )

  return (
    <tbody>
      {rows.map((row, rowIndex) =>
        row.gap === true ? (
          <tr className="hf-data-table-gap" key={`gap-${rowIndex}`}>
            {rowNumbers ? <td /> : null}
            {withPosition && hasPositions ? <td /> : null}
            <th scope="row">
              {row.display === undefined ? (
                <>
                  <span aria-hidden="true">⋮</span>
                  <span className="hf-visually-hidden">{row.header}</span>
                </>
              ) : (
                wholeSeasons(row.display)
              )}
            </th>
            {columns.slice(1).map((column) => (
              // An empty cell of a column behind the button goes with it: one that stays would
              // add the room of a column to the table that the button was meant to narrow.
              <td
                className={classNames(
                  column.fold === true && 'hf-data-table-fold-column',
                  moreColumnClass(column.more),
                )}
                key={column.name}
              />
            ))}
          </tr>
        ) : (
          <tr
            className={
              row.total === true
                ? 'hf-data-table-total'
                : row.highlight === true
                  ? 'hf-data-table-highlight'
                  : undefined
            }
            key={row.header}
          >
            {rowNumbers ? (
              <td className="hf-numeric hf-rank hf-data-table-row-number">{formatNumber(numbers[rowIndex] ?? 0)}</td>
            ) : null}
            {!withPosition || row.position === undefined ? null : (
              <PlaceCell position={row.position} shared={markShared && sharedRows[rowIndex] === true} />
            )}
            <th scope="row">
              {row.href === undefined ? (
                wholeSeasons(rowHeaderContent(row))
              ) : (
                <Link href={row.href}>
                  {row.linkPrefix === undefined ? null : <span className="hf-visually-hidden">{row.linkPrefix} </span>}
                  {wholeSeasons(rowHeaderContent(row))}
                </Link>
              )}
              {row.footnote === undefined ? null : <FootnoteMark footnote={row.footnote} footnotes={footnotes} />}
              {row.aside === undefined ? null : (
                <>
                  {' '}
                  <span className="hf-meta hf-data-table-aside">{wholeSeasons(row.aside)}</span>
                </>
              )}
              {row.note === undefined ? null : <span className="hf-visually-hidden">{`, ${row.note}`}</span>}
              {row.secondary === undefined ? null : (
                <span className="hf-meta hf-data-table-secondary">
                  <Marked mark={row.secondaryMark}>
                    <Secondary text={row.secondary} />
                  </Marked>
                </span>
              )}
              <Folded
                cells={row.cells.flatMap((cell, index) =>
                  columns[index + 1]?.fold === true ? [<CellText cell={cell} footnotes={footnotes} />] : [],
                )}
              />
            </th>
            {row.cells.map((cell, index) => (
              <td
                className={classNames(
                  numberColumnClass(columns[index + 1], index + 1),
                  groupColumnClass(hiddenColumns, index + 1),
                  index + 1 === keyColumn && 'hf-key',
                  isMissing(cell) && 'hf-data-table-missing',
                  typeof cell === 'object' && cell.breaks === true && 'hf-cell-breaks',
                  typeof cell === 'object' && cell.wraps === true && 'hf-cell-wraps',
                )}
                key={columns[index + 1]?.name ?? index}
              >
                <CellText cell={cell} footnotes={footnotes} />
              </td>
            ))}
          </tr>
        ),
      )}
    </tbody>
  )
}

/** The mark of the footnote of a cell of a table with text, if it has one. */
const footnoteOfText = (cell: unknown, footnotes: readonly string[]) =>
  isValueCell(cell) && cell.footnote !== undefined ? (
    <FootnoteMark footnote={cell.footnote} footnotes={footnotes} />
  ) : null

/** The bar of a cell of a table with text that gives its `share`. */
const barOfText = (cell: unknown) => (isValueCell(cell) && cell.share !== undefined ? <Bar share={cell.share} /> : null)

/** What a cell of a table with text shows: its `content` when it has a sort value. */
const textOfNode = (cell: unknown): ReactNode => {
  if (isValueCell(cell)) {
    return textOfNode(cell.content)
  }

  return typeof cell === 'number' ? formatNumber(cell) : wholeSeasons(cell as ReactNode)
}

/**
 * The classes of a column of numbers: `numeric`, or with bars, which `'wide'` shows only where
 * there is room.
 */
const numberClass = (column: DataTableTextColumn | undefined) =>
  classNames(
    (column?.numeric === true || Boolean(column?.bar)) && 'hf-numeric',
    column?.bar === 'wide' && 'hf-data-table-bar-wide',
  )

/** The classes of the header and the cells of a column of a table with text. */
export const textColumnClass = (column: DataTableTextColumn) =>
  classNames(
    column.fold === true && 'hf-data-table-fold-column',
    numberClass(column),
    column.mark === true && 'hf-data-table-mark-column',
    moreColumnClass(column.more),
    column.quiet === true && 'hf-data-table-quiet-head',
  )

/**
 * The text of a header of a table with text: the whole name, an abbreviation that shows the
 * whole name where the table has room, or an icon that shows the name beside it where the
 * table has room. In a button (`named`) the abbreviation is not hidden from a screen reader,
 * so the name is what the eye reads (WCAG 2.5.3): whichever of the two is shown, the other is
 * not displayed. The icon is always shown, and hidden from assistive technology.
 */
export const TextColumnText = ({ column, named = false }: { column: DataTableTextColumn; named?: boolean }) =>
  column.icon !== undefined ? (
    <span title={column.name.charAt(0).toUpperCase() + column.name.slice(1)}>
      <MatchIcon name={column.icon} /> <span className="hf-data-table-long">{column.name}</span>
    </span>
  ) : column.abbreviation === undefined ? (
    column.name
  ) : (
    <abbr title={column.name}>
      <span aria-hidden={named ? undefined : 'true'} className="hf-data-table-short">
        {column.abbreviation}
      </span>
      <span className="hf-data-table-long">{column.name}</span>
    </abbr>
  )

/** Whether the headers of a table with text need a container for the room of the table. */
export const needsFoldContainer = (columns: readonly DataTableTextColumn[]) =>
  columns.some((column) => column.fold === true || column.abbreviation !== undefined || column.icon !== undefined)

/**
 * For each column whether the table can sort on it: the column does not opt out, a header that
 * is hidden or shown differently only sorts when it says so, and every cell has a value to sort
 * on (see `sortValueOf`). The first column holds the row headers.
 */
export const sortableColumnsOf = (
  columns: readonly (DataTableColumn | DataTableTextColumn)[],
  rows: readonly { cells: readonly unknown[]; header: string; sortHeader?: string }[],
) =>
  columns.map((column, index) => {
    const numbers = column as DataTableColumn
    const quiet = numbers.hidden === true || numbers.shown !== undefined

    return (column.sortable === true || (column.sortable !== false && !quiet)) && isSortableColumn(rows, index)
  })

/**
 * The rows of a table with text: the cells start at the start and can hold any content, and the
 * row header can have a second line of secondary text under it. The cells of a column that
 * folds are repeated in a line under the row header, which is only there where the column is
 * gone.
 */
export const TextTableRows = ({
  columns,
  footnotes,
  rows,
}: {
  columns: readonly DataTableTextColumn[]
  /** The footnotes of the table (see `textFootnotesOf`). */
  footnotes: readonly string[]
  rows: readonly DataTableTextRow[]
}) => {
  const keyColumn = keyColumnOf(columns)

  return (
    <tbody>
      {rows.map((row, rowIndex) => {
        const folded = row.cells.filter((_cell, index) => columns[index + 1]?.fold === true)

        if (row.gap === true) {
          return (
            <tr className="hf-data-table-gap" key={`gap-${rowIndex}`}>
              <th scope="row">
                <span aria-hidden="true">⋮</span>
                <span className="hf-visually-hidden">{row.header}</span>
              </th>
              {columns.slice(1).map((column) => (
                // An empty cell goes where its column goes: folded, or behind the button.
                <td
                  className={classNames(
                    column.fold === true && 'hf-data-table-fold-column',
                    moreColumnClass(column.more),
                  )}
                  key={column.name}
                />
              ))}
            </tr>
          )
        }

        return (
          <tr className={row.total === true ? 'hf-data-table-total' : undefined} key={row.id ?? row.header}>
            <th className={columns[0]?.quiet === true ? 'hf-data-table-quiet' : undefined} scope="row">
              {row.display !== undefined ? (
                row.display
              ) : row.href === undefined ? (
                wholeSeasons(row.header)
              ) : (
                <Link href={row.href}>
                  {row.linkPrefix === undefined ? null : <span className="hf-visually-hidden">{row.linkPrefix} </span>}
                  {wholeSeasons(row.header)}
                </Link>
              )}
              {row.secondary === undefined ? null : (
                <span className="hf-meta hf-data-table-secondary">
                  <Secondary text={row.secondary} />
                </span>
              )}
              <Folded
                cells={folded.map((cell) => (
                  <>
                    {isValueCell(cell) && cell.folded !== undefined ? textOfNode(cell.folded) : textOfNode(cell)}
                    {footnoteOfText(cell, footnotes)}
                  </>
                ))}
              />
            </th>
            {row.cells.map((cell, index) => (
              // The cells have no names, so the position is the only key; rows do not reorder.
              <td
                className={classNames(
                  columns[index + 1]?.fold === true && 'hf-data-table-fold-column',
                  numberClass(columns[index + 1]),
                  index + 1 === keyColumn && 'hf-key',
                  columns[index + 1]?.mark === true && 'hf-data-table-mark-column',
                  moreColumnClass(columns[index + 1]?.more),
                )}
                key={index}
              >
                {textOfNode(cell)}
                {footnoteOfText(cell, footnotes)}
                {barOfText(cell)}
              </td>
            ))}
          </tr>
        )
      })}
    </tbody>
  )
}

/**
 * The block round a table that is the container of its width (see base/table.css). A table with
 * folding columns or short headers has the container for that too, so it is one block. With
 * `label`, the caption of the table, the block scrolls sideways when the table does not fit
 * (see `TableScroll`). The tables of a DataTable.Group with `rowLength` have none: they are
 * made to fit.
 */
export const TableContainer = ({
  children,
  fold = false,
  label,
}: {
  children: ReactNode
  fold?: boolean
  label?: string | undefined
}) => {
  const className = fold ? 'hf-data-table-fold' : 'hf-table-container'

  return label === undefined ? (
    <div className={className}>{children}</div>
  ) : (
    <TableScroll className={className} label={label}>
      {children}
    </TableScroll>
  )
}
