import { type DataTableCell, type DataTableColumn, type DataTableRow, tableColumns } from '@fansite/design-system'

import type { SeasonPlayerRow } from './season-players'

import { scorersCard } from './matchShortcuts'
import {
  type SeasonFigure,
  type SeasonFigureColumn,
  type SeasonFigureRow,
  type SeasonFigureTable,
} from './player-season-figures'

/**
 * The table of the page Alle spelers, alle cijfers (#2309): the fifteen figures of #2308 as the
 * columns of a `DataTable`, their groups on a phone, the order the table starts in and the
 * sentences under it. The page only lays them out.
 */

type AllPlayersColumn = {
  column: (typeof tableColumns)[keyof typeof tableColumns]
  /** What the table adds to the column: the key figure, or the lowest figure first. */
  extra?: { key: true } | { startLow: true }
  figure: SeasonFigureColumn
  /** The sentence under the table when the whole column is missing. */
  missing?: string
  /** The part of `?sorteer=` that names the column. */
  slug: string
}

/** The columns in the order of the table. A column is the figure of the same name in #2308. */
export const allPlayersColumns: readonly AllPlayersColumn[] = [
  { column: tableColumns.played, figure: 'matches', slug: 'gespeeld' },
  { column: tableColumns.minutes, extra: { key: true }, figure: 'minutes', slug: 'minuten' },
  { column: tableColumns.playingTimeShare, figure: 'playingTimeShare', slug: 'aandeel' },
  { column: tableColumns.wholeMatches, figure: 'wholeMatches', slug: 'volle-wedstrijden' },
  { column: tableColumns.started, figure: 'starts', slug: 'basis' },
  { column: tableColumns.substitutedOff, figure: 'substitutedOff', slug: 'gewisseld' },
  { column: tableColumns.substituted, figure: 'substitutions', slug: 'ingevallen' },
  { column: tableColumns.substituteGoals, figure: 'substituteGoals', slug: 'doelpunten-als-invaller' },
  { column: tableColumns.goals, figure: 'goals', slug: 'doelpunten' },
  { column: tableColumns.assists, figure: 'assists', slug: 'assists' },
  {
    column: tableColumns.goalInvolvement,
    figure: 'goalInvolvement',
    missing: 'Het totaal van doelpunten en assists staat er niet: van dit seizoen kennen we de assists niet allemaal.',
    slug: 'totaal',
  },
  {
    column: tableColumns.minutesPerGoal,
    extra: { startLow: true },
    figure: 'minutesPerGoal',
    missing: 'Minuten per doelpunt staat er niet: de wedstrijdgegevens dekken minder dan de helft van de wedstrijden.',
    slug: 'minuten-per-doelpunt',
  },
  { column: tableColumns.yellow, figure: 'yellowCards', slug: 'geel' },
  { column: tableColumns.red, figure: 'redCards', slug: 'rood' },
  { column: tableColumns.cleanSheets, figure: 'cleanSheets', slug: 'nul' },
]

/** The cards of Speeltijd that link to the table: the ranked figures and the goalkeepers. */
export type AllPlayersCardLink =
  | 'assists'
  | 'cards'
  | 'cleanSheets'
  | 'goalInvolvement'
  | 'minutes'
  | 'minutesPerGoal'
  | 'substituted'
  | 'substitutedOff'
  | 'substituteGoals'
  | 'wholeMatches'

/**
 * The link at the foot of each card (#2310): the words of the link and the `?sorteer=` value of
 * the column of the card. A link belongs to its card, so a card that moves to another page
 * keeps it. `page` and `anchor` say where the card is, for the link back from the table.
 */
