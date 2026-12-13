import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { refereesCard } from './matchShortcuts'
import { textSortName } from './player-name'
import { type PointsCount, threePoints } from './points'
import { PointsLine } from './PointsLine'
import { type ListedReferee, pointsPerMatchOf, type RefereeRow, topRefereeCount, topRefereeMinimum } from './referees'
import { allRefereesPath } from './season-page'
import { figureCell } from './table-values'

const points = { ...tableColumns.pointsPerMatch, key: true } as const
/** The list page shows every column, and scrolls where they don't fit. */
const listFigures = [tableColumns.played, tableColumns.won, tableColumns.drawn, tableColumns.lost, points] as const
/** The card shows won, drawn and lost after the button Toon meer where it has little room. */
const cardFigures = [
  tableColumns.played,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  points,
] as const
/** The years of a referee: a column that goes under the name on a phone (#2075). */
const yearsColumn = { date: true, fold: true, name: 'Jaren' } as const
const listColumns = ['Scheidsrechter', yearsColumn, ...listFigures] as const
const cardColumns = ['Scheidsrechter', ...cardFigures] as const

/** What a screen reader hears as the name of the table of the referees. */
const caption =
  'Onder welke scheidsrechter sc Heerenveen hoeveel wedstrijden speelde, met de wedstrijden gewonnen, gelijk en verloren, en de punten per wedstrijd'

/** The name of the table of the list page, which has the years too. */
const listCaption =
  'Onder welke scheidsrechter sc Heerenveen hoeveel wedstrijden speelde, met de jaren, de wedstrijden gewonnen, gelijk en verloren, en de punten per wedstrijd'

/** The sentence for when no referee of all seasons has enough matches. */
export const noTopReferee = `Geen scheidsrechter floot minstens ${topRefereeMinimum} van deze wedstrijden.`

/** A row for each referee. The name sorts on the surname. */
const tableRows = (rows: readonly RefereeRow[], points: PointsCount) =>
  rows.map((row) => ({
    cells: [
      row.played,
      row.won,
      row.drawn,
      row.lost,
      figureCell(pointsPerMatchOf(row, points.perWin), formatNumber(pointsPerMatchOf(row, points.perWin), 2)),
    ],
    header: row.name,
    sortHeader: textSortName(row.name),
  }))

/**
 * The rows of the table of the list page: those of the card, with the years before the figures.
 * The years sort on the last year, and with the same last year on the first.
 */
const listRows = (rows: readonly ListedReferee[], points: PointsCount) =>
  tableRows(rows, points).map((row, index) => {
    const { years } = rows[index]!

    return { ...row, cells: [{ sortValue: years.split('–').toReversed().join('–'), text: years }, ...row.cells] }
  })

/**
 * The card "Scheidsrechters" of the theme page Rondom: a table with a row for each referee, the
 * one with the most points per match first, with the matches and how many sc Heerenveen won,
 * drew and lost under him, in the same columns as De seizoenen, plus the points per match (P).
 * The name is text: a referee has no page of his own (a link to his matches comes with #1227).
 * One line under the table says, for all seasons (`top`), that the table is the top of the
 * `referees` with enough matches, and of how many played matches we don't know the referee.
 * Without a referee with enough matches a sentence says so instead of the table. Without a
 * match that has a referee there is no card (#1214). `points` is how the card counts them, as
 * `refereesOf` did: a line under the table says it for a season that gave two points for a win,
 * and for more seasons with such a season among them (see `PointsLine`). The top of all seasons
 * doesn't sort, and when it leaves referees out the card ends with a link to the list page that
 * has them all, which keeps the choice of `competition` (#2058).
 */
export function RefereesCard({
  competition = 'all',
  known,
  played,
  points = threePoints,
  referees,
  rows,
  surface,
  top = false,
}: {
  competition?: CompetitionChoice
  known: number
  played: number
  points?: PointsCount
  referees: number
  rows: readonly RefereeRow[]
  /** White on the theme page Rondom, where it stands in a column of its own. */
  surface: 'default' | 'soft'
  top?: boolean
}) {
  if (known === 0) {
    return null
  }

  return (
    <Card aria-labelledby={refereesCard.id} surface={surface}>
      <Heading anchor id={refereesCard.id} level={2}>
        {refereesCard.name}
      </Heading>
      {rows.length === 0 ? (
        <Text>{noTopReferee}</Text>
      ) : (
        <DataTable.More about={`kolommen van ${refereesCard.name}`}>
          {/* The top of all seasons is a ranking, and sorting 5 of them on losses would not
              give the referee with the most. */}
          <DataTable
            caption={caption}
            columns={cardColumns}
            legend={tableLegend(cardFigures)}
            rows={tableRows(rows, points)}
            sortable={!top}
          />
        </DataTable.More>
      )}
      {rows.length > 0 && <PointsLine points={points} />}
      <DataLine
        missing={[top && rows.length > 0 && topSentence(referees), missingData(known, played, 'de scheidsrechter')]}
      />
      {top && rows.length < referees ? (
        <ListLink competition={competition} path={allRefereesPath}>
          {`Alle ${formatNumber(referees)} scheidsrechters`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The table of the list page of the referees of all seasons (#2058): every column, sortable,
 * with the names in view while the figures scroll sideways. It has the years of each referee,
 * which the card has no room for (#2075).
 */
export function RefereesListTable({ points, rows }: { points: PointsCount; rows: readonly ListedReferee[] }) {
  return (
    <DataTable
      caption={listCaption}
      columns={listColumns}
      legend={tableLegend(listFigures)}
      rows={listRows(rows, points)}
      stickyColumns
    />
  )
}

/** Which referees of all seasons take part, as a sentence: those with enough matches. */
export function refereesSentence(referees: number) {
  const matches = `met minstens ${topRefereeMinimum} wedstrijden`

  return referees === 1
    ? `De enige scheidsrechter ${matches}.`
    : `De ${formatNumber(referees)} scheidsrechters ${matches}, op punten per wedstrijd.`
}

/** The sentence under the table of the card of all seasons: which referees it is the top of. */
function topSentence(referees: number) {
  return referees <= topRefereeCount
    ? refereesSentence(referees)
    : `De top ${topRefereeCount} op punten per wedstrijd van de ${formatNumber(referees)} ` +
        `scheidsrechters met minstens ${topRefereeMinimum} wedstrijden.`
}
