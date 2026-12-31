import {
  Children,
  cloneElement,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  isValidElement,
  type ReactNode,
  useId,
} from 'react'

import type {
  DataTableColumn,
  DataTableColumnGroup,
  DataTableDefaultSort,
  DataTableRow,
  DataTableSortFields,
  DataTableTextColumn,
  DataTableTextRow,
} from './dataTableTypes'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import {
  columnOf,
  ColumnText,
  footnoteSign,
  footnotesOf,
  keyColumnOf,
  needsFoldContainer,
  numberColumnClass,
  PlaceHeader,
  RowNumberHeader,
  sortableColumnsOf,
  TableContainer,
  TableRows,
  textColumnClass,
  TextColumnText,
  textFootnotesOf,
  TextTableRows,
} from './dataTableParts'
import { MoreColumns } from './MoreColumns'
import { SortableDataTable } from './SortableDataTable'
import { StackedRows, stackWidth } from './stackedRows'

export type {
  DataTableCell,
  DataTableColumn,
  DataTableColumnGroup,
  DataTableDefaultSort,
  DataTableRow,
  DataTableSortFields,
  DataTableSortValue,
  DataTableTextColumn,
  DataTableTextRow,
  DataTableTextValueCell,
} from './dataTableTypes'

export type DataTableProps =
  | (DataTableBaseProps & {
      /**
       * `text` is a table with text in it, such as a list of matches: the columns start at the
       * start, except a column with `numeric` or `bar`, which is aligned to the end. A row
       * header can have a second line, and a cell can hold any content.
       */
      appearance: 'text'
      /**
       * The column headers, in order, as plain text. The first holds the row headers. A column
       * given as `{ fold: true, name }` folds under the name of the row where the table is too
       * narrow for it, such as the date of a match on a phone.
       */
      columns: readonly (DataTableTextColumn | string)[]
      /** Only a table of numbers has a starting order, groups of columns and row numbers. */
      defaultSort?: never
      groups?: never
      /** Only a table of numbers says its other rows in words. */
      others?: never
      rowNumbers?: never
      /** The rows of the table, from the first down. */
      rows: readonly DataTableTextRow[]
      sortFields?: never
      /** Only a table of numbers has a form for a narrow place. */
      stack?: undefined
      /** Only a table of numbers has columns that stay. */
      stickyColumns?: never
    })
  | (DataTableBaseProps & {
      /** `numbers` is the table of numbers, which is the default. */
      appearance?: 'numbers'
      /**
       * The column headers, in order. The first column holds the row headers (a day, a path),
       * and the others hold numbers, aligned to the end. A column with `fold`, such as the
       * years of a referee, holds text, which starts at the start. Keep a header short: it
       * only wraps at a space, so a long word makes the table wider than a phone. A table with
       * many columns, which does not fit a phone with whole words, gives a column from
       * `tableColumns`: the header shows its icon, and the page explains it in a legend under
       * the table (`tableLegend`). A column that is not in `tableColumns` can give an
       * `abbreviation`. A column given as `{ name, sortable: false }` has no sorting, such as
       * one with only a link.
       */
      columns: readonly (DataTableColumn | string)[]
      /**
       * The order a sortable table starts in: the column (its `name`) and the direction. The
       * server draws the rows in that order, with the arrow and `aria-sort` on the header and
       * the column as the key figure, so it works without JavaScript. The third click on any
       * header gives that order back, not an unsorted table, and the first click on another
       * header sorts on that one as ever. Equal values stand in the order of the row headers.
       * A table with fewer than two rows has nothing to put in order and ignores it.
       */
      defaultSort?: DataTableDefaultSort
      /**
       * Divides the columns into groups, for a table with so many columns that a phone shows
       * only a few at a time. Where the block of the table is too narrow for all its columns,
       * a row of buttons named `Kolommen` shows above it, a button for each group, and the
       * chosen group shows its columns, so the row numbers and the first column stay. The
       * table opens on the group with the column it is sorted on, and a line above it says
       * what it is sorted on when that column is in another group. The legend under the table
       * then holds only the columns of the chosen group, and only those that have an `icon`,
       * and the text of `legend` shows where all columns do. The choice is not kept. The room
       * is that of the block, not of the screen (see data-table.css). Without JavaScript there
       * is no row of buttons and every column is there, and so on paper. A column that is in no
       * group always shows. The table must sort.
       * A table with fewer than two rows ignores the groups and is a plain table with a legend
       * under it.
       */
      groups?: readonly DataTableColumnGroup[]
      /**
       * The rows the table leaves out, in words, such as `en 8 andere uitslagen, elk 1×`: a
       * last row of quiet text over the whole width. Only a table with `sortable={false}` has
       * it, because the line is not a row to sort.
       */
      others?: string | undefined
      /**
       * Starts every row with its number on the screen, from 1: the header is `#`, which a
       * screen reader says as `nummer`, and it has no item in the legend. The number stays with
       * the row on the screen, so the row at the top is always 1, whatever the table is sorted
       * on, and rows with equal values have a number each. It is not a place in a ranking, so
       * it cannot go with a `position` or `sortablePlaces`, and the table throws when it does.
       */
      rowNumbers?: boolean
      /** The rows of the table, from the first down. */
      rows: readonly DataTableRow[]
      /**
       * Lets a table with places sort. Every row keeps the `position` it was given, so the `#`
       * says where it stands in the ranking and not in the order on the screen. A shared place
       * then shows its number in every row while the table is sorted, because the ⋮ means "as
       * the row above". The `#` itself does not sort. Without it a table with a `position`
       * cannot sort.
       */
      sortablePlaces?: boolean
      /**
       * Lets a form, such as a `SeasonPicker`, take the order of a sortable table along: for
       * the column and direction the table is sorted on, the hidden fields that the form with
       * the id `form` then sends too. The server sends the fields of `defaultSort`, so it works
       * without JavaScript. A column or direction that is not given sends nothing.
       */
      sortFields?: DataTableSortFields
      /**
       * Gives every row a form of its own where the table does not fit its place, such as in a
       * narrow card: the row header over the whole width, and under it the `words` of the row,
       * so no column headers are needed and nothing scrolls sideways. The place decides, not
       * the screen. The component estimates the width the table needs from its longest words,
       * and shows the table only where the place is at least that wide. A screen reader gets
       * only the form that is shown. It is for a table that does not sort, with `words` in
       * every row and without places, row numbers, footnotes, links, highlights, notes,
       * asides, gap rows or `others`, and it throws otherwise.
       * A name in the list has no weight of its own: give the row a `display`, such as a
       * `PlayerName`, or the name stands in the weight of the other text.
       */
      stack?: boolean | undefined
      /**
       * Keeps the columns before the figures in view while the figures scroll sideways: the `#`
       * of the places, if the table has them, and the row header. For a ranking that needs all
       * its columns, where a figure means nothing without its name. Where too little room is
       * left for figures beside them, such as with large text on a phone, nothing stays and the
       * whole table scrolls.
       */
      stickyColumns?: boolean
    })

