import { Text } from '@fansite/design-system'

import { LastRoundCard, roundText } from '#src/fans/GameCards'
import { type RankedMatch, type Ranking } from '#src/fans/prediction-ranking'
import { type CrowdFigures } from '#src/fans/prediction-results'

import { CrowdText } from './PointsCards'

/**
 * The points of each supporter at one match, by their number, for the column "Ronde" of the
 * card "Stand".
 */
export const roundPointsOf = (ranking: Ranking | undefined): ReadonlyMap<number, number> =>
  new Map((ranking?.rows ?? []).map((row) => [row.supporterId, row.total]))

/**
 * The card "Vorige ronde" of Prognose (#2269): the last match with a result, how everybody did
 * and what the supporter got, as the points with a plus.
 */
export function LastRound({
  crowd,
  match,
  ownPoints,
}: {
  crowd: CrowdFigures | undefined
  match: RankedMatch
  ownPoints: number | undefined
}) {
  return (
    <LastRoundCard game="prognose">
      <Text>
        {match.home} {match.homeGoals}–{match.awayGoals} {match.away}
      </Text>
      {crowd === undefined ? null : <CrowdText figures={crowd} />}
      {ownPoints === undefined ? null : <Text>{`Jij kreeg ${roundText(ownPoints)} punten.`}</Text>}
    </LastRoundCard>
  )
}