export const allPlayersCardLinks = {
  assists: { anchor: 'assists', page: 'goals', slug: 'assists', text: 'Alle spelers op assists' },
  cards: { anchor: 'kaarten', page: 'playingTime', slug: 'geel', text: 'Alle spelers op kaarten' },
  cleanSheets: { anchor: 'doelmannen', page: 'playingTime', slug: 'nul', text: 'Alle spelers op de nul' },
  goalInvolvement: {
    anchor: 'betrokken',
    page: 'goals',
    slug: 'totaal',
    text: 'Alle spelers op doelpunten en assists samen',
  },
  minutes: { anchor: 'minuten', page: 'playingTime', slug: 'minuten', text: 'Alle spelers op minuten' },
  minutesPerGoal: {
    anchor: scorersCard.id,
    page: 'goals',
    slug: 'minuten-per-doelpunt',
    text: 'Alle spelers op minuten per doelpunt',
  },
  substituted: {
    anchor: 'finishers',
    page: 'playingTime',
    slug: 'ingevallen',
    text: 'Alle spelers op keren ingevallen',
  },
  substitutedOff: {
    anchor: 'starters',
    page: 'playingTime',
    slug: 'gewisseld',
    text: 'Alle spelers op keren gewisseld',
  },
  substituteGoals: {
    anchor: 'invallers-die-scoorden',
    page: 'goals',
    slug: 'doelpunten-als-invaller',
    text: 'Alle spelers op doelpunten als invaller',
  },
  wholeMatches: {
    anchor: 'negentig-minuten',
    page: 'playingTime',
    slug: 'volle-wedstrijden',
    text: 'Alle spelers op volle wedstrijden',
  },
} as const satisfies Record<
  AllPlayersCardLink,
  { anchor: string; page: 'goals' | 'playingTime'; slug: string; text: string }
>

/**
 * The card Speeltijd per speler of Speeltijd, where the link back goes without a sort order.
 */
export const allPlayersCardId = 'speeltijd-per-speler'

/**
 * Where the link back above the table goes: the card whose link opens the order of
 * `?sorteer=`, or the card Speeltijd per speler when no card does.
 */
export function cardOfSort(sort: string | string[] | undefined): { anchor: string; page: 'goals' | 'playingTime' } {
  const card = Object.values(allPlayersCardLinks).find(({ slug }) => slug === sort)

  return card === undefined ? { anchor: allPlayersCardId, page: 'playingTime' } : card
}

/** The buttons of a phone: the columns of each group, by the name of the column. */
export const allPlayersGroups = [
  { columns: ['gespeeld', 'minuten', 'aandeel speeltijd', 'volle wedstrijden'], name: 'Speeltijd' },
  { columns: ['basis', 'gewisseld', 'ingevallen', 'doelpunten als invaller'], name: 'Wissels' },
  { columns: ['doelpunten', 'assists', 'doelpunten en assists', 'minuten per doelpunt'], name: 'Doelpunten' },
  { columns: ['geel', 'rood', 'de nul'], name: 'Kaarten en keepers' },
] as const

/** The order the table starts in when the address says nothing: the minutes, the most first. */
const startOrder: StartOrder = { column: 'minuten', direction: 'descending' }

type StartOrder = { column: string; direction: 'ascending' | 'descending' }

/** The header of the first column, with the names. */
export const playerColumn = 'Speler'

/** The part of `?sorteer=` that names the column of the names. */
const nameSlug = 'naam'

/** The part of `?richting=` that turns the direction of the first click round. */
const reversed = 'omgekeerd'

/** The id of the season picker, which the table gives its order to. */
export const allPlayersPickerId = 'seizoen-kiezen'

/**
 * What the season picker sends to keep the order of the address, without anything that is not
 * known: `?sorteer=` when it names a column, and `?richting=` when it turns that column round.
 * It goes into a redirect, so only the known values come back.
 */
export function sortFieldsOf(
  sort: string | string[] | undefined,
  direction: string | string[] | undefined,
): Record<string, string> {
  if (typeof sort !== 'string' || sortColumnOf(sort) === undefined) {
    return {}
  }

  return { sorteer: sort, ...(direction === reversed ? { richting: reversed } : {}) }
}

/**
 * The order the table starts in. `?sorteer=` names a column, which then starts in the direction
 * of its first click: the most first, the least first for minutes per goal and A to Z for the
 * names. `?richting=omgekeerd` turns that round. A value that is not a column, one given twice
 * and a column that is missing for this season give the start order, not a page "niet
 * gevonden".
 */
export function startingOrder(
  sort: string | string[] | undefined,
  columns: Partial<SeasonFigureTable['columns']>,
  direction?: string | string[],
  start: StartOrder = startOrder,
): StartOrder {
  const found = sortColumnOf(sort)

  if (found === undefined || (found.figure !== undefined && columns[found.figure]?.available !== true)) {
    return start
  }

  const other = found.first === 'ascending' ? 'descending' : 'ascending'

  return { column: found.name, direction: direction === reversed ? other : found.first }
}