/** What a table of numbers and a table with text have in common. */
type DataTableBaseProps = Omit<ComponentPropsWithoutRef<'table'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table and says what it holds, such as
   * `Bezoekers per dag, de laatste 30 dagen`. Only a screen reader gets it: the caption is not
   * shown, so put a heading above the table that says the same to bezienden.
   */
  caption: string
  /** A data table has no children: everything it shows comes from the props below. */
  children?: never
  /**
   * Says that the row headers are only context, such as a season, a date, a round or a match:
   * they stand in the weight of the other cells, so the key figure stands out. They are still
   * row headers. Leave it out where the row header is a name, such as of a player or a club.
   */
  contextRowHeaders?: boolean
  /**
   * The legend under the table, such as `tableLegend(columns)` and the sentences that go with
   * it. It has the style of the legend under the other tables, and a screen reader hears it
   * as the description of the table.
   */
  legend?: ReactNode
  /**
   * Whether the visitor can sort the table on its columns, which is the default for a list of
   * things that can be compared. Give `false`, with the reason in a comment, for a table that
   * is in its order for a reason: a ranking, a short series in its own order, one half of a
   * list in two tables. A table with a `position` (unless it has `sortablePlaces`), a `total`
   * row or a `gap` row, and a table in a `DataTable.Group`, cannot sort and throws when it is
   * not `false`.
   */
  sortable?: boolean
}

