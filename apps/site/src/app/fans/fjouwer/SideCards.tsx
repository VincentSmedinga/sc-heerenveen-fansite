import { CardLink, DataTable, Text } from '@fansite/design-system'

import type { FourPoints, MatchStanding } from '#src/fans/fjouwer-points'

import { fjouwerEarlierPath } from '#src/fans-paths'
import { pointsText } from '#src/fans/fjouwer-form'
import { LastRoundCard } from '#src/fans/GameCards'
import { reportAddress } from '#src/report-data'
import { ShortMatchLines } from '#src/ShortMatchLines'

/** The points of each fan at one match, by their number, for the column "Ronde" of "Stand". */
export const roundPointsOf = (standing: MatchStanding | undefined): ReadonlyMap<number, number> =>
  new Map([...(standing?.places ?? [])].map(([supporterId, { points }]) => [supporterId, points]))

/**
 * The card "Vorige ronde" of Fjouwer (#2269): the last match of which the fan had a four, with
 * what each of the four brought, and the link to the earlier matches when there are any. While
 * the report is not finished it says so.
 */
export function LastRound({ earlier, item }: { earlier: boolean; item: FourPoints }) {
  const { match } = item

  return (
    <LastRoundCard game="fjouwer">
      {match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null ? (
        <ShortMatchLines
          href={reportAddress(match.season, match.matchDate, match.clubSlug)}
          match={match}
          withoutReport={!item.ready}
        />
      ) : null}
      {item.ready ? (
        <DataTable
          caption="Je vier bij de vorige ronde"
          columns={['Speler', 'Punten']}
          rows={item.rows.map((row) => ({ cells: [pointsText(row.points.total)], header: row.name }))}
          sortable={false}
        />
      ) : (
        <Text>{`Jouw vier: ${item.names.join(', ')}. De punten staan er als het verslag af is.`}</Text>
      )}
      {earlier ? <CardLink href={fjouwerEarlierPath}>Eerdere wedstrijden</CardLink> : null}
    </LastRoundCard>
  )
}
