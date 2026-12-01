import { Card, DataTable, Heading, PlayerName, tableColumns, tableLegend } from '@fansite/design-system'

import { type CoachResult } from './coachResults'
import { type CompetitionChoice, competitionWords } from './competition'
import { coachResultsCard } from './matchShortcuts'
import { BasedOnSince } from './OpponentViews'
import { splitPersonName } from './player-name'
import { PointsLine } from './PointsLine'
import { figureCell } from './table-values'

/** The columns of the figures, in order, with the points per match as the key figure. */
const figureColumns = [
  tableColumns.played,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  { ...tableColumns.pointsPerMatch, key: true },
] as const

const legend = tableLegend(figureColumns)

/**
 * The plain text of the row: the name and the period. It is the key of the row, so two periods
 * of one person have different ones.
 */
const headerOf = ({ name, period }: CoachResult) => `${name}, ${period}`

/** The line under the name: the period, with "interim" in front where the coach stood in. */
const periodLineOf = ({ interim, period }: CoachResult) => (interim ? `interim \u00b7 ${period}` : period)

/**
 * The card "Resultaten per hoofdtrainer" of the theme page Historie: a table
 * with a row for each head coach who has a played match in our data, the newest first, with
 * the matches he played, won, drew and lost, and the points per match. Sorting on the column
 * Hoofdtrainer follows the first day of the period, the oldest first. The row header is the
 * name (`PlayerName`, the surname in the stronger weight) and his period is on a line of its
 * own under it (see `periodLineOf`). The card follows the switch between all the matches and
 * the league (see `coachResultsOf`) and, as a long table, has no button for an image. `since`
 * is the season from which we have matches. A win counts 3 points in every season; when a
 * counted match is of a season that gave two, a line under the table says so.
 * Without a coach with a match there is no card.
 */
export function CoachResultsCard({
  choice,
  competitions,
  level = 2,
  results,
  since,
  surface = 'soft',
}: {
  choice: CompetitionChoice
  /** The competitions of the matches the card draws on, which name the league. */
  competitions: readonly string[]
  level?: 2 | 3
  results: readonly CoachResult[]
  since: string
  /** White in a main column, as on Historie. */
  surface?: 'default' | 'soft'
}) {
  if (results.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={coachResultsCard.id} surface={surface}>
      <Heading anchor id={coachResultsCard.id} level={level}>
        {coachResultsCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${coachResultsCard.name}`}>
        <DataTable
          caption={`De resultaten van sc Heerenveen per hoofdtrainer, de nieuwste eerst${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`}
          // The coaches sort on the first day of their period, not on their names.
          columns={[{ date: true, name: 'Hoofdtrainer' }, ...figureColumns]}
          legend={legend}
          rows={results.map((result) => ({
            cells: [
              result.played,
              result.won,
              result.drawn,
              result.lost,
              figureCell(Number(result.pointsPerMatch.replace(',', '.')), result.pointsPerMatch),
            ],
            display: <PlayerName {...splitPersonName(result.name)} />,
            header: headerOf(result),
            secondary: periodLineOf(result),
            sortHeader: result.from,
          }))}
        />
      </DataTable.More>
      {/* Three points for a win in every season; the line says so when one gave two. */}
      <PointsLine
        points={{ includesTwoPointSeasons: results.some((result) => result.includesTwoPointSeasons), perWin: 3 }}
      />
      <BasedOnSince choice={choice} competitions={competitions} since={since} />
    </Card>
  )
}