/**
 * A table of numbers: a real `table` with a caption that is not shown, column headers and row
 * headers with `scope`, and the numbers aligned to the end with tabular figures. It is a list
 * of things that each have a few numbers, such as the days of a month, not a table with merged
 * cells or cells with more than text. A row can have a link in its header (`href`). A long row
 * header, such as a path, wraps instead of making the table wider than the space. A name
 * breaks only between words or at a hyphen, and the table scrolls when it does not fit. A name
 * is a row header with a link or with the name of a player or a country, and every row header
 * of a table in `DataTable.More` with all its columns.
 * A season such as `2025/26` never breaks: the table keeps it whole wherever it is text (see
 * `wholeSeasons`). base/table.css gives it its look.
 *
 * A row can have a `position`, its place in a ranking: the table then has a column `#` before
 * the row headers. That is for a table in the order of the ranking, so not a sortable one,
 * unless it has `sortablePlaces`: then the places travel with their rows.
 *
 * A row or a cell can have a `footnote`, an explanation of that one row or value: an asterisk
 * in the table and the text in a line of its own under the legend, in the same style.
 *
 * A column can be the `key` figure, in the heaviest weight: the figure the table is ordered by
 * or the answer it gives. Bold means nothing else in a table, and there is at most one.
 *
 * A table lets the visitor sort on a column, which needs JavaScript: the server sends the whole
 * table in the order of `rows`, with plain headers, and in the browser the headers of the
 * columns that can sort become buttons (see SortableDataTable). A click sorts, a second click
 * turns round and a third gives the order of `rows` back. A table that cannot sort, or has
 * `sortable={false}`, is the same plain table as ever.
 *
 * A table that is wider than its room scrolls sideways in its own block (`TableScroll`), which
 * takes the focus only while there is something to scroll. Where a table does not fit, it hides
 * columns behind `DataTable.More` first and never gets tighter. A ranking that needs all its
 * columns keeps its places and names in view while the figures scroll (`stickyColumns`).
 * That is the screen: on paper nothing scrolls or stays, and a table that is too wide for the
 * sheet is smaller (see `TableScroll`).
 */
export const DataTable = (props: DataTableProps) => {
  if (props.appearance === 'text' || props.stack !== true) {
    // Only this component stacks: `stack` is not an attribute of the table.
    return <DataTableWithLegend {...props} stack={undefined} />
  }

  const { caption, columns, others, rowNumbers, rows, sortable = true } = props
  const fails = rows.some(
    (row) =>
      row.words === undefined ||
      row.position !== undefined ||
      row.footnote !== undefined ||
      row.href !== undefined ||
      row.gap === true ||
      // The list has no place for these either, and would leave them out without a word.
      row.highlight === true ||
      row.note !== undefined ||
      row.aside !== undefined ||
      row.cells.some((cell) => typeof cell === 'object' && cell.footnote !== undefined),
  )

  if (sortable || rowNumbers === true || others !== undefined || fails) {
    throw new Error(
      `A table with stack cannot sort and needs words in every row, without places, links, highlights or notes: ${caption}`,
    )
  }

  const width = stackWidth(columns.map(columnOf), rows)

  return (
    <div className={classNames('hf-data-table-stack', width !== undefined && `hf-data-table-stack-${width}`)}>
      <div className="hf-data-table-stack-table hf-flow">
        <DataTableWithLegend {...props} stack={undefined} />
      </div>
      <StackedRows caption={caption} rows={rows} />
    </div>
  )
}

