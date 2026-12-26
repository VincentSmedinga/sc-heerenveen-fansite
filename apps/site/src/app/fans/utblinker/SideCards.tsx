import { CardLink, Strong, Tag, Text } from '@fansite/design-system'

import { LastRoundCard } from '#src/fans/GameCards'
import { resultLine, type SeasonWinner } from '#src/fans/match-ratings'
import { ownGradeText } from '#src/fans/rating'
import { gradeText } from '#src/MatchRatingsCard'
import { reportAddress } from '#src/report-data'

/** The grades of a supporter for the players of one match, the highest first. */
export type OwnGrades = readonly { grade: number; name: string }[]

/**
 * The card "Vorige ronde" of Uitblinker (#2269): the Uitblinker of the last match whose window
 * closed with his average, what the supporter gave him and whom they rated highest, and the
 * way to all the grades of the match.
 */
export function LastRound({
  coachGrade,
  own,
  winner,
}: {
  /** What the supporter gave the head coach, needed when the coach is the winner. */
  coachGrade?: number | undefined
  own: OwnGrades | undefined
  winner: SeasonWinner
}) {
  const given = winner.trainer === true ? coachGrade : own?.find((entry) => entry.name === winner.name)?.grade
  const top = own?.[0]
  const highest = own?.filter((entry) => entry.grade === top?.grade).map((entry) => entry.name)

  return (
    <LastRoundCard game="uitblinker">
      <Text>
        {'Uitblinker: '}
        <Strong>{winner.name}</Strong>
        {', gemiddeld '}
        <Tag tone="highlight">{gradeText(winner.average)}</Tag>
      </Text>
      {own === undefined || top === undefined ? null : (
        <Text>
          {given === undefined ? 'Je gaf hem geen cijfer.' : `Jij gaf hem ${ownGradeText(given)}.`}
          {` Jouw hoogste: ${(highest ?? []).join(', ')}.`}
        </Text>
      )}
      <Text appearance="meta">{resultLine(winner)}</Text>
      <CardLink href={reportAddress(winner.season, winner.matchDate, winner.clubSlug)}>
        Alle cijfers bij de wedstrijd
      </CardLink>
    </LastRoundCard>
  )
}
