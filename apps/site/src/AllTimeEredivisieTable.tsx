import { Card, DataTable, List, signedNumber, tableColumns, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { AllTimeClub } from './alltime-eredivisie'

import { allTimeHeading } from './alltime-eredivisie'
import { scoreCell } from './table-values'

const figureColumns = [
  { ...tableColumns.points, key: true },
  tableColumns.seasons,
  tableColumns.played,
  tableColumns.won,
  tableColumns.drawn,
  tableColumns.lost,
  tableColumns.goals,
  tableColumns.goalDifference,
] as const
const legend = tableLegend([
  ...figureColumns.slice(0, 6),
  { ...tableColumns.goals, note: 'voor–tegen' },
  tableColumns.goalDifference,
])

/**
 * The card of the page "Eredivisie sinds 1990/91": every club at once, in the order of the
 * ranking, with # and the club in view while the figures scroll. Under the table the legend and
 * a line for every club that lost points. The card has no heading: the page has one.
 */
export function AllTimeEredivisieTable({ clubs, last }: { clubs: readonly AllTimeClub[]; last: string }) {
  const deducted = clubs.filter((club) => club.pointsDeducted > 0)

  return (
    <Card as="div">
      <DataTable
        caption={`${allTimeHeading}: de eindstanden van de Eredivisieseizoenen van sc Heerenveen opgeteld, tot en met ${last}`}
        columns={['Club', ...figureColumns]}
        legend={legend}
        rows={clubs.map((club) => ({
          cells: [
            club.points,
            club.seasons,
            club.played,
            club.won,
            club.drawn,
            club.lost,
            scoreCell(club.goalsFor, club.goalsAgainst),
            signedNumber(club.goalsFor - club.goalsAgainst),
          ],
          header: club.club,
          position: club.place,
          ...(club.ours ? { highlight: true, note: 'onze club' } : {}),
        }))}
        // The ranking is in its order for a reason.
        sortable={false}
        // All ten columns stay, so on a phone the place and the club stay in view.
        stickyColumns
      />
      {deducted.length === 0 ? null : (
        <List plain role="list">
          {deducted.map(({ club, pointsDeducted }) => (
            <List.Item key={club}>
              <Text appearance="meta" as="span">
                {`${club}: ${formatNumber(pointsDeducted)} ${pointsDeducted === 1 ? 'punt' : 'punten'} aftrek.`}
              </Text>
            </List.Item>
          ))}
        </List>
      )}
    </Card>
  )
}