const DataTableWithLegend = ({ legend, ...props }: DataTableProps) => {
  const legendId = useId()
  const footnotes = props.appearance === 'text' ? textFootnotesOf(props.rows) : footnotesOf(props.rows)

  if (legend === undefined && footnotes.length === 0) {
    return <DataTableWithoutLegend {...props} />
  }

  const footnoteNodes = footnotes.map((footnote, index) => (
    <span className="hf-table-footnote" key={footnote}>
      <span aria-hidden="true">{footnoteSign(index)}</span> {footnote}
    </span>
  ))

  // A table with groups holds its legend itself, because the legend follows the chosen group.
  // A table with fewer than two rows does not sort, so it has no groups to follow and takes the
  // plain legend under it.
  if (props.appearance !== 'text' && props.groups !== undefined && props.rows.length > 1) {
    return (
      <DataTableWithoutLegend
        {...props}
        aria-describedby={legendId}
        legendParts={{ footnotes: footnoteNodes, id: legendId, text: legend }}
      />
    )
  }

  return (
    <>
      <DataTableWithoutLegend {...props} aria-describedby={legendId} />
      <p className="hf-meta hf-bar-legend" id={legendId}>
        {legend}
        {footnoteNodes}
      </p>
    </>
  )
}

/** Stands in for the rows a table with none has, to see which columns would sort. */
const blankRow = { cells: [] as unknown[], header: '' }