/**
 * What the table gives the season picker for each column and direction (see `sortFields` of
 * `DataTable`). The order the table starts in without an address sends nothing, so that address
 * stays as it is, unless the address names it (`sort`), so the link back stays.
 */
export function tableSortFields(sort: string | string[] | undefined, start: StartOrder = startOrder) {
  const slugs = [{ slug: nameSlug }, ...allPlayersColumns]

  return Object.fromEntries(
    slugs.map(({ slug }) => {
      const { first, name } = sortColumnOf(slug)!
      const other = first === 'ascending' ? ('descending' as const) : ('ascending' as const)
      const unsaid = name === start.column && first === start.direction && sort !== slug

      return [name, { [first]: unsaid ? {} : sortFieldsOf(slug, undefined), [other]: sortFieldsOf(slug, reversed) }]
    }),
  )
}

/** A cell: the number, the number with its own notation, or the sign of a figure we lack. */
function cellOf(figure: SeasonFigure): DataTableCell {
  switch (figure.status) {
    case 'no-keeper':
      return { missing: 'geen keeper' }
    case 'unknown':
      return { missing: 'niet bekend' }
    case 'value':
      return figure.text === undefined ? figure.value : { sortValue: figure.value, text: figure.text }
  }
}

/** The column of a `?sorteer=` value, with the direction of its first click. */
function sortColumnOf(sort: string | string[] | undefined) {
  if (sort === nameSlug) {
    return { figure: undefined, first: 'ascending' as const, name: playerColumn }
  }

  const found = allPlayersColumns.find(({ slug }) => slug === sort)

  return found === undefined
    ? undefined
    : {
        figure: found.figure,
        first:
          found.extra !== undefined && 'startLow' in found.extra ? ('ascending' as const) : ('descending' as const),
        name: found.column.name,
      }
}

/** The columns of the table, after the name, with what the table adds to each. */
export const tableColumnsOf = (): DataTableColumn[] =>
  allPlayersColumns.map(({ column, extra }) => ({ ...column, ...extra }))

/** The legend of the table: the icon and the word of each column. */
export const legendColumns = allPlayersColumns.map(({ column }) => column)

/** The cells of a player, one for each column after the name. */
export const cellsOf = (row: SeasonFigureRow): DataTableCell[] =>
  allPlayersColumns.map(({ figure }) => cellOf(row.figures[figure]))

/** The rows of the table; the page gives the name its link. */
export const rowsOf = (rows: readonly SeasonFigureRow[]): Omit<DataTableRow, 'display'>[] =>
  rows.map((row) => ({ cells: cellsOf(row), header: row.name, sortHeader: row.sortName }))

/** The sentence under the table for each column that is missing for the whole season. */
export const missingSentences = (columns: SeasonFigureTable['columns']): string[] =>
  allPlayersColumns.flatMap(({ figure, missing }) =>
    missing !== undefined && !columns[figure].available ? [missing] : [],
  )

/**
 * The table of a choice of which we have no line-ups (#2824): the goals and the cards, without
 * the cards when nobody has one (see `playersWithoutLineUps`). It starts on the goals, the
 * most first, or on the column of `?sorteer=`.
 */
export function goalsAndCardsTable(
  players: readonly SeasonPlayerRow[],
  cards: boolean,
  sort: string | string[] | undefined,
  direction: string | string[] | undefined,
) {
  const start: StartOrder = { column: tableColumns.goals.name, direction: 'descending' }
  const columns = cards ? [tableColumns.goals, tableColumns.yellow, tableColumns.red] : [tableColumns.goals]
  const available = { available: true as const }

  return {
    columns,
    defaultSort: startingOrder(
      sort,
      { goals: available, ...(cards ? { redCards: available, yellowCards: available } : {}) },
      direction,
      start,
    ),
    rows: players.map((player): Omit<DataTableRow, 'display'> => ({
      cells: cards ? [player.goals, player.yellow, player.red] : [player.goals],
      header: [player.givenName, player.surname].filter(Boolean).join(' '),
      sortHeader: player.sortName,
    })),
    sortFields: tableSortFields(sort, start),
  }
}
