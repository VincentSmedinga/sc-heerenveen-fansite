import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type StadiumRow } from './away-stadiums'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { stadiumsCard } from './matchShortcuts'
import { stadiumsPath } from './season-page'

/** Every matches column says `wedstrijden`: a stadium does not play them. */
const matchesColumn = { ...tableColumns.played, key: true, name: 'wedstrijden' } as const

const figures = [matchesColumn, tableColumns.won, tableColumns.drawn, tableColumns.lost] as const
/** Won, drawn and lost wait where the card has too little room for them: not on most phones. */
const foldedFigures = [
  matchesColumn,
  { ...tableColumns.won, more: 'narrower' },
  { ...tableColumns.drawn, more: 'narrower' },
  { ...tableColumns.lost, more: 'narrower' },
] as const

/** What a screen reader hears as the name of the table of the stadiums. */
const caption =
  'In welk stadion sc Heerenveen buiten de eigen stad hoeveel wedstrijden speelde, met de wedstrijden gewonnen, gelijk en verloren'

/** A row for each stadium with its place in the list and its figures. The name sorts first. */
const tableRows = (rows: readonly StadiumRow[]) =>
  rows.map((row) => ({
    cells: [row.played, row.won, row.drawn, row.lost],
    header: row.place === null ? row.name : `${row.name}, ${row.place}`,
    position: row.position,
    sortHeader: row.name,
  }))

/**
 * The card "Stadions" of the theme page Rondom (#2245): a table with a row for each stadium
 * where we played without being at home, the one with the most matches first, with the place,
 * the matches and how many sc Heerenveen won, drew and lost. A row has no link: the search of
 * matches does not know the stadium. A line under the table says of how many matches we don't
 * know the stadium. Without a match with a known stadium there is no card.
 *
 * The card is on Rondom of all seasons only (#2546): the table is the top of `rows` and does
 * not sort. Where the card has too little room for them, won, drawn and lost wait behind
 * "Toon meer" (issue 2667, #2721). When the card leaves stadiums out it ends with a link to
 * the page with everybody, with `total`, the number of stadiums on it.
 */
export function StadiumsCard({
  known,
  played,
  rows,
  surface,
  total = 0,
}: {
  known: number
  played: number
  rows: readonly StadiumRow[]
  /** White on the theme page Rondom, where it stands in a column of its own. */
  surface: 'default' | 'soft'
  /** The number of stadiums of the page with everybody, whatever the choice of competition. */
  total?: number
}) {
  if (known === 0) {
    return null
  }

  return (
    <Card aria-labelledby={stadiumsCard.id} surface={surface}>
      <Heading anchor id={stadiumsCard.id} level={2}>
        {stadiumsCard.name}
      </Heading>
      <Text appearance="meta">In deze stadions speelden we de meeste wedstrijden die niet thuis waren.</Text>
      <DataTable.More about={`kolommen van ${stadiumsCard.name}`}>
        {/* The top of all seasons is a ranking, and sorting it on losses would not give the
            stadium with the most matches. */}
        <DataTable
          caption={caption}
          columns={['Stadion', ...foldedFigures]}
          legend={tableLegend(foldedFigures)}
          rows={tableRows(rows)}
          sortable={false}
        />
      </DataTable.More>
      <DataLine missing={[missingData(known, played, 'het stadion')]} />
      {rows.length < total ? (
        <ListLink competition="all" path={stadiumsPath}>
          {`Alle ${formatNumber(total)} stadions`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The table of the page with every stadium (#2245): every column, sortable except the place,
 * with the places and names in view while the figures scroll sideways.
 */
export function StadiumsListTable({ rows }: { rows: readonly StadiumRow[] }) {
  return (
    <DataTable
      caption={caption}
      columns={['Stadion', ...figures]}
      legend={tableLegend(figures)}
      rows={tableRows(rows)}
      sortablePlaces
      stickyColumns
    />
  )
}