const DataTableWithoutLegend = ({
  appearance = 'numbers',
  caption,
  className: givenClassName,
  columns,
  contextRowHeaders = false,
  defaultSort,
  groups,
  legendParts,
  others,
  rowNumbers = false,
  rows,
  scrolls = true,
  sortable = true,
  sortablePlaces = false,
  sortFields,
  stickyColumns = false,
  style,
  ...props
}: DataTableProps & {
  legendParts?: { footnotes: ReactNode; id: string; text: ReactNode }
  scrolls?: boolean
  sortablePlaces?: boolean
}) => {
  const label = scrolls ? caption : undefined
  const className = classNames(contextRowHeaders && 'hf-data-table-context', givenClassName)

  if (sortable) {
    const clash = (rows as readonly DataTableRow[]).some(
      (row) => (row.position !== undefined && !sortablePlaces) || row.total === true || row.gap === true,
    )

    if (clash) {
      throw new Error(
        `A table with a position, a total row or a gap row cannot sort, so give it sortable={false}: ${caption}`,
      )
    }
  }

  if (rowNumbers && (sortablePlaces || (rows as readonly DataTableRow[]).some((row) => row.position !== undefined))) {
    throw new Error(`A table with rowNumbers cannot have a position or sortablePlaces: ${caption}`)
  }

  if ((defaultSort !== undefined || groups !== undefined) && !sortable) {
    throw new Error(`A table with a defaultSort or groups must sort, so it cannot have sortable={false}: ${caption}`)
  }

  if (others !== undefined && sortable) {
    throw new Error(`A table with others cannot sort, so give it sortable={false}: ${caption}`)
  }

  // The union of the props is lost by taking them apart, so the two kinds are told apart here.
  if (appearance === 'text') {
    const textColumns = (columns as readonly (DataTableTextColumn | string)[]).map((column) =>
      typeof column === 'string' ? { name: column } : column,
    )
    const textRows = rows as readonly DataTableTextRow[]
    const sortableColumns = sortable ? sortableColumnsOf(textColumns, textRows) : []

    if (sortableColumns.includes(true)) {
      return (
        <SortableDataTable
          {...props}
          appearance="text"
          caption={caption}
          className={className}
          columns={textColumns}
          label={label}
          rows={textRows}
          sortableColumns={sortableColumns}
          style={style}
        />
      )
    }

    const table = (
      <table {...props} className={classNames('hf-data-table', 'hf-data-table-text', className)} style={style}>
        <caption className="hf-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {textColumns.map((column) => (
              <th className={textColumnClass(column)} key={column.name} scope="col">
                <TextColumnText column={column} />
              </th>
            ))}
          </tr>
        </thead>
        <TextTableRows columns={textColumns} footnotes={textFootnotesOf(textRows)} rows={textRows} />
      </table>
    )

    // The room of the table itself decides when a column folds, or a header is short, so it
    // needs a container.
    return (
      <TableContainer fold={needsFoldContainer(textColumns)} label={label}>
        {table}
      </TableContainer>
    )
  }

  const all = (columns as readonly (DataTableColumn | string)[]).map(columnOf)
  const numberRows = rows as readonly DataTableRow[]

  const keyColumn = keyColumnOf(all)

  const sortableColumns = sortable ? sortableColumnsOf(all, numberRows) : []
  const names = all.map((column) => column.name)
  const defaultColumn = defaultSort === undefined ? -1 : names.indexOf(defaultSort.column)
  // A table with fewer than two rows has nothing to put in order and ignores `defaultSort` and
  // `groups`. A column that would not sort with enough rows is still a mistake in the page.
  const sortsWithRows =
    numberRows.length < 2 && sortable
      ? sortableColumnsOf(all, numberRows.length === 1 ? [numberRows[0]!, numberRows[0]!] : [blankRow, blankRow])
      : sortableColumns

  if (defaultSort !== undefined && sortsWithRows[defaultColumn] !== true) {
    throw new Error(`The defaultSort of a table must name a column that sorts, not ${defaultSort.column}: ${caption}`)
  }

  const columnGroups = groups?.map((group) => ({
    columns: group.columns.map((name) => {
      const index = names.indexOf(name)

      if (index < 1) {
        throw new Error(`A group of columns of a table must name a column after the first, not ${name}: ${caption}`)
      }

      return index
    }),
    name: group.name,
  }))

  // The headers key a chart: the table keeps them whole and scrolls where it must.
  const keyed = all.some((column) => column.marker !== undefined)
  const places = numberRows.flatMap((row) => (row.position === undefined ? [] : [row.position]))
  const tableClassName = classNames(
    keyed && 'hf-data-table-keyed',
    stickyColumns && 'hf-data-table-sticky',
    stickyColumns && places.length > 0 && 'hf-data-table-sticky-place',
    className,
  )
  // The stylesheet can't count the digits of the last place, and the name stands beside it.
  const tableStyle =
    stickyColumns && places.length > 0
      ? ({ '--hf-data-table-place-digits': formatNumber(Math.max(...places)).length, ...style } as CSSProperties)
      : style

  if (sortableColumns.includes(true)) {
    return (
      <SortableDataTable
        {...props}
        appearance="numbers"
        caption={caption}
        className={tableClassName}
        columns={all}
        defaultSorting={
          defaultSort === undefined ? undefined : { column: defaultColumn, direction: defaultSort.direction }
        }
        groups={columnGroups}
        label={label}
        legendParts={legendParts}
        places={places.length > 0}
        rowNumbers={rowNumbers}
        rows={numberRows}
        sortableColumns={sortableColumns}
        sortFields={sortFields}
        style={tableStyle}
      />
    )
  }

  return (
    <TableContainer label={label}>
      <table {...props} className={classNames('hf-data-table', tableClassName)} style={tableStyle}>
        <caption className="hf-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {rowNumbers && <RowNumberHeader />}
            {places.length > 0 && <PlaceHeader />}
            {all.map((column, index) => (
              <th className={numberColumnClass(column, index)} key={column.name} scope="col">
                {column.hidden === true ? (
                  <span className="hf-visually-hidden">
                    <ColumnText column={column} />
                  </span>
                ) : index === 0 && all[1]?.hidden === true ? (
                  // Its own element, so a group of fitted tables lets it run over the next
                  // column, which has no header to see (#2747).
                  <span className="hf-data-table-heading">
                    <ColumnText column={column} />
                  </span>
                ) : (
                  <ColumnText column={column} />
                )}
              </th>
            ))}
          </tr>
        </thead>
        <TableRows
          columns={all}
          footnotes={footnotesOf(numberRows)}
          keyColumn={keyColumn}
          rowNumbers={rowNumbers}
          rows={numberRows}
        />
        {others === undefined ? null : (
          <tbody>
            <tr className="hf-data-table-others">
              <td colSpan={all.length + (rowNumbers ? 1 : 0) + (places.length > 0 ? 1 : 0)}>{others}</td>
            </tr>
          </tbody>
        )}
      </table>
    </TableContainer>
  )
}

