import { Card, DataTable, Heading, Link, PlayerName, ShortMatch, tableLegend, Text } from '@fansite/design-system'

import { formatShortDay } from '#src/match-format'
import { MatchThenDay } from '#src/MatchThenDay'
import { gradeText } from '#src/player-ratings'
import { shortMatchProps } from '#src/short-match-props'
import { yearWinnersSource } from '#src/SupporterRatingsCards'

import type { HighestGradeRow } from './highest-grades'

import { ratingMinimum, resultLine } from './match-ratings'

const gradeColumn = { abbreviation: 'Gem', key: true, name: 'gemiddeld cijfer' } as const

/**
 * The card "Hoogste cijfers" (issue 2683): the highest averages of one match ever, a table
 * with the place, the player with the match below the name, and the average. Without a grade
 * that counts there is no card.
 */
export function HighestGradesCard({
  rows,
  surface = 'default',
}: {
  rows: readonly HighestGradeRow[]
  /** `soft` in the narrow column. */
  surface?: 'default' | 'soft'
}) {
  if (rows.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby="hoogste-cijfers" game="uitblinker" surface={surface}>
      <Heading id="hoogste-cijfers" level={2}>
        Hoogste cijfers
      </Heading>
      <DataTable
        caption="De hoogste gemiddelde cijfers van één wedstrijd"
        columns={['Speler', gradeColumn]}
        legend={tableLegend([gradeColumn])}
        rows={rows.map((row) => ({
          cells: [gradeText(row.average)],
          display: <PlayerName {...row.playerName} />,
          // A player is once in a match, so the name and the day tell the rows apart.
          header: `${row.name}, ${row.matchDate}`,
          position: row.place,
          secondary: <MatchLine row={row} />,
        }))}
        // The rows stand in the order of the ranking.
        sortable={false}
      />
      <Text
        appearance="meta"
        className="hf-text-remark"
      >{`Iemand telt mee vanaf ${ratingMinimum} cijfers. ${yearWinnersSource}`}</Text>
    </Card>
  )
}

/** The match below a name: the match in the short form with the link to it, and its day. */
function MatchLine({ row }: { row: HighestGradeRow }) {
  const day = formatShortDay(row.matchDate)
  const known = row.goalsFor !== null && row.goalsAgainst !== null

  return (
    // A link names the day (the `linkContext` or the hidden words), so it isn't heard twice.
    <MatchThenDay date={row.matchDate} day={day} named={row.href !== undefined}>
      {known ? (
        <ShortMatch {...shortMatchProps(row)} href={row.href} linkContext={row.href === undefined ? undefined : day} />
      ) : row.href === undefined ? (
        resultLine(row)
      ) : (
        // Without a score there is no short form; the day still tells the link apart.
        <Link href={row.href}>
          {resultLine(row)}
          <Text as="span" className="hf-visually-hidden">{`, ${day}`}</Text>
        </Link>
      )}
    </MatchThenDay>
  )
}
