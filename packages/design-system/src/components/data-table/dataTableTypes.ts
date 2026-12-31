import type { ReactNode } from 'react'

import type { MatchIconName } from '../match-icon/MatchIcon'
import type { MoreColumn } from '../table-columns'

/**
 * A cell: a number or text, or text with the value the column sorts on, such as `7–5` that
 * sorts as the goal difference `2`. Text that is empty sorts as an empty cell. With `breaks`,
 * a long score such as `2.131–1.964` may break after its dash in a `DataTable.More` with all
 * its columns and little room. A `footnote` explains the cell, such as `Eerste divisie` behind
 * a place: an asterisk stands after the text, and the footnote stands under the legend (see
 * `DataTableRow.footnote`). `spoken` is what a screen reader says in place of the text, for a
 * dash that stands for no value, such as `geen wedstrijd`.
 *
 * With `wraps`, words in a column of figures, such as `Nog niet gespeeld`, break between the
 * words where there is no room for them on one line.
 *
 * A cell that says `missing` is a datum that is not known or does not apply: it shows a quiet
 * dash (`–`), and a screen reader hears the word instead, such as `niet bekend` or `geen
 * keeper`. It sorts as an empty cell, so it stands last whichever way the column is sorted.
 * It is not the red sign of `DataTable.Mark`, which tells the editors that work is missing.
 */
export type DataTableCell =
  | number
  | string
  | {
      breaks?: boolean
      footnote?: string
      missing?: never
      sortValue: DataTableSortValue
      spoken?: string
      text: string
      wraps?: boolean
    }
  | { breaks?: never; footnote?: never; missing: string; spoken?: never; text?: never; wraps?: never }

export type DataTableColumn = {
  /**
   * What the header shows, a short text such as `Gem`. Without it the header shows
   * `name` itself, as it does for a column given as a string. A column of `tableColumns` has
   * an `icon` and no abbreviation.
   */
  abbreviation?: string
  /**
   * Says that the column sorts on a date, such as the day of a match: a screen reader hears
   * "van oud naar nieuw" or "van nieuw naar oud", and the first click puts the oldest on top.
   * Give each row the date to sort on, such as `2026-11-01`, as the `sortValue` of its cell,
   * or as its `sortHeader` for the first column. It changes nothing the eye sees.
   */
  date?: boolean
  /**
   * Lets the column fold where the table is narrow, such as the years of a referee on a phone:
   * its header and cells are gone then, and the text of its cells stands under the row header,
   * on one line in the order of the columns, in secondary text. Where the table has room, the
   * column is a column of text, which starts at the start and never wraps, so keep it short.
   * A folded column has no header, so the visitor can't sort on it there. It is not for the
   * first column, which holds the row headers.
   */
  fold?: boolean
  /**
   * Hides the header from the eye and keeps it for a screen reader, for a column whose cells
   * say what it is, such as `3×`. It does not work for a `sortable` column, which needs its
   * button.
   */
  hidden?: boolean
  /**
   * The icon the header shows instead of the words, from `tableColumns`. A screen reader hears
   * the whole `name`, and a sortable header's button is named by it.
   */
  icon?: MatchIconName
  /**
   * Makes this column the key figure of the table: its cells get the heaviest weight, for the
   * figure the table is ordered by or the answer it gives, such as the average in a ranking.
   * The header stays as it is. At most one column can be the key figure, so a table with two
   * throws an error. In a table that sorts, the column the visitor sorts on takes over.
   */
  key?: boolean
  /**
   * A decoration before the text of the header, such as the `BarChart.Swatch` that is the key
   * of the bars of the column. It must be hidden from a screen reader (`aria-hidden`), so the
   * `name` says what it means. It stands in front of the icon, the abbreviation or the words.
   * A table with a marker keeps its first column whole, so where it does not fit it scrolls in
   * its own block, and the key does not break into letters.
   */
  marker?: ReactNode
  /**
   * Puts this column behind the button of `MoreColumns` where the table is narrow, such as the
   * wins, draws and losses on a phone. Where the table has room, and without JavaScript, the
   * column is always there. It needs a `MoreColumns` round the table, which also holds the
   * button. A column of a table with text has it too (`DataTableTextColumn.more`).
   *
   * With `'narrow'` the column goes behind the button only where the block is narrower than a
   * phone with a wide margin, and with `'narrowest'` or `'tiny'` only where it is narrower
   * still: a table
   * that is too wide for a phone then loses a column at a time, and no more than it must (see
   * data-table.css for the widths).
   */
  more?: MoreColumn
  /** The whole word, as a screen reader says it, such as `gelijk`. It must be unique. */
  name: string
  /**
   * What the header shows when that is not the words a screen reader says, such as `Winst 12×`
   * for the name `Winst, 12 keer`. Unlike an `abbreviation` it is no abbreviation, so it gets
   * no `abbr`. It does not work for a `sortable` column, whose button is named by `name`.
   */
  shown?: string
  /**
   * Whether the visitor can sort the table on this column, which is the default. It only works
   * with JavaScript: without it the header is plain text and the table keeps the order of
   * `rows`. Give `false`, with the reason in a comment, for a column that has no order, such as
   * one with only a link. A column with a `hidden` header or a `shown` header does not sort
   * unless it says `sortable: true`.
   */
  sortable?: boolean
  /**
   * Makes the first click on the header sort from low to high, for a column in which the
   * lowest figure is the best, such as the minutes per goal. Without it a column of numbers
   * starts with the biggest. It only changes the first click.
   */
  startLow?: boolean
  /**
   * Makes a column of a table of numbers one of text that never folds, such as the years of a
   * referee where they have a column of their own at every width: it starts at the start and
   * never wraps, so keep it short. It is not for the first column.
   */
  text?: boolean
}