/**
 * Tables next to each other where there is room, and under each other where there is not, such
 * as the wins, the draws and the losses of a season. Its tables do not sort. Each table is as
 * wide as its content needs, and the cells have the same space round them as in a table of its
 * own. It only works round DataTable elements, so it is
 * written as DataTable.Group. Give `rowLength` to tables of a label and a count, such as the
 * scores, for at most three next to each other, so a label never breaks.
 */
const Group = ({
  children,
  className,
  pair = false,
  roomy = false,
  rowLength,
  style,
  ...props
}: ComponentPropsWithoutRef<'div'> & {
  /**
   * Two halves of one series, such as the goals per quarter of an hour: side by side where they
   * fit, with the same text and cells as other tables, and else one under the other, as on a
   * phone. A table that is still too wide, with large text, scrolls in
   * a block of its own. Not with `rowLength`.
   */
  pair?: boolean
  /**
   * Each table needs 8.5rem and not 7.75rem to stand beside another, such as two halves of a
   * season with the sign `#` and points. Not with `pair` or `rowLength`.
   */
  roomy?: boolean
  /**
   * For tables of a label and a count, such as the scores: the characters of the longest label
   * and of the longest count together. At most three tables then stand next to each other,
   * each a third of the group, and `DataTable.EmptyPlace` keeps the place of one that isn't
   * there. Fewer stand next to each other when a row on one line needs more; with two, the
   * first one is on the left and the others under each other beside it. A label never breaks
   * over two lines.
   */
  rowLength?: number
}) => {
  // Sorting each half of a list that is in two tables is wrong, so a table in a group says it
  // does not sort.
  Children.forEach(children, (child) => {
    if (isValidElement<{ sortable?: boolean }>(child) && child.type === DataTable && child.props.sortable !== false) {
      throw new Error('A DataTable in a DataTable.Group cannot sort, so give it sortable={false}')
    }
  })

  return (
    <div
      {...props}
      className={classNames(
        'hf-data-table-group',
        rowLength !== undefined && 'hf-data-table-group-fit',
        pair && 'hf-data-table-group-pair',
        roomy && 'hf-data-table-group-roomy',
        className,
      )}
      style={rowLength === undefined ? style : ({ '--hf-data-table-group-row': rowLength, ...style } as CSSProperties)}
    >
      {Children.map(children, (child) =>
        // The tables of a group with `rowLength` fit by design, so they don't scroll in a block
        // of their own. Other tables may not fit with large text, so they keep their block.
        rowLength !== undefined && isValidElement(child) && child.type === DataTable
          ? cloneElement(child, { scrolls: false } as object)
          : child,
      )}
    </div>
  )
}

/**
 * The place of a table that isn't there, in a `DataTable.Group` with `rowLength`, such as the
 * draws of a season without one: the other tables then keep their own place. It shows nothing.
 */
const EmptyPlace = () => <div />

// The name in React's developer tools and in the code examples in Storybook.
EmptyPlace.displayName = 'DataTable.EmptyPlace'

DataTable.EmptyPlace = EmptyPlace

// The name in React's developer tools and in the code examples in Storybook.
Group.displayName = 'DataTable.Group'

DataTable.Group = Group

DataTable.More = MoreColumns

/**
 * A short sign in a cell that is a link, such as `2` or `?` for what a match still misses: on a
 * light fill, and at least as large as a target must be (WCAG 2.5.8). The sign alone says
 * little, so `description` says the rest to a screen reader, after the sign: "2" with
 * "doelpunten zonder speler bij Ajax, 14 augustus" is the name of the link. Put it in a column
 * with `mark`.
 */
const Mark = ({
  children,
  className,
  description,
  ...props
}: ComponentPropsWithoutRef<'a'> & { children: string; description: string; href: string }) => (
  <a {...props} className={classNames('hf-data-table-mark', className)}>
    {children} <span className="hf-visually-hidden">{description}</span>
  </a>
)

Mark.displayName = 'DataTable.Mark'

DataTable.Mark = Mark
