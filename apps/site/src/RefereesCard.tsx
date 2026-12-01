import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { DataLine, missingData } from './DataLine'
import { refereesCard } from './matchShortcuts'
import { textSortName } from './player-name'
import { type PointsCount, pointsNote, threePoints, withPointsNote } from './points'
import { pointsPerMatchOf, type RefereeRow, topRefereeCount, topRefereeMinimum } from './referees'
import { figureCell } from './table-values'

const figureColumns = [
  tableColumns.played,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  { ...tableColumns.pointsPerMatch, key: true },
] as const
const columns = ['Scheidsrechter', ...figureColumns] as const

/** The legend, with how the points count behind the points per match where the card says so. */
const legendOf = (points: PointsCount) =>
  tableLegend(withPointsNote(figureColumns, tableColumns.pointsPerMatch, pointsNote(points)))

/**
 * The card "Scheidsrechters" of the theme page Rondom: a table with a row for each referee, the
 * one with the most points per match first, with the matches and how many sc Heerenveen won,
 * drew and lost under him, in the same columns as De seizoenen, plus the points per match (P).
 * The name is text: a referee has no page of his own (a link to his matches comes with #1227).
 * One line under the table says, for all seasons (`top`), that the table is the top of the
 * `referees` with enough matches, and of how many played matches we don't know the referee.
 * Without a referee with enough matches a sentence says so instead of the table. Without a
 * match that has a referee there is no card (#1214). `points` is how the card counts them, as
 * `refereesOf` did: the legend says it for a season that gave two points for a win, and for
 * more seasons with such a season among them.
 */
export function RefereesCard({
  known,
  level = 2,
  played,
  points = threePoints,
  referees,
  rows,
  surface = 'soft',
  top = false,
}: {
  known: number
  level?: 2 | 3
  played: number
  points?: PointsCount
  referees: number
  rows: readonly RefereeRow[]
  /** White on the theme page Rondom, where it stands in a column of its own. */
  surface?: 'default' | 'soft'
  top?: boolean
}) {
  if (known === 0) {
    return null
  }

  return (
    <Card aria-labelledby={refereesCard.id} surface={surface}>
      <Heading anchor id={refereesCard.id} level={level}>
        {refereesCard.name}
      </Heading>
      {rows.length === 0 ? (
        <Text>{`Geen scheidsrechter floot minstens ${topRefereeMinimum} van deze wedstrijden.`}</Text>
      ) : (
        <DataTable.More about={`kolommen van ${refereesCard.name}`}>
          <DataTable
            caption="Onder welke scheidsrechter sc Heerenveen hoeveel wedstrijden speelde, met de wedstrijden gewonnen, gelijk en verloren, en de punten per wedstrijd"
            columns={columns}
            legend={legendOf(points)}
            rows={rows.map((row) => ({
              cells: [
                row.played,
                row.won,
                row.drawn,
                row.lost,
                figureCell(pointsPerMatchOf(row, points.perWin), formatNumber(pointsPerMatchOf(row, points.perWin), 2)),
              ],
              header: row.name,
              sortHeader: textSortName(row.name),
            }))}
          />
        </DataTable.More>
      )}
      <DataLine
        missing={[top && rows.length > 0 && topSentence(referees), missingData(known, played, 'de scheidsrechter')]}
      />
    </Card>
  )
}

/** The sentence under the table of all seasons: which referees it is the top of. */
function topSentence(referees: number) {
  const matches = `met minstens ${topRefereeMinimum} wedstrijden`

  if (referees === 1) return `De enige scheidsrechter ${matches}.`

  return referees <= topRefereeCount
    ? `De ${referees} scheidsrechters ${matches}, op punten per wedstrijd.`
    : `De top ${topRefereeCount} op punten per wedstrijd van de ${formatNumber(referees)} scheidsrechters ${matches}.`
}