/**
 * A group of columns of a table with many, which a phone shows one at a time. `columns` are
 * the `name`s of the columns in it. The row numbers and the first column are in every group,
 * and so is a column that is in no group.
 */
export type DataTableColumnGroup = {
  columns: readonly string[]
  /** The text of the button, such as `Doelpunten`. */
  name: string
}

/**
 * The order a sortable table starts in, such as the minutes of a player, the most first: the
 * server draws it, with `aria-sort` and the arrow on that header, and a third click on any
 * header gives it back. `column` is the `name` of the column.
 */
export type DataTableDefaultSort = {
  column: string
  direction: 'ascending' | 'descending'
}

export type DataTableRow = {
  /**
   * The row header in a few letters, such as `ma` for `Maandag`, where the table has little
   * room. A screen reader hears the whole header. It takes the place of the header, so leave
   * `display` out. Only a table of numbers has it.
   */
  abbreviation?: string
  /**
   * Words after the row header on the same line, in secondary text, such as the shirt number
   * after a season (`nr. 35`). A screen reader reads them as part of the row header. Keep them
   * short: on a phone they wrap under the header. Use `secondary` for a line of its own.
   */
  aside?: ReactNode
  /**
   * The numbers of the row, one for each column after the first. A number is written the Dutch
   * way, with a point between the thousands. Text is shown as it is. A cell as `{ sortValue,
   * text }` shows `text` and sorts on `sortValue`.
   */
  cells: readonly DataTableCell[]
  /**
   * What the row header shows in place of `header`, such as a `PlayerName`, where the weight of
   * the words matters. `header` stays the plain text of the row and its key.
   */
  display?: ReactNode
  /**
   * An explanation of this row, such as what the play-offs are. The table shows an asterisk
   * after the row header and the text in a footnote under the legend. A screen reader hears the
   * text after the row header, and no asterisk. Rows and cells with the same text share one
   * footnote, and a second text gets two asterisks. A table that sorts keeps sorting on
   * `header`.
   */
  footnote?: string
  /**
   * Makes this row an interruption in the rows, such as the seasons a player was not with the
   * club between two spells: a vertical ellipsis (⋮) in the row header and empty cells. The
   * sign is hidden from a screen reader, which reads `header` instead, such as `niet bij sc
   * Heerenveen`. The header of such a row need not be unique. It is for a table that is not
   * sortable (`sortable={false}`, or it throws), and `cells` stay empty. A gap row with
   * `display` shows that text in place of the sign, for an interruption that says what it
   * hides, such as `9 clubs ertussen`.
   */
  gap?: boolean
  /** What the row is about, as plain text. It is the row header, so it must be unique. */
  header: string
  /**
   * Marks the row as one the table is about, such as the two clubs of a match in a stretch of
   * the league table: the strong fill and a bar on the start side that also shows in
   * forced colours. Colour is never the only sign, so give the row a `note` that says why it
   * stands out, such as `deze club`. Not for a total (use `total`).
   */
  highlight?: boolean
  /**
   * Makes the row header a link, to the page about what the row is about, such as the page of a
   * club in a list of clubs. The link says the same as the header, so it names where it goes.
   */
  href?: string
  /**
   * Words before the text of the link that only a screen reader gets, such as `Spelers van`
   * before a season, so the link says where it goes on its own. Only with `href`.
   */
  linkPrefix?: string
  /**
   * Words after the row header that only a screen reader gets, such as `winst` after `4–0`.
   * Colour or a shape is never the only way to know it.
   */
  note?: string
  /**
   * The place of the row in a ranking, from 1. Rows with the same place in a row share it: the
   * first shows the number and the rows after it a vertical ellipsis, which a screen reader
   * hears as "gedeeld 4" (see `PlaceCell`). A table in which a row has one gets a column
   * before the row headers, with the header `#` (`plaats` for a screen reader), and the rows
   * are in the order of the ranking, so give a place to every row or to none. It is for a
   * table that is not sortable (`sortable={false}`, or it throws): a sorted table keeps the
   * places it was given, which would no longer be the order.
   */
  position?: number
  /**
   * A second line under the row header in secondary text, such as the period of a coach, or
   * the match of a grade as a `ShortMatch` with its link. It stands outside the link of
   * `href`. A screen reader reads it as part of the row header.
   */
  secondary?: ReactNode
  /**
   * A small mark before the text of `secondary`, on the same line, such as the mark of an
   * Uitblinker (`Winner.Mark`). It is decoration: the text beside it says what it means.
   * Without `secondary` there is no line for it. Only a table of numbers has it, and a line
   * with a mark does not wrap, so keep the text to one short word.
   */
  secondaryMark?: ReactNode
  /**
   * What the row header sorts on, when that is not the header itself, such as `Basten, van` for
   * `van Basten`, so he stands under the B. The header is shown as it is.
   */
  sortHeader?: string
  /**
   * Makes this row the total of the table: bold, with a faint fill and a thin line above it,
   * for the last row, such as `Totaal` under the seasons.
   * A table has at most one, and it is not sortable (`sortable={false}`, or it throws): a
   * sorted table moves the row.
   */
  total?: boolean
  /**
   * Each figure of the row in words, such as `gemiddeld 6,8` and `5 cijfers`, for a table with
   * `stack`: they stand under the row header where the table does not fit.
   */
  words?: readonly string[]
}

