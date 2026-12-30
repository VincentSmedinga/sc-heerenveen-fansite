import { Card, DataTable, Heading, PlayerName, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { type MatchLink, showWords } from './match-links'
import { refereesCard } from './matchShortcuts'
import { type RefereeRow } from './referees'
import { dutchRefereesPath } from './season-page'

/** Every matches column says `wedstrijden`: a referee does not play them. */
const matchesColumn = { ...tableColumns.played, key: true, name: 'wedstrijden' } as const
/** The years of a referee, which keep their own column at every width (#2244). */
const yearsColumn = { date: true, name: 'Jaren', text: true } as const

const figures = [matchesColumn, tableColumns.won, tableColumns.drawn, tableColumns.lost] as const
/** Won, drawn and lost wait where the card has little room. */
const foldedFigures = [
  matchesColumn,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
] as const

/** What a screen reader hears as the name of the table of the referees. */
const caption =
  'Onder welke scheidsrechter sc Heerenveen in Nederland hoeveel wedstrijden speelde, met de jaren, de wedstrijden gewonnen, gelijk en verloren'

/**
 * The link of a referee to the matches under them in the search, with their number, or nothing
 * when the search finds none (`refereeLink`). A page gives it the matches of its own choice of
 * competition and season, so the number is that of the row.
 */
export type RefereeLink = (name: string) => MatchLink | undefined

/**
 * The name of a referee as the link of the row: the given name and the surname, and for a
 * screen reader after it where the link goes, "toon de 31 wedstrijden onder Danny Makkelie".
 */
function linkedName(row: RefereeRow, link?: MatchLink) {
  const name = <PlayerName givenName={row.givenName ?? undefined} surname={row.surname} />

  if (link === undefined) {
    return name
  }

  const words = showWords(link, `onder ${row.name}`)

  return (
    <>
      {name}
      <Text as="span" className="hf-visually-hidden">{`, ${words.charAt(0).toLowerCase()}${words.slice(1)}`}</Text>
    </>
  )
}

/**
 * A row for each referee with their place, the years and the figures. The name sorts on the
 * family name, the years on the last year and then the first.
 */
const tableRows = (rows: readonly RefereeRow[], refereeLink?: RefereeLink) =>
  rows.map((row) => {
    const link = refereeLink?.(row.name)

    return {
      cells: [
        { sortValue: row.years.split('–').toReversed().join('–'), text: row.years },
        row.played,
        row.won,
        row.drawn,
        row.lost,
      ],
      display: linkedName(row, link),
      header: row.name,
      ...(link === undefined ? {} : { href: link.href }),
      position: row.position,
      sortHeader: row.sortName,
    }
  })

/**
 * The card "Scheidsrechters in Nederland" of the theme page Rondom (#2244): a table with a row
 * for each referee of our matches that were not European, the one with the most matches first,
 * with the place, the years, the matches and how many sc Heerenveen won, drew and lost.
 * A referee has no page of their own: with `refereeLink` the name links to the search of those
 * matches (#1227). A line under the table says of how many matches we don't know the referee.
 * Without a match that has a referee there is no card (#1214).
 *
 * Where the card has little room, won, drawn and lost wait behind the button "Toon meer"
 * (#2747), and on the narrowest phone the years too (#2976). For all seasons (`top`) the table
 * is the top of `rows` and does not sort. When the card leaves referees out it ends with a link
 * to the page that has everybody, with `total`, the number of referees on it. For a season the
 * card has every referee and sorts.
 */
export function RefereesCard({
  known,
  played,
  refereeLink,
  rows,
  surface,
  top = false,
  total = 0,
}: {
  known: number
  played: number
  /** The link of a row to the matches of the referee. Without it the names are text. */
  refereeLink?: RefereeLink
  rows: readonly RefereeRow[]
  /** White on the theme page Rondom, where it stands in a column of its own. */
  surface: 'default' | 'soft'
  top?: boolean
  /** The number of referees of the page with everybody, whatever the choice of competition. */
  total?: number
}) {
  if (known === 0) {
    return null
  }

  return (
    <Card aria-labelledby={refereesCard.id} surface={surface}>
      <Heading anchor id={refereesCard.id} level={2}>
        {refereesCard.name}
      </Heading>
      <Text appearance="meta">Deze scheidsrechters floten ons het vaakst.</Text>
      <DataTable.More about={`kolommen van ${refereesCard.name}`}>
        {/* The top of all seasons is a ranking, and sorting it on losses would not give the
            referee with the most. */}
        <DataTable
          caption={caption}
          columns={['Scheidsrechter', { ...yearsColumn, more: 'narrowest' }, ...foldedFigures]}
          legend={tableLegend(foldedFigures)}
          rows={tableRows(rows, refereeLink)}
          sortable={!top}
          sortablePlaces={!top}
        />
      </DataTable.More>
      <DataLine missing={[missingData(known, played, 'de scheidsrechter')]} />
      {top && rows.length < total ? (
        <ListLink competition="all" path={dutchRefereesPath}>
          {`Alle ${formatNumber(total)} scheidsrechters in Nederland`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The table of the page with every referee of the Netherlands (#2244): every column, sortable
 * except the place, with the places and names in view while the figures scroll sideways.
 */
export function RefereesListTable({ refereeLink, rows }: { refereeLink?: RefereeLink; rows: readonly RefereeRow[] }) {
  return (
    <DataTable
      caption={caption}
      columns={['Scheidsrechter', yearsColumn, ...figures]}
      legend={tableLegend(figures)}
      rows={tableRows(rows, refereeLink)}
      sortablePlaces
      stickyColumns
    />
  )
}
