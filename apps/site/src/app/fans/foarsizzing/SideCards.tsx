import type { ReactNode } from 'react'

import { DataTable, tableColumns, Text } from '@fansite/design-system'

import { LastRoundCard, rankingRows, roundText } from '#src/fans/GameCards'
import { type RankedMatch, type Ranking, rowOf, topRows } from '#src/fans/prediction-ranking'
import { type CrowdFigures } from '#src/fans/prediction-results'

import { CrowdText } from './PointsCards'

/**
 * The points of each supporter at one match, by their number, for the column "Ronde" of the
 * card "Stand".
 */
export const roundPointsOf = (ranking: Ranking | undefined): ReadonlyMap<number, number> =>
  new Map((ranking?.rows ?? []).map((row) => [row.supporterId, row.total]))

/**
 * The card "Vorige ronde" of Foarsizzing (#2269): the last match with a result, how everybody
 * did, the five best of that match with the row of the supporter, and the link to all their
 * predictions. The board also shows what each fan predicted; the site shows no one else's
 * score yet, so that column comes with the page of the results (#2272).
 */
export function LastRound({
  crowd,
  match,
  more,
  ownPoints,
  ranking,
  supporterId,
}: {
  crowd: CrowdFigures | undefined
  match: RankedMatch
  /** What stands under the text, such as the link to the page with the predictions. */
  more?: ReactNode
  ownPoints: number | undefined
  ranking: Ranking | undefined
  supporterId: number | undefined
}) {
  return (
    <LastRoundCard game="prognose">
      <Text>
        {match.home} {match.homeGoals}–{match.awayGoals} {match.away}
      </Text>
      {crowd === undefined ? null : <CrowdText figures={crowd} />}
      {ranking === undefined || ranking.rows.length === 0 ? null : (
        <DataTable
          caption={`Beste voorspellers bij ${match.home} tegen ${match.away}`}
          columns={['Fan', { ...tableColumns.points, key: true }]}
          rows={rankingRows({
            figures: (row) => [roundText(row.total)],
            limit: topRows,
            own: rowOf(ranking, supporterId),
            rows: ranking.rows,
            supporterId,
          })}
          sortable={false}
        />
      )}
      {ownPoints === undefined ? null : <Text>{`Jij kreeg ${roundText(ownPoints)} punten.`}</Text>}
      {more}
    </LastRoundCard>
  )
}
