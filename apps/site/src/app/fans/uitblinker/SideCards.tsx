import { Strong, Text } from '@fansite/design-system'

import { LastRoundCard } from '#src/fans/GameCards'
import { resultLine, type SeasonWinner } from '#src/fans/match-ratings'
import { gradeText } from '#src/MatchRatingsCard'

/**
 * The card "Vorige ronde" of Uitblinker (#2269): the Uitblinker of the last match whose window
 * closed, with his average and the match.
 */
export function LastRound({ winner }: { winner: SeasonWinner }) {
  return (
    <LastRoundCard game="uitblinker">
      <Text>
        {'Uitblinker: '}
        <Strong>{winner.name}</Strong>
        {`, gemiddeld ${gradeText(winner.average)}`}
      </Text>
      <Text appearance="meta">{resultLine(winner)}</Text>
    </LastRoundCard>
  )
}
