import type { PublicMatch } from '@fansite/db/queries'

import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'

import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { imageCredit, noResultsSentence, perMatch, scopeOf, whenOf } from './MatchViews'
import { type PointsCount, threePoints } from './points'
import { PointsLine } from './PointsLine'
import { weekdaysOf } from './weekdays'

const columns = [tableColumns.played, tableColumns.won, tableColumns.drawn, tableColumns.lost] as const
const columnsWithPoints = [...columns, tableColumns.pointsPerMatch] as const

/**
 * The card of the theme page Resultaten with how sc Heerenveen did on each day of the week: a
 * table with a row for each day on which we played, from Monday to Sunday, and for each the
 * matches we played, won, drew and lost. A day without a match has no row. The day comes from
 * the date of the match (see `weekdaysOf`). The points per match are only there when every
 * counted match is a match of the Eredivisie, because the cup gives no points; `points` is how
 * the card counts them (see `HomeAwayCard`), and a line under the table says when that is two
 * for a win somewhere. Under the table, the card says which matches it counts and of how many
 * we don't know the day. Without a result it is a sentence for visitors and no table.
 */
export function WeekdaysCard({
  competition,
  matches,
  points = threePoints,
  season,
  since,
  surface = 'default',
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  points?: PointsCount
  season?: string | undefined
  since?: string | undefined
  surface?: 'default' | 'soft'
}) {
  const { leagueOnly, played, rows, undated } = weekdaysOf(matches, competition, points.perWin)
  const shown = leagueOnly ? columnsWithPoints : columns

  return (
    <Card
      aria-labelledby="per-dag-van-de-week"
      shareable={imageCredit(rows.length > 0, scopeOf(season, since), matches)}
      surface={surface}
    >
      <Heading anchor id="per-dag-van-de-week" level={2}>
        Per dag van de week
      </Heading>
      {rows.length === 0 ? (
        <Text>{noResultsSentence(season)}</Text>
      ) : (
        <>
          <DataTable
            caption={`De uitslagen van sc Heerenveen per dag van de week ${whenOf(season, since)}`}
            columns={['Dag', ...shown]}
            legend={tableLegend(shown)}
            rows={rows.map((row) => ({
              cells: [row.played, row.won, row.drawn, row.lost, ...(leagueOnly ? [perMatch(row.pointsPerMatch)] : [])],
              header: row.day,
            }))}
            // The days stand in the order of the week, so the table does not sort.
            sortable={false}
          />
          {leagueOnly && <PointsLine points={points} />}
          <Text appearance="meta">{`Telt de gespeelde wedstrijden met een uitslag in ${competitionWords(
            competition,
            matches.map((match) => match.competition),
          )}.`}</Text>
          <DataLine missing={[missingData(played - undated, played, 'de dag')]} />
        </>
      )}
    </Card>
  )
}