/** What a form takes along of the order of a table (see `sortFields` of `DataTable`). */
export type DataTableSortFields = {
  /** For each column, by its `name`, the fields that each direction sends: names and values. */
  columns: Readonly<Record<string, Partial<Record<'ascending' | 'descending', Readonly<Record<string, string>>>>>>
  /** The id of the form. */
  form: string
}

/**
 * What a cell sorts on: a number, text, or `null` for a cell that counts as empty, such as `?`.
 * An empty cell stands last, whichever way the column is sorted.
 */
export type DataTableSortValue = null | number | string

/** A column of a table with text, given as an object when it can fold. */
export type DataTableTextColumn = {
  /**
   * A short header for a table with many columns, such as `Gem`: where the table is too narrow
   * for the whole words the header shows it, and where it has room the whole `name`. A screen
   * reader always hears the `name`. Explain it in a line above the table.
   */
  abbreviation?: string
  /**
   * Puts a `Bar` after each number of a column of numbers: the header and the cells are
   * aligned to the end, as with `numeric`, so the header stands over the number and the bar
   * together. The bar is in the content of the cell, or comes from its `share`. With `'wide'`
   * the bars are only there where the table is at least 26rem wide, the room that keeps the
   * names of a list on one line beside a bar. Under it the bars are gone and the numbers stay
   * at the end.
   */
  bar?: 'wide' | boolean
  /** Says that the column sorts on a date, as in a column of a table of numbers. */
  date?: boolean
  /**
   * Lets the column fold where the table has no room: its header and cells are gone then, and
   * the text of its cells stands under the name of the row, in secondary text, on one line in
   * the order of the columns. Where the table has room, the column is a column and the line is
   * gone. Without it, the column is always there.
   */
  fold?: boolean
  /**
   * The icon the header shows with the whole `name` where the table has room, and alone where
   * it has not, from `tableColumns`. A screen reader always hears the `name`.
   */
  icon?: MatchIconName
  /**
   * Makes this column the key figure of the table, as `DataTableColumn.key` does in a table of
   * numbers: its cells get the heaviest weight. At most one column can be the key figure.
   */
  key?: boolean
  /**
   * Makes the column one of short signs, each a `DataTable.Mark` or empty, such as the gaps in
   * the data of a match: the header and the cells are centred.
   */
  mark?: boolean
  /**
   * Puts this column behind the button of `MoreColumns` where the table is narrow, as in a
   * table of numbers (`DataTableColumn.more`), such as the last match of a season on a phone.
   * Unlike `fold`, its text is then not shown until the visitor presses the button. It needs a
   * `MoreColumns` round the table, and not the first column, which holds the row headers.
   */
  more?: MoreColumn
  /** The header of the column, as plain text. It must be unique. */
  name: string
  /**
   * Makes the column one of numbers, such as points, counts or an average: the header and the
   * cells are aligned to the end, with the digits under each other. Give it for every column
   * that holds numbers, also when they come as text. Not for a date, a season, a score such as
   * `2–1`, or text with a number in it, such as `Rugnummer 10`. A column with `bar` has it
   * already.
   */
  numeric?: boolean
  /**
   * Only for the first column: its row headers stand quiet, small, not bold and in secondary
   * text, such as the day of a match in a table that is about who did what in it. They are
   * still the row headers.
   */
  quiet?: boolean
  /**
   * Whether the visitor can sort the table on this column, which is the default. Give `false`,
   * with the reason in a comment, for a column that has no order, such as one with only a link.
   * A column of which a cell is more than text or a number, with no `sortValue`, does not sort.
   */
  sortable?: boolean
}

export type DataTableTextRow = {
  /**
   * The cells of the row, one for each column after the first. A cell is text, a number or any
   * other content, such as a link, but not interactive controls that need a label of their own.
   * A cell as `{ content, sortValue }` shows `content` and sorts on `sortValue`, and can have
   * a `footnote`. A column in which a cell is a link or a sign without a `sortValue` does not
   * sort.
   */
  cells: readonly (DataTableTextValueCell | ReactNode)[]
  /**
   * What the row header shows in place of `header`, such as a `ShortMatch`. `header` stays the
   * plain text of the row. It takes the place of `href`: put a link in it yourself.
   */
  display?: ReactNode
  /**
   * Makes this row an interruption in the rows, as in a row with numbers: a vertical ellipsis
   * (⋮) in the row header and empty cells, such as the seasons without European football
   * between two that had it. The sign is hidden from a screen reader, which reads `header`
   * instead. The header of such a row need not be unique. It is for a table that is not
   * sortable (`sortable={false}`, or it throws), and `cells` stay empty.
   */
  gap?: boolean
  /**
   * What the row is about, as plain text. It is the row header, so it must be unique, unless
   * the rows that share it have an `id`.
   */
  header: string
  /** Makes the row header a link, as in a row with numbers. The link repeats the header. */
  href?: string
  /**
   * What tells this row from another with the same `header`, such as two hattricks on one day.
   * It is not shown; without it the header does this.
   */
  id?: string
  /**
   * Hidden text before the header in the link, for a screen reader, when the header alone
   * doesn't say where the link goes: "Doelpunten van" makes "Doelpunten van 2024/25", and the
   * screen still shows "2024/25". Only with `href`.
   */
  linkPrefix?: string
  /** A second line under the row header, in secondary text, such as the date of a match. */
  secondary?: string
  /** What the row header sorts on, as in a row with numbers. */
  sortHeader?: string
  /** Makes this row the total of the table, as in a row with numbers. It cannot sort. */
  total?: boolean
}

/** A cell of a table with text that holds more than text, with the value to sort on. */
export type DataTableTextValueCell = {
  content: ReactNode
  /**
   * What the line under the row header shows in place of `content`, where the column folds
   * (`fold`): a short text that says what it is about without the header, such as `nr. 2` for a
   * shirt number. Without it the line shows `content`. A column that does not fold ignores it.
   */
  folded?: ReactNode
  /** An explanation of this cell, as in a table of numbers (see `DataTableRow.footnote`). */
  footnote?: string | undefined
  /**
   * The share of the largest number, from 0 to 100 (see `sharesOf`), for a `Bar` in a column
   * with `bar`. The bar comes after the content and its asterisk, so the asterisk stays right
   * behind the number and the bars of a column start in one line.
   */
  share?: number | undefined
  sortValue: DataTableSortValue
}
